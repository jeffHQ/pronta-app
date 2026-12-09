import { clienteVacio, type ClienteNuevo } from './cliente'
import type { Valor } from './leer-xlsx'

/**
 * Convierte filas de un Excel de clientes en registros para la base de datos.
 * Pensado para "Datos de SUCAMEC.xlsx" (NOMBRE, DNI, TELEFONO, VENCIMIENTO,
 * CORREO, ...), pero reconoce también columnas separadas de apellidos.
 */

export const COLUMNAS_IMPORTABLES = [
  { id: 'nombre_completo', etiqueta: 'Nombre completo (se separa en nombres y apellidos)' },
  { id: 'nombres', etiqueta: 'Nombres' },
  { id: 'primer_apellido', etiqueta: 'Primer apellido' },
  { id: 'segundo_apellido', etiqueta: 'Segundo apellido' },
  { id: 'tipo_documento', etiqueta: 'Tipo de documento' },
  { id: 'numero_documento', etiqueta: 'N° de documento (DNI) *' },
  { id: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento' },
  { id: 'telefono', etiqueta: 'Teléfono (celular o fijo, se detecta)' },
  { id: 'celular', etiqueta: 'Celular' },
  { id: 'telefono_fijo', etiqueta: 'Teléfono fijo' },
  { id: 'correo', etiqueta: 'Correo electrónico' },
  { id: 'fecha_vencimiento', etiqueta: 'Vencimiento de licencia' },
  { id: 'ruc', etiqueta: 'RUC' },
  { id: 'razon_social', etiqueta: 'Razón social' },
  { id: 'direccion', etiqueta: 'Dirección' },
  { id: 'referencias', etiqueta: 'Referencias' },
  { id: 'distrito', etiqueta: 'Distrito' },
  { id: 'provincia', etiqueta: 'Provincia' },
  { id: 'region', etiqueta: 'Región' },
  { id: 'clave_sel', etiqueta: 'Clave SEL' },
  { id: 'notas', etiqueta: 'Notas / observaciones' },
] as const

export type ColumnaId = (typeof COLUMNAS_IMPORTABLES)[number]['id']
export type Mapa = Record<ColumnaId, number> // índice de columna, -1 = no importar

const ALIAS: Record<ColumnaId, string[]> = {
  nombre_completo: ['nombre', 'nombre completo', 'apellidos y nombres', 'nombres y apellidos', 'cliente'],
  nombres: ['nombres'],
  primer_apellido: ['primer apellido', 'apellido paterno', 'ap paterno', 'paterno'],
  segundo_apellido: ['segundo apellido', 'apellido materno', 'ap materno', 'materno'],
  tipo_documento: ['tipo documento', 'tipo de documento', 'tipo doc'],
  numero_documento: ['dni', 'n documento', 'numero documento', 'numero de documento', 'nro documento', 'documento'],
  fecha_nacimiento: ['fecha de nacimiento', 'fecha nacimiento', 'f nacimiento', 'nacimiento'],
  telefono: ['telefono', 'telefonos', 'tel'],
  celular: ['celular', 'movil', 'telefono celular'],
  telefono_fijo: ['telefono fijo', 'fijo'],
  correo: ['correo', 'correo electronico', 'email', 'e mail'],
  fecha_vencimiento: ['vencimiento', 'fecha de vencimiento', 'fecha vencimiento', 'vence'],
  ruc: ['ruc', 'n de ruc', 'numero de ruc'],
  razon_social: ['razon social', 'empresa'],
  direccion: ['direccion', 'domicilio'],
  referencias: ['referencias', 'referencia'],
  distrito: ['distrito'],
  provincia: ['provincia'],
  region: ['region', 'departamento'],
  clave_sel: ['clave sel', 'clave', 'contrasena sel', 'password sel'],
  notas: ['notas', 'observaciones', 'observacion', 'monto', 'comentarios'],
}

export const normalizar = (s: unknown) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** Busca la fila de encabezados (la primera de las 20 iniciales con al menos 2 columnas reconocidas). */
export function detectarEncabezado(filas: Valor[][]): number {
  const todos = new Set(Object.values(ALIAS).flat())
  for (let i = 0; i < Math.min(filas.length, 20); i++) {
    const n = (filas[i] ?? []).filter((v) => todos.has(normalizar(v))).length
    if (n >= 2) return i
  }
  return 0
}

export function adivinarMapa(encabezados: Valor[]): Mapa {
  const mapa = {} as Mapa
  const usados = new Set<number>()
  for (const { id } of COLUMNAS_IMPORTABLES) {
    const i = encabezados.findIndex((e, j) => !usados.has(j) && ALIAS[id].includes(normalizar(e)))
    mapa[id] = i
    if (i >= 0) usados.add(i)
  }
  // "NOMBRES" solo es nombre completo si no hay columnas de apellidos.
  if (mapa.nombre_completo < 0 && mapa.nombres >= 0 && mapa.primer_apellido < 0) {
    mapa.nombre_completo = mapa.nombres
    mapa.nombres = -1
  }
  return mapa
}

const PARTICULAS = new Set(['DE', 'DEL', 'LA', 'LAS', 'LOS', 'SAN', 'SANTA', 'Y', 'VDA', 'VIUDA'])

/**
 * "ADRIAN GUILLERMO DE LA CRUZ MENDOZA" → nombres "ADRIAN GUILLERMO",
 * apellidos "DE LA CRUZ" y "MENDOZA". Se asume el orden nombres + apellidos.
 */
export function dividirNombre(completo: string): { nombres: string; primer_apellido: string; segundo_apellido: string } {
  const palabras = completo.trim().toUpperCase().split(/\s+/).filter(Boolean)
  // Agrupa partículas con la palabra siguiente ("DE LA CRUZ" es un solo apellido).
  const bloques: string[] = []
  let pendiente: string[] = []
  for (const p of palabras) {
    pendiente.push(p)
    if (!PARTICULAS.has(p)) {
      bloques.push(pendiente.join(' '))
      pendiente = []
    }
  }
  if (pendiente.length) bloques.push(pendiente.join(' '))

  if (bloques.length >= 3) {
    return {
      nombres: bloques.slice(0, -2).join(' '),
      primer_apellido: bloques[bloques.length - 2],
      segundo_apellido: bloques[bloques.length - 1],
    }
  }
  if (bloques.length === 2) return { nombres: bloques[0], primer_apellido: bloques[1], segundo_apellido: '' }
  return { nombres: bloques[0] ?? '', primer_apellido: '', segundo_apellido: '' }
}

const pad = (n: number | string) => String(n).padStart(2, '0')

/** Acepta fecha serial de Excel, AAAA-MM-DD, DD/MM/AAAA o MM/DD/AAAA (si el mes no cabe como día). */
export function aFecha(v: Valor): string | null {
  if (typeof v === 'number') {
    if (v < 1000 || v > 100000) return null
    const d = new Date(Math.round((v - 25569) * 86400000))
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
  }
  const s = String(v ?? '').trim()
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s)
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s)
  if (!m) return null
  let [dia, mes] = [Number(m[1]), Number(m[2])]
  if (mes > 12 && dia <= 12) [dia, mes] = [mes, dia] // venía como MM/DD/AAAA
  if (dia < 1 || dia > 31 || mes < 1 || mes > 12) return null
  return `${m[3]}-${pad(mes)}-${pad(dia)}`
}

const texto = (v: Valor | undefined) => String(v ?? '').replace(/\s+/g, ' ').trim()
const esCorreo = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)

export interface Resultado {
  clientes: ClienteNuevo[]
  sinDocumento: { fila: number; nombre: string }[]
  duplicados: number
}

export function convertirFilas(filas: Valor[][], filaEncabezado: number, mapa: Mapa): Resultado {
  const porDocumento = new Map<string, ClienteNuevo>()
  const sinDocumento: Resultado['sinDocumento'] = []
  let duplicados = 0
  const col = (fila: Valor[], id: ColumnaId) => (mapa[id] >= 0 ? fila[mapa[id]] : undefined)

  for (let i = filaEncabezado + 1; i < filas.length; i++) {
    const fila = filas[i] ?? []
    if (!fila.some((v) => texto(v))) continue
    const c = clienteVacio()
    const notas: string[] = []

    // Nombre
    if (mapa.nombre_completo >= 0) Object.assign(c, dividirNombre(texto(col(fila, 'nombre_completo'))))
    for (const id of ['nombres', 'primer_apellido', 'segundo_apellido'] as const) {
      const t = texto(col(fila, id)).toUpperCase()
      if (t) c[id] = t
    }

    // Documento
    let doc = texto(col(fila, 'numero_documento')).replace(/\s|\.|-/g, '')
    const tipo = normalizar(col(fila, 'tipo_documento'))
    c.tipo_documento = tipo.includes('ruc')
      ? 'RUC'
      : tipo.includes('ce') || tipo.includes('extranjer')
        ? 'CE'
        : /^(10|15|17|20)\d{9}$/.test(doc)
          ? 'RUC' // 11 dígitos: RUC de persona natural (10) o empresa (20)
          : 'DNI'
    if (c.tipo_documento === 'DNI' && /^\d{5,7}$/.test(doc)) doc = doc.padStart(8, '0') // ceros perdidos
    c.numero_documento = doc
    if (c.tipo_documento === 'RUC') {
      c.ruc = doc
      // Para una empresa el "nombre" es la razón social, no se separa en apellidos.
      if (doc.startsWith('20')) {
        const razon = texto(col(fila, 'nombre_completo')).toUpperCase() || c.nombres
        Object.assign(c, { razon_social: razon, nombres: razon, primer_apellido: '', segundo_apellido: '' })
      }
    }

    const clave = texto(col(fila, 'clave_sel'))
    if (clave) c.clave_sel = clave

    // Teléfonos
    const tels = [texto(col(fila, 'telefono')), texto(col(fila, 'celular')), texto(col(fila, 'telefono_fijo'))]
    for (const t of tels) {
      const digitos = t.replace(/\D/g, '')
      if (!digitos) continue
      if (/^9\d{8}$/.test(digitos) && !c.celular) c.celular = digitos
      else if (!c.telefono_fijo) c.telefono_fijo = digitos
    }

    // Correo (si la celda trae otra cosa, va a notas)
    const correo = texto(col(fila, 'correo'))
    if (esCorreo(correo)) c.correo = correo.toLowerCase()
    else if (correo) notas.push(correo)

    // Fechas
    c.fecha_nacimiento = aFecha(col(fila, 'fecha_nacimiento') ?? '')
    const venc = col(fila, 'fecha_vencimiento')
    c.fecha_vencimiento = aFecha(venc ?? '')
    if (!c.fecha_vencimiento && texto(venc)) notas.push(`Vencimiento: ${texto(venc)}`)

    for (const id of ['ruc', 'razon_social', 'direccion', 'referencias', 'distrito', 'provincia', 'region'] as const) {
      const t = texto(col(fila, id))
      if (t) c[id] = t
    }
    const nota = texto(col(fila, 'notas'))
    if (nota) notas.push(nota)
    c.notas = notas.length ? notas.join(' · ') : null

    if (!doc) {
      if (c.nombres || c.primer_apellido)
        sinDocumento.push({ fila: i + 1, nombre: [c.nombres, c.primer_apellido, c.segundo_apellido].filter(Boolean).join(' ') })
      continue
    }

    if (!c.nombres) c.nombres = '(SIN NOMBRE)'

    // Si el documento se repite, se combinan los datos (lo más reciente gana, sin borrar lo que ya había).
    const previo = porDocumento.get(doc)
    if (previo) {
      duplicados++
      const combinado = { ...previo } as Record<string, unknown>
      for (const [k, v] of Object.entries(c)) if (v !== null && v !== '' && k !== 'extra') combinado[k] = v
      if (previo.notas && c.notas && previo.notas !== c.notas) combinado.notas = `${previo.notas} · ${c.notas}`
      porDocumento.set(doc, combinado as unknown as ClienteNuevo)
    } else porDocumento.set(doc, c)
  }
  return { clientes: [...porDocumento.values()], sinDocumento, duplicados }
}
