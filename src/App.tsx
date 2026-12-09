import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, supabaseConfigurado } from './lib/supabase'
import type { Cliente } from './lib/cliente'
import Login from './components/Login'
import Clientes from './components/Clientes'
import Generar from './components/Generar'
import Importar from './components/Importar'

type Vista = 'generar' | 'clientes' | 'importar'

export default function App() {
  const [sesion, setSesion] = useState<Session | null>(null)
  const [cargando, setCargando] = useState(true)
  const [vista, setVista] = useState<Vista>('generar')
  const [clienteElegido, setClienteElegido] = useState<Cliente | null>(null)

  useEffect(() => {
    if (!supabase) return setCargando(false)
    supabase.auth.getSession().then(({ data }) => {
      setSesion(data.session)
      setCargando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabaseConfigurado) {
    return (
      <main className="centro">
        <div className="tarjeta">
          <h1>Falta configurar Supabase</h1>
          <p>
            Crea un archivo <code>.env.local</code> a partir de <code>.env.example</code> con la URL y la anon key de tu
            proyecto, o configura los secretos del repositorio para el despliegue. Los pasos están en el README.
          </p>
        </div>
      </main>
    )
  }
  if (cargando) return <main className="centro">Cargando…</main>
  if (!sesion) return <Login />

  const generarPara = (c: Cliente) => {
    setClienteElegido(c)
    setVista('generar')
  }

  return (
    <div className="app">
      <header className="barra">
        <strong className="marca">PRONTA</strong>
        <nav>
          <button className={vista === 'generar' ? 'activo' : ''} onClick={() => setVista('generar')}>
            Rellenar formato
          </button>
          <button className={vista === 'clientes' ? 'activo' : ''} onClick={() => setVista('clientes')}>
            Clientes
          </button>
          <button className={vista === 'importar' ? 'activo' : ''} onClick={() => setVista('importar')}>
            Importar Excel
          </button>
        </nav>
        <span className="usuario">
          {sesion.user.email}
          <button className="enlace" onClick={() => supabase!.auth.signOut()}>
            Salir
          </button>
        </span>
      </header>
      <main className="contenido">
        {vista === 'generar' && <Generar cliente={clienteElegido} onCliente={setClienteElegido} />}
        {vista === 'clientes' && <Clientes onGenerar={generarPara} />}
        {vista === 'importar' && <Importar />}
      </main>
    </div>
  )
}
