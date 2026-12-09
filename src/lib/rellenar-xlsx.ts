import JSZip from 'jszip'

/**
 * Rellena celdas de un .xlsx existente editando directamente su XML.
 *
 * No se reconstruye el libro con una librería de hojas de cálculo: solo se
 * cambia el contenido de las celdas indicadas. Así se conservan intactos los
 * estilos, celdas combinadas, imágenes, cuadros de texto, validaciones y la
 * configuración de impresión de la plantilla original.
 */

export interface Escritura {
  hoja: string
  celda: string // p. ej. "J9"
  valor: string
}

const NS_MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

export interface XmlDom {
  DOMParser: { new (): { parseFromString(texto: string, tipo: string): Document } }
  XMLSerializer: { new (): { serializeToString(nodo: Node): string } }
}

function domPorDefecto(): XmlDom {
  return { DOMParser: globalThis.DOMParser, XMLSerializer: globalThis.XMLSerializer } as unknown as XmlDom
}

export async function rellenarXlsx(
  plantilla: ArrayBuffer | Uint8Array,
  escrituras: Escritura[],
  dom: XmlDom = domPorDefecto(),
): Promise<Uint8Array> {
  const zip = await JSZip.loadAsync(plantilla)
  const rutas = await rutasDeHojas(zip, dom)

  const porHoja = new Map<string, Escritura[]>()
  for (const e of escrituras) {
    if (!rutas.has(e.hoja)) throw new Error(`La plantilla no tiene la hoja "${e.hoja}"`)
    porHoja.set(e.hoja, [...(porHoja.get(e.hoja) ?? []), e])
  }

  for (const [hoja, lista] of porHoja) {
    const ruta = rutas.get(hoja)!
    const archivo = zip.file(ruta)
    if (!archivo) throw new Error(`No se encontró ${ruta} en la plantilla`)
    const doc = new dom.DOMParser().parseFromString(await archivo.async('string'), 'application/xml')
    for (const e of lista) escribirCelda(doc, e.celda, e.valor)
    zip.file(ruta, serializar(doc, dom), { createFolders: false })
  }

  // Pide a Excel que recalcule fórmulas al abrir, por si alguna depende de las celdas escritas.
  const wbArchivo = zip.file('xl/workbook.xml')
  if (wbArchivo) {
    const wb = new dom.DOMParser().parseFromString(await wbArchivo.async('string'), 'application/xml')
    const calc = wb.getElementsByTagNameNS(NS_MAIN, 'calcPr')[0]
    if (calc) {
      calc.setAttribute('fullCalcOnLoad', '1')
      zip.file('xl/workbook.xml', serializar(wb, dom), { createFolders: false })
    }
  }

  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}

function serializar(doc: Document, dom: XmlDom): string {
  let xml = new dom.XMLSerializer().serializeToString(doc)
  if (!xml.startsWith('<?xml')) xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + xml
  return xml
}

async function rutasDeHojas(zip: JSZip, dom: XmlDom): Promise<Map<string, string>> {
  const wb = new dom.DOMParser().parseFromString(await zip.file('xl/workbook.xml')!.async('string'), 'application/xml')
  const rels = new dom.DOMParser().parseFromString(
    await zip.file('xl/_rels/workbook.xml.rels')!.async('string'),
    'application/xml',
  )
  const destinos = new Map<string, string>()
  const relaciones = rels.getElementsByTagName('Relationship')
  for (let i = 0; i < relaciones.length; i++) {
    const r = relaciones[i]
    const destino = r.getAttribute('Target') ?? ''
    destinos.set(r.getAttribute('Id') ?? '', destino.startsWith('/') ? destino.slice(1) : 'xl/' + destino)
  }
  const rutas = new Map<string, string>()
  const hojas = wb.getElementsByTagNameNS(NS_MAIN, 'sheet')
  for (let i = 0; i < hojas.length; i++) {
    const h = hojas[i]
    const id = h.getAttributeNS(NS_REL, 'id') ?? h.getAttribute('r:id') ?? ''
    rutas.set(h.getAttribute('name') ?? '', destinos.get(id) ?? '')
  }
  return rutas
}

function columnaANumero(col: string): number {
  let n = 0
  for (const ch of col) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n
}

function partirRef(ref: string): { col: number; fila: number } {
  const m = /^([A-Z]+)(\d+)$/.exec(ref.toUpperCase())
  if (!m) throw new Error(`Referencia de celda inválida: ${ref}`)
  return { col: columnaANumero(m[1]), fila: Number(m[2]) }
}

function hijos(el: Element, nombre: string): Element[] {
  const res: Element[] = []
  for (let n = el.firstChild; n; n = n.nextSibling) {
    if (n.nodeType === 1 && (n as Element).localName === nombre) res.push(n as Element)
  }
  return res
}

function escribirCelda(doc: Document, ref: string, valor: string) {
  ref = ref.toUpperCase()
  const { col, fila } = partirRef(ref)
  const sheetData = doc.getElementsByTagNameNS(NS_MAIN, 'sheetData')[0]
  if (!sheetData) throw new Error('Hoja sin sheetData')

  // Fila (se crea en orden si no existe)
  let filaEl = hijos(sheetData, 'row').find((r) => Number(r.getAttribute('r')) === fila)
  if (!filaEl) {
    filaEl = doc.createElementNS(NS_MAIN, 'row')
    filaEl.setAttribute('r', String(fila))
    const siguiente = hijos(sheetData, 'row').find((r) => Number(r.getAttribute('r')) > fila)
    sheetData.insertBefore(filaEl, siguiente ?? null)
  }

  // Celda (se crea en orden si no existe; si existe se conserva su estilo "s")
  let celda = hijos(filaEl, 'c').find((c) => c.getAttribute('r') === ref)
  if (!celda) {
    celda = doc.createElementNS(NS_MAIN, 'c')
    celda.setAttribute('r', ref)
    const siguiente = hijos(filaEl, 'c').find((c) => partirRef(c.getAttribute('r') ?? 'A1').col > col)
    filaEl.insertBefore(celda, siguiente ?? null)
  }

  while (celda.firstChild) celda.removeChild(celda.firstChild)
  if (valor === '') {
    celda.removeAttribute('t')
    return
  }
  celda.setAttribute('t', 'inlineStr')
  const is = doc.createElementNS(NS_MAIN, 'is')
  const t = doc.createElementNS(NS_MAIN, 't')
  t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve')
  t.appendChild(doc.createTextNode(valor))
  is.appendChild(t)
  celda.appendChild(is)
}
