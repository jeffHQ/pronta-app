import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login({ aviso }: { aviso?: string }) {
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrarConGoogle() {
    setEnviando(true)
    setError('')
    const { error } = await supabase!.auth.signInWithOAuth({
      provider: 'google',
      // Vuelve a esta misma app (GitHub Pages o localhost) después de elegir la cuenta.
      options: { redirectTo: window.location.origin + import.meta.env.BASE_URL, queryParams: { prompt: 'select_account' } },
    })
    if (error) {
      setError(error.message)
      setEnviando(false)
    }
  }

  return (
    <main className="centro">
      <div className="tarjeta login">
        <h1>PRONTA</h1>
        <p className="tenue">Acceso solo para administradores</p>
        {aviso && <p className="error">{aviso}</p>}
        {error && <p className="error">{error}</p>}
        <button className="primario" onClick={entrarConGoogle} disabled={enviando}>
          {enviando ? 'Redirigiendo a Google…' : 'Entrar con Google'}
        </button>
      </div>
    </main>
  )
}
