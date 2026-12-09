import { useState } from 'react'
import * as XLSX from 'xlsx'
import { CAMPOS_CLIENTE, clienteVacio, type ClienteNuevo } from '../lib/cliente'
import { importarClientes } from '../lib/clientes-api'

type Fila = Record<string, unknown>
type CampoId = (typeof CAMPOS_CLIENTE)[number]['id']

/** Encabezados habituales para reconocer cada columna automáticamente. */
const ALIAS: Record<CampoId, string[]> = {
  tipo_documento: ['tipo documento', 'tipo de documento', 'tipo doc'],
  numero_documento: ['dni', 'n documento', 'numero documento', 'numero de documento', 'nro documento', 'documento', 'ce'],
  primer_apellido: ['primer apellido', 'apellido paterno', 'ap paterno', 'paterno'],
  segundo_apellido: ['segundo apellido', 'apellido materno', 'ap materno', 'materno'],
  nombres: ['nombres', 'nombre'],
  fecha_nacimiento: ['fecha de nacimiento', 'fecha nacimiento', 'f nacimiento', 'nacimiento'],
  ruc: ['ruc', 'n de ruc', 'numero de ruc'],
  razon_social: ['razon social', 'empresa', 'razon social de la empresa'],
  direccion: ['direccion', 'domicilio'],
  referencias: ['referencias', 'referencia'],
  distrito: ['distrito'],
  provincia: ['provincia'],
  region: ['region', 'departamento'],
  telefono_fijo: ['telefono fijo', 'telefono', 'fijo'],
  celular: ['celular', 'movil', 'telefono celular'],
  correo: ['correo', 'correo electronico', 'email', 'e mail'],
}

const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

function adivinarMapa(encabezados: string[]): Record<CampoId, string> {
  const mapa = {} as Record<CampoId, string>
  const usados = new Set<string>()
  for (const campo of CAMPOS_CLIENTE) {
    const alias = ALIAS[campo.id]
    const h = encabezados.find((e) => !usados.has(e) && alias.includes(normalizar(e)))
    if (h) {
      mapa[campo.id] = h
      usados.add(h)
    } else mapa[campo.id] = ''
  }
  return mapa
}

function aFecha(v: unknown): string | null {
  if (v instanceof Date && !isNaN(v.getTime())) {
    const d = new Date(v.getTime() - v.getTimezoneOffset() * 60000)
    return d.toISOString().slice(0, 10)
  }
  const s = String(v ?? '').trim()
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s)
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  return m ? m[0] : null
}

function convertir(fila: Fila, mapa: Record<CampoId, string>): ClienteNuevo {
  const c = clienteVacio() as unknown as Record<string, unknown>
  for (const campo of CAMPOS_CLIENTE) {
    const col = mapa[campo.id]
    if (!col) continue
    const v = fila[col]
    if (campo.tipo === 'fecha') c[campo.id] = aFecha(v)
    else c[campo.id] = v == null ? null : String(v).trim() || null
  }
  const tipo = normalizar(String(c.tipo_documento ?? 'dni'))
  c.tipo_documento = tipo.includes('ce') || tipo.includes('extranjer') ? 'CE' : 'DNI'
  // Los DNI pierden ceros a la izquierda si la celda era numérica.
  if (c.tipo_documento === 'DNI' && /^\d{1,7}$/.test(String(c.numero_documento ?? ''))) {
    c.numero_documento = String(c.numero_documento).padStart(8, '0')
  }
  return c as unknown as ClienteNuevo
}

export default function Importar() {
  const [libro, setLibro] = useState<XLSX.WorkBook | null>(null)
  const [hoja, setHoja] = useState('')
  const [filas, setFilas] = useState<Fila[]>([])
  const [encabezados, setEncabezados] = useState<string[]>([])
  const [mapa, setMapa] = useState<Record<CampoId, string> | null>(null)
  const [estado, setEstado] = useState('')
  const [error, setError] = useState('')
  const [importando, setImportando] = useState(false)

  function elegirHoja(wb: XLSX.WorkBook, nombre: string) {
    setHoja(nombre)
    const datos = XLSX.utils.sheet_to_json<Fila>(wb.Sheets[nombre], { defval: '', raw: true })
    const enc = Object.keys(datos[0] ?? {})
    setFilas(datos)
    setEncabezados(enc)
    setMapa(adivinarMapa(enc))
    setEstado('')
  }

  async function leerArchivo(f: File) {
    setError('')
    try {
      const wb = XLSX.read(await f.arrayBuffer(), { cellDates: true })
      setLibro(wb)
      elegirHoja(wb, wb.SheetNames[0])
    } catch (e) {
      setError('No se pudo leer el archivo: ' + (e as Error).message)
    }
  }

  const clientes = mapa ? filas.map((f) => convertir(f, mapa)) : []
  const validos = clientes.filter((c) => c.numero_documento && c.primer_apellido && c.nombres)
  const faltan = CAMPOS_CLIENTE.filter((c) => c.requerido && c.id !== 'tipo_documento' && mapa && !mapa[c.id])

  async function importar() {
    setImportando(true)
    setError('')
    try {
      const n = await importarClientes(validos)
      setEstado(`Se importaron o actualizaron ${n} clientes.`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setImportando(false)
    }
  }

  return (
    <section className="tarjeta">
      <h2>Importar clientes desde Excel</h2>
      <p className="tenue">
        Sube el Excel con los datos de clientes. Las columnas se reconocen por su encabezado y puedes corregirlas antes de
        importar. Si un N° de documento ya existe, se actualizan sus datos.
      </p>
      <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => e.target.files?.[0] && leerArchivo(e.target.files[0])} />

      {libro && libro.SheetNames.length > 1 && (
        <label className="en-linea">
          Hoja:
          <select value={hoja} onChange={(e) => elegirHoja(libro, e.target.value)}>
            {libro.SheetNames.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      )}

      {mapa && (
        <>
          <h3>Columnas</h3>
          <div className="rejilla">
            {CAMPOS_CLIENTE.map((campo) => (
              <label key={campo.id}>
                {campo.etiqueta}
                {campo.requerido && campo.id !== 'tipo_documento' && ' *'}
                <select value={mapa[campo.id]} onChange={(e) => setMapa({ ...mapa, [campo.id]: e.target.value })}>
                  <option value="">(no importar)</option>
                  {encabezados.map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <h3>
            Vista previa ({validos.length} de {clientes.length} filas válidas)
          </h3>
          <div className="tabla-scroll">
            <table>
              <thead>
                <tr>
                  {CAMPOS_CLIENTE.filter((c) => mapa[c.id]).map((c) => (
                    <th key={c.id}>{c.etiqueta}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {clientes.slice(0, 20).map((c, i) => (
                  <tr key={i}>
                    {CAMPOS_CLIENTE.filter((k) => mapa[k.id]).map((k) => (
                      <td key={k.id}>{String(c[k.id] ?? '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {faltan.length > 0 && <p className="error">Falta asignar: {faltan.map((c) => c.etiqueta).join(', ')}</p>}
          {error && <p className="error">{error}</p>}
          {estado && <p className="ok">{estado}</p>}
          <div className="botones">
            <button className="primario" onClick={importar} disabled={importando || faltan.length > 0 || !validos.length}>
              {importando ? 'Importando…' : `Importar ${validos.length} clientes`}
            </button>
          </div>
        </>
      )}
    </section>
  )
}
