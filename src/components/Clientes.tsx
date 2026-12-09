import { useState, type FormEvent } from 'react'
import BuscadorClientes from './BuscadorClientes'
import { CAMPOS_CLIENTE, clienteVacio, nombreCompleto, type Cliente, type ClienteNuevo } from '../lib/cliente'
import { eliminarCliente, guardarCliente } from '../lib/clientes-api'

export default function Clientes({ onGenerar }: { onGenerar: (c: Cliente) => void }) {
  const [editando, setEditando] = useState<{ id?: string; datos: ClienteNuevo } | null>(null)
  const [recargar, setRecargar] = useState(0)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function guardar(e: FormEvent) {
    e.preventDefault()
    if (!editando) return
    setGuardando(true)
    setError('')
    try {
      await guardarCliente(editando.datos, editando.id)
      setEditando(null)
      setRecargar((n) => n + 1)
    } catch (err) {
      const m = (err as Error).message
      setError(m.includes('duplicate') ? 'Ya existe un cliente con ese N° de documento' : m)
    } finally {
      setGuardando(false)
    }
  }

  async function borrar(c: Cliente) {
    if (!confirm(`¿Eliminar a ${nombreCompleto(c)}? Esta acción no se puede deshacer.`)) return
    try {
      await eliminarCliente(c.id)
      setRecargar((n) => n + 1)
    } catch (err) {
      alert((err as Error).message)
    }
  }

  if (editando) {
    const d = editando.datos
    const cambiar = (k: keyof ClienteNuevo, v: string) => setEditando({ ...editando, datos: { ...d, [k]: v } })
    return (
      <form className="tarjeta" onSubmit={guardar}>
        <h2>{editando.id ? 'Editar cliente' : 'Nuevo cliente'}</h2>
        <div className="rejilla">
          {CAMPOS_CLIENTE.map((campo) => (
            <label key={campo.id} className={campo.tipo === 'largo' ? 'ancho' : ''}>
              {campo.etiqueta}
              {campo.requerido && ' *'}
              {campo.id === 'tipo_documento' ? (
                <select value={d.tipo_documento} onChange={(e) => cambiar('tipo_documento', e.target.value)}>
                  <option value="DNI">DNI</option>
                  <option value="CE">Carné de extranjería</option>
                  <option value="RUC">RUC</option>
                </select>
              ) : campo.tipo === 'largo' ? (
                <textarea rows={2} value={(d[campo.id] as string | null) ?? ''} onChange={(e) => cambiar(campo.id, e.target.value)} />
              ) : (
                <input
                  type={campo.tipo === 'fecha' ? 'date' : campo.tipo === 'correo' ? 'email' : 'text'}
                  autoComplete={campo.tipo === 'clave' ? 'off' : undefined}
                  value={(d[campo.id] as string | null) ?? ''}
                  required={campo.requerido}
                  onChange={(e) => cambiar(campo.id, e.target.value)}
                />
              )}
            </label>
          ))}
        </div>
        {error && <p className="error">{error}</p>}
        <div className="botones">
          <button type="button" onClick={() => setEditando(null)}>
            Cancelar
          </button>
          <button className="primario" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    )
  }

  return (
    <section className="tarjeta">
      <div className="cabecera">
        <h2>Clientes</h2>
        <button className="primario" onClick={() => setEditando({ datos: clienteVacio() })}>
          + Nuevo cliente
        </button>
      </div>
      <BuscadorClientes
        recargar={recargar}
        onElegir={onGenerar}
        acciones={(c) => (
          <>
            <button onClick={() => onGenerar(c)}>Rellenar formato</button>
            <button onClick={() => setEditando({ id: c.id, datos: c })}>Editar</button>
            <button className="peligro" onClick={() => borrar(c)}>
              Eliminar
            </button>
          </>
        )}
      />
    </section>
  )
}
