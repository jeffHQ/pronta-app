import type { Cliente } from '../lib/cliente'
import { rellenarXlsx, type Escritura, type XmlDom } from '../lib/rellenar-xlsx'
import { formato03 } from './formato-03'
import type { Campo, Plantilla, Valores } from './tipos'

export type { Plantilla, Valores, Campo } from './tipos'

/** Registro de formatos disponibles. Agrega aquí cada plantilla nueva. */
export const PLANTILLAS: Plantilla[] = [formato03]

/** "Hoja1!T3" → { hoja: "Hoja1", celda: "T3" }; "J9" → hoja principal. */
function ubicar(p: Plantilla, ref: string): { hoja: string; celda: string } {
  const i = ref.lastIndexOf('!')
  return i === -1 ? { hoja: p.hojaPrincipal, celda: ref } : { hoja: ref.slice(0, i), celda: ref.slice(i + 1) }
}

/** Valores del formulario precargados con los datos del cliente. */
export function valoresIniciales(p: Plantilla, c: Cliente): Valores {
  const v: Valores = {}
  for (const s of p.secciones) {
    for (const campo of s.campos) {
      if (campo.tipo === 'marca') v[campo.id] = campo.desde ? campo.desde(c) : false
      else v[campo.id] = (campo.desde?.(c) ?? '') || ''
    }
  }
  return v
}

/** Convierte "AAAA-MM-DD" en [DD, MM, AAAA]. */
function partesFecha(iso: string): [string, string, string] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  return m ? [m[3], m[2], m[1]] : null
}

function escriturasDeCampo(p: Plantilla, campo: Campo, valor: string | boolean): Escritura[] {
  const en = (ref: string | undefined, val: string): Escritura[] => (ref ? [{ ...ubicar(p, ref), valor: val }] : [])
  switch (campo.tipo) {
    case 'texto': {
      const t = String(valor ?? '').trim()
      if (!t) return []
      return en(campo.celda, campo.mayusculas === false ? t : t.toLocaleUpperCase('es-PE'))
    }
    case 'marca':
      return valor ? en(campo.celda, 'X') : []
    case 'opcion': {
      const op = campo.opciones.find((o) => o.valor === valor)
      return op ? en(op.celda, 'X') : []
    }
    case 'fecha': {
      const f = partesFecha(String(valor ?? ''))
      if (!f) return []
      if (campo.partes) return [...en(campo.partes.dia, f[0]), ...en(campo.partes.mes, f[1]), ...en(campo.partes.anio, f[2])]
      return en(campo.celda, f.join('/'))
    }
  }
}

export function escrituras(p: Plantilla, v: Valores, c: Cliente): Escritura[] {
  const res: Escritura[] = []
  for (const s of p.secciones) for (const campo of s.campos) res.push(...escriturasDeCampo(p, campo, v[campo.id]))
  if (p.extras) res.push(...p.extras(v, c))
  return res
}

export async function generarExcel(
  p: Plantilla,
  plantillaBytes: ArrayBuffer | Uint8Array,
  v: Valores,
  c: Cliente,
  dom?: XmlDom,
): Promise<Uint8Array> {
  return rellenarXlsx(plantillaBytes, escrituras(p, v, c), dom)
}

export async function descargarPlantilla(p: Plantilla): Promise<ArrayBuffer> {
  const r = await fetch(import.meta.env.BASE_URL + p.archivo)
  if (!r.ok) throw new Error(`No se pudo cargar la plantilla ${p.archivo} (${r.status})`)
  return r.arrayBuffer()
}
