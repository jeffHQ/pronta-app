import { useMemo, useState } from 'react'
import { CAMPOS_CLIENTE } from '../lib/cliente'
import { importarClientes } from '../lib/clientes-api'
import { leerXlsx, type HojaLeida } from '../lib/leer-xlsx'
import {
  COLUMNAS_IMPORTABLES,
  adivinarMapa,
  convertirFilas,
  detectarEncabezado,
  type Mapa,
} from '../lib/importar-clientes'

async function leerArchivo(f: File): Promise<HojaLeida[]> {
  const datos = await f.arrayBuffer()
  if (/\.xlsx$/i.test(f.name)) return leerXlsx(datos)
  // .xls / .csv: lector general (más lento, solo para formatos antiguos).
  const XLSX = await import('xlsx')
  const wb = XLSX.read(datos, { raw: true })
  return wb.SheetNames.map((nombre) => ({
    nombre,
    filas: XLSX.utils.sheet_to_json(wb.Sheets[nombre], { header: 1, defval: '', raw: true }),
  }))
}

export default function Importar() {
  const [hojas, setHojas] = useState<HojaLeida[]>([])
  const [hoja, setHoja] = useState(0)
  const [filaEnc, setFilaEnc] = useState(0)
  const [mapa, setMapa] = useState<Mapa | null>(null)
  const [estado, setEstado] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState('')

  function elegirHoja(lista: HojaLeida[], i: number) {
    setHoja(i)
    const filas = lista[i]?.filas ?? []
    const enc = detectarEncabezado(filas)
    setFilaEnc(enc)
    setMapa(adivinarMapa(filas[enc] ?? []))
    setEstado('')
  }

  async function abrir(f: File) {
    setError('')
    setEstado('')
    setOcupado('Leyendo archivo…')
    try {
      const lista = await leerArchivo(f)
      setHojas(lista)
      // Elige la primera hoja que tenga datos con encabezados reconocibles.
      const i = Math.max(
        0,
        lista.findIndex((h) => h.filas.length > 1 && Object.values(adivinarMapa(h.filas[detectarEncabezado(h.filas)] ?? [])).filter((x) => x >= 0).length >= 2),
      )
      elegirHoja(lista, i)
    } catch (e) {
      setError('No se pudo leer el archivo: ' + (e as Error).message)
    } finally {
      setOcupado('')
    }
  }

  const filas = hojas[hoja]?.filas ?? []
  const encabezados = filas[filaEnc] ?? []
  const resultado = useMemo(() => (mapa ? convertirFilas(filas, filaEnc, mapa) : null), [filas, filaEnc, mapa])
  const faltaDoc = mapa && mapa.numero_documento < 0
  const faltaNombre = mapa && mapa.nombre_completo < 0 && mapa.nombres < 0
  const columnasVista = CAMPOS_CLIENTE.filter((c) =>
    resultado?.clientes.some((x) => x[c.id] !== null && x[c.id] !== ''),
  )

  async function importar() {
    if (!resultado) return
    setOcupado('Importando…')
    setError('')
    try {
      const n = await importarClientes(resultado.clientes)
      setEstado(`Listo: se importaron o actualizaron ${n} clientes.`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setOcupado('')
    }
  }

  return (
    <section className="tarjeta">
      <h2>Importar clientes desde Excel</h2>
      <p className="tenue">
        Sube el Excel con los datos de clientes. Las columnas se reconocen por su encabezado y puedes corregirlas antes de
        importar. Si un N° de documento ya existe, se actualizan sus datos. Las contraseñas (p. ej. «CLAVE SEL») no se
        importan.
      </p>
      <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => e.target.files?.[0] && abrir(e.target.files[0])} />
      {ocupado && <p className="tenue">{ocupado}</p>}
      {error && <p className="error">{error}</p>}

      {hojas.length > 1 && (
        <label className="en-linea">
          Hoja:
          <select value={hoja} onChange={(e) => elegirHoja(hojas, Number(e.target.value))}>
            {hojas.map((h, i) => (
              <option key={h.nombre} value={i}>
                {h.nombre}
              </option>
            ))}
          </select>
        </label>
      )}

      {mapa && resultado && (
        <>
          <h3>Columnas (encabezados en la fila {filaEnc + 1})</h3>
          <div className="rejilla">
            {COLUMNAS_IMPORTABLES.map((c) => (
              <label key={c.id}>
                {c.etiqueta}
                <select value={mapa[c.id]} onChange={(e) => setMapa({ ...mapa, [c.id]: Number(e.target.value) })}>
                  <option value={-1}>(no importar)</option>
                  {encabezados.map((h, i) =>
                    String(h).trim() ? (
                      <option key={i} value={i}>
                        {String(h)}
                      </option>
                    ) : null,
                  )}
                </select>
              </label>
            ))}
          </div>

          <h3>Vista previa: {resultado.clientes.length} clientes</h3>
          <p className="tenue">
            Los nombres completos se separan como «nombres + primer apellido + segundo apellido»; revisa los casos raros
            después en Clientes.
            {resultado.duplicados > 0 && ` Se combinaron ${resultado.duplicados} filas con DNI repetido.`}
          </p>
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr>
                  {columnasVista.map((c) => (
                    <th key={c.id}>{c.etiqueta}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {resultado.clientes.slice(0, 50).map((c, i) => (
                  <tr key={i}>
                    {columnasVista.map((k) => (
                      <td key={k.id}>{String(c[k.id] ?? '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {resultado.sinDocumento.length > 0 && (
            <details className="aviso">
              <summary>{resultado.sinDocumento.length} filas sin DNI no se importarán (ver lista)</summary>
              <ul>
                {resultado.sinDocumento.map((s) => (
                  <li key={s.fila}>
                    Fila {s.fila}: {s.nombre}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {faltaDoc && <p className="error">Asigna la columna del N° de documento.</p>}
          {faltaNombre && <p className="error">Asigna la columna del nombre.</p>}
          {estado && <p className="ok">{estado}</p>}
          <div className="botones">
            <button
              className="primario"
              onClick={importar}
              disabled={!!ocupado || !!faltaDoc || !!faltaNombre || !resultado.clientes.length}
            >
              {`Importar ${resultado.clientes.length} clientes`}
            </button>
          </div>
        </>
      )}
    </section>
  )
}
