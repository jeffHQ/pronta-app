import { useEffect, useState } from 'react'
import BuscadorClientes from './BuscadorClientes'
import { nombreCompleto, type Cliente } from '../lib/cliente'
import { PLANTILLAS, descargarPlantilla, generarExcel, valoresIniciales, type Campo, type Valores } from '../plantillas'

export default function Generar({ cliente, onCliente }: { cliente: Cliente | null; onCliente: (c: Cliente | null) => void }) {
  const [plantillaId, setPlantillaId] = useState(PLANTILLAS[0].id)
  const plantilla = PLANTILLAS.find((p) => p.id === plantillaId)!
  const [valores, setValores] = useState<Valores>({})
  const [generando, setGenerando] = useState(false)
  const [error, setError] = useState('')

  // Al elegir cliente o formato, se precargan los datos del cliente.
  useEffect(() => {
    if (cliente) setValores(valoresIniciales(plantilla, cliente))
  }, [cliente, plantilla])

  async function descargar() {
    if (!cliente) return
    setGenerando(true)
    setError('')
    try {
      const base = await descargarPlantilla(plantilla)
      const bytes = await generarExcel(plantilla, base, valores, cliente)
      const blob = new Blob([bytes as BlobPart], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = plantilla.nombreArchivo(cliente)
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGenerando(false)
    }
  }

  return (
    <div className="generar">
      <section className="tarjeta">
        <div className="cabecera">
          <h2>Rellenar formato</h2>
          <select value={plantillaId} onChange={(e) => setPlantillaId(e.target.value)}>
            {PLANTILLAS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} · {p.descripcion}
              </option>
            ))}
          </select>
        </div>
        {cliente ? (
          <div className="elegido">
            <div>
              <strong>{nombreCompleto(cliente)}</strong>
              <span className="tenue">
                {' '}
                · {cliente.tipo_documento} {cliente.numero_documento}
              </span>
            </div>
            <button onClick={() => onCliente(null)}>Cambiar cliente</button>
          </div>
        ) : (
          <>
            <p className="tenue">Elige un cliente registrado para precargar el formato.</p>
            <BuscadorClientes onElegir={onCliente} />
          </>
        )}
      </section>

      {cliente && (
        <>
          {plantilla.secciones.map((s) => (
            <section className="tarjeta" key={s.titulo}>
              <h3>{s.titulo}</h3>
              <div className="rejilla">
                {s.campos.map((campo) => (
                  <CampoFormulario
                    key={campo.id}
                    campo={campo}
                    valor={valores[campo.id]}
                    onCambio={(v) => setValores((prev) => ({ ...prev, [campo.id]: v }))}
                  />
                ))}
              </div>
            </section>
          ))}
          <div className="pie-fijo">
            {error && <span className="error">{error}</span>}
            <button onClick={() => setValores(valoresIniciales(plantilla, cliente))}>Restablecer</button>
            <button className="primario" onClick={descargar} disabled={generando}>
              {generando ? 'Generando…' : 'Descargar Excel'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function CampoFormulario({
  campo,
  valor,
  onCambio,
}: {
  campo: Campo
  valor: string | boolean | undefined
  onCambio: (v: string | boolean) => void
}) {
  switch (campo.tipo) {
    case 'marca':
      return (
        <label className="marca">
          <input type="checkbox" checked={Boolean(valor)} onChange={(e) => onCambio(e.target.checked)} />
          {campo.etiqueta}
        </label>
      )
    case 'opcion':
      return (
        <label>
          {campo.etiqueta}
          <select value={String(valor ?? '')} onChange={(e) => onCambio(e.target.value)}>
            <option value="">—</option>
            {campo.opciones.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.etiqueta}
              </option>
            ))}
          </select>
        </label>
      )
    case 'fecha':
      return (
        <label>
          {campo.etiqueta}
          <input type="date" value={String(valor ?? '')} onChange={(e) => onCambio(e.target.value)} />
        </label>
      )
    case 'texto':
      return (
        <label className={campo.multilinea ? 'ancho' : ''}>
          {campo.etiqueta}
          {campo.multilinea ? (
            <textarea rows={2} value={String(valor ?? '')} onChange={(e) => onCambio(e.target.value)} />
          ) : (
            <input type="text" value={String(valor ?? '')} onChange={(e) => onCambio(e.target.value)} />
          )}
        </label>
      )
  }
}
