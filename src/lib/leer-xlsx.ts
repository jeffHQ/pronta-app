import JSZip from 'jszip'

/**
 * Lector rápido de .xlsx: solo extrae los valores de las celdas.
 *
 * Los Excel de trabajo suelen tener formato aplicado hasta la fila 1.048.576
 * (el de clientes pesa 83 MB de XML por eso) y las librerías generales tardan
 * minutos en abrirlos. Aquí se recorre el XML con expresiones regulares y se
 * ignoran las celdas vacías, así un archivo así se lee en segundos.
 */

export type Valor = string | number | boolean
export interface HojaLeida {
  nombre: string
  filas: Valor[][]
}

const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
function decodificar(s: string): string {
  return s
    .replace(/_x([0-9A-Fa-f]{4})_/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&(#x[0-9a-fA-F]+|#\d+|\w+);/g, (m, e: string) =>
      e[0] === '#'
        ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
        : (ENTIDADES[e] ?? m),
    )
}

/** Texto de un <si> o <is>: concatena todos los <t>, ignorando la fonética (<rPh>). */
function textoRico(xml: string): string {
  const sinFonetica = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '')
  let res = ''
  for (const m of sinFonetica.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)) res += m[1]
  return decodificar(res)
}

function atributo(attrs: string, nombre: string): string | undefined {
  const m = new RegExp(`(?:^|\\s)${nombre}="([^"]*)"`).exec(attrs)
  return m?.[1]
}

function columna(ref: string): number {
  let n = 0
  for (let i = 0; i < ref.length; i++) {
    const c = ref.charCodeAt(i)
    if (c < 65 || c > 90) break
    n = n * 26 + (c - 64)
  }
  return n - 1
}

export async function leerXlsx(datos: ArrayBuffer | Uint8Array): Promise<HojaLeida[]> {
  const zip = await JSZip.loadAsync(datos)
  const leer = async (ruta: string) => (await zip.file(ruta)?.async('string')) ?? ''

  const compartidas: string[] = []
  for (const m of (await leer('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)) {
    compartidas.push(m[1] ? textoRico(m[1]) : '')
  }

  const rels = new Map<string, string>()
  for (const m of (await leer('xl/_rels/workbook.xml.rels')).matchAll(/<Relationship\b([^>]*)\/?>/g)) {
    const id = atributo(m[1], 'Id')
    const destino = atributo(m[1], 'Target')
    if (id && destino) rels.set(id, destino.startsWith('/') ? destino.slice(1) : 'xl/' + destino.replace(/^\.\//, ''))
  }

  const hojas: HojaLeida[] = []
  for (const m of (await leer('xl/workbook.xml')).matchAll(/<sheet\b([^>]*)\/?>/g)) {
    const nombre = decodificar(atributo(m[1], 'name') ?? '')
    const ruta = rels.get(atributo(m[1], 'r:id') ?? '')
    if (!ruta) continue
    hojas.push({ nombre, filas: leerHoja(await leer(ruta), compartidas) })
  }
  return hojas
}

function leerHoja(xml: string, compartidas: string[]): Valor[][] {
  const filas: Valor[][] = []
  // Solo celdas con contenido: <c ...>...</c>. Las vacías (<c .../>) no coinciden.
  const re = /<c\s([^>]*?[^/])>([\s\S]*?)<\/c>/g
  let m: RegExpExecArray | null
  while ((m = re.exec(xml))) {
    const attrs = m[1]
    const ref = atributo(attrs, 'r')
    if (!ref) continue
    const tipo = atributo(attrs, 't')
    const cuerpo = m[2]
    let valor: Valor | undefined
    if (tipo === 'inlineStr') {
      valor = textoRico(cuerpo)
    } else {
      const v = /<v>([\s\S]*?)<\/v>/.exec(cuerpo)?.[1]
      if (v === undefined) continue
      if (tipo === 's') valor = compartidas[Number(v)] ?? ''
      else if (tipo === 'str' || tipo === 'e') valor = decodificar(v)
      else if (tipo === 'b') valor = v === '1'
      else valor = Number(v)
    }
    if (valor === '') continue
    const fila = Number(ref.replace(/^[A-Z]+/, '')) - 1
    ;(filas[fila] ??= [])[columna(ref)] = valor
  }
  // Rellena huecos para que sea una matriz normal.
  const res: Valor[][] = []
  for (let i = 0; i < filas.length; i++) res.push(Array.from(filas[i] ?? [], (v) => v ?? ''))
  return res
}
