import type { Cliente, ClienteNuevo } from './cliente'
import { supabase } from './supabase'

function db() {
  if (!supabase) throw new Error('Supabase no está configurado')
  return supabase
}

export async function buscarClientes(texto: string, limite = 50): Promise<Cliente[]> {
  let q = db().from('clientes').select('*').order('primer_apellido').limit(limite)
  const t = texto.trim().replace(/[%,()]/g, ' ')
  if (t) {
    const p = `%${t}%`
    q = q.or(`numero_documento.ilike.${p},ruc.ilike.${p},razon_social.ilike.${p},primer_apellido.ilike.${p},segundo_apellido.ilike.${p},nombres.ilike.${p}`)
  }
  const { data, error } = await q
  if (error) throw error
  return data as Cliente[]
}

export async function guardarCliente(c: ClienteNuevo, id?: string): Promise<Cliente> {
  const datos = limpiar(c)
  const { data, error } = id
    ? await db().from('clientes').update(datos).eq('id', id).select().single()
    : await db().from('clientes').insert(datos).select().single()
  if (error) throw error
  return data as Cliente
}

export async function eliminarCliente(id: string) {
  const { error } = await db().from('clientes').delete().eq('id', id)
  if (error) throw error
}

/** Inserta o actualiza en bloque usando el N° de documento como clave. */
export async function importarClientes(entrada: ClienteNuevo[]): Promise<number> {
  // Si el Excel repite un documento, se queda la última fila (Postgres no admite duplicados en un mismo upsert).
  const lista = [...new Map(entrada.map((c) => [String(c.numero_documento).trim(), c])).values()]
  let total = 0
  for (let i = 0; i < lista.length; i += 500) {
    const lote = lista.slice(i, i + 500).map(limpiar)
    const { error, count } = await db()
      .from('clientes')
      .upsert(lote, { onConflict: 'numero_documento', count: 'exact' })
    if (error) throw error
    total += count ?? lote.length
  }
  return total
}

function limpiar(c: ClienteNuevo): ClienteNuevo {
  const r = { ...c } as Record<string, unknown>
  delete r.id
  delete r.creado_en
  delete r.actualizado_en
  for (const [k, v] of Object.entries(r)) {
    if (typeof v === 'string') r[k] = v.trim() === '' ? null : v.trim()
  }
  r.numero_documento = String(r.numero_documento ?? '')
  r.extra = r.extra ?? {}
  return r as unknown as ClienteNuevo
}
