import { useEffect, useState } from 'react'
import { buscarClientes } from '../lib/clientes-api'
import { nombreCompleto, type Cliente } from '../lib/cliente'

/** Lista de clientes con búsqueda por DNI, apellidos o nombres. */
export default function BuscadorClientes({
  onElegir,
  acciones,
  recargar = 0,
}: {
  onElegir?: (c: Cliente) => void
  acciones?: (c: Cliente) => React.ReactNode
  recargar?: number
}) {
  const [texto, setTexto] = useState('')
  const [lista, setLista] = useState<Cliente[]>([])
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    let vigente = true
    setCargando(true)
    const t = setTimeout(() => {
      buscarClientes(texto)
        .then((r) => vigente && (setLista(r), setError('')))
        .catch((e) => vigente && setError(e.message))
        .finally(() => vigente && setCargando(false))
    }, 250)
    return () => {
      vigente = false
      clearTimeout(t)
    }
  }, [texto, recargar])

  return (
    <div className="buscador">
      <input
        type="search"
        placeholder="Buscar por DNI, apellidos o nombres…"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        autoFocus
      />
      {error && <p className="error">{error}</p>}
      <ul className="lista">
        {lista.map((c) => (
          <li key={c.id}>
            <button className="fila" onClick={() => onElegir?.(c)} disabled={!onElegir}>
              <span className="doc">
                {c.tipo_documento} {c.numero_documento}
              </span>
              <span>{nombreCompleto(c)}</span>
            </button>
            {acciones && <span className="acciones">{acciones(c)}</span>}
          </li>
        ))}
        {!cargando && lista.length === 0 && !error && <li className="tenue vacio">Sin resultados</li>}
      </ul>
    </div>
  )
}
