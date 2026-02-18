'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    if (authError) { setError('Credenciales incorrectas'); setLoading(false); return }
    router.push('/')
    router.refresh()
  }

  return (
    <div className='min-h-screen bg-zinc-950 flex items-center justify-center relative overflow-hidden'>
      <div className='absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500' />
      <div className='relative z-10 w-full max-w-md mx-4'>
        <div className='text-center mb-10'>
          <div className='inline-flex items-center gap-3 mb-4'>
            <div className='w-10 h-10 bg-amber-500 rounded-sm flex items-center justify-center'>
              <svg className='w-6 h-6 text-zinc-950' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={2.5}>
                <path strokeLinecap='round' strokeLinejoin='round' d='M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21' />
              </svg>
            </div>
            <span className='text-2xl font-bold text-white tracking-tight'>SNELEKE</span>
          </div>
          <p className='text-zinc-500 text-sm tracking-widest uppercase'>Sistema de Gestion RRHH</p>
        </div>
        <div className='bg-zinc-900/80 border border-zinc-800 rounded-lg p-8 backdrop-blur-sm'>
          <h2 className='text-lg font-semibold text-white mb-6'>Iniciar sesion</h2>
          <form onSubmit={handleLogin} className='space-y-5'>
            <div>
              <label className='block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2'>Email</label>
              <input type='email' value={email} onChange={(e) => setEmail(e.target.value)}
                className='w-full bg-zinc-950 border border-zinc-700 rounded-md px-4 py-3 text-white text-sm focus:outline-none focus:border-amber-500 placeholder:text-zinc-600 transition-colors'
                placeholder='tu@empresa.com' required />
            </div>
            <div>
              <label className='block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-2'>Contrasena</label>
              <input type='password' value={password} onChange={(e) => setPassword(e.target.value)}
                className='w-full bg-zinc-950 border border-zinc-700 rounded-md px-4 py-3 text-white text-sm focus:outline-none focus:border-amber-500 placeholder:text-zinc-600 transition-colors'
                placeholder='********' required />
            </div>
            {error && <div className='bg-red-500/10 border border-red-500/20 rounded-md px-4 py-3'><p className='text-red-400 text-sm'>{error}</p></div>}
            <button type='submit' disabled={loading}
              className='w-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold py-3 rounded-md transition-all text-sm tracking-wide uppercase disabled:opacity-50'>
              {loading ? 'Accediendo...' : 'Acceder'}
            </button>
          </form>
        </div>
        <p className='text-center text-zinc-600 text-xs mt-8'>Sistema interno - Acceso autorizado unicamente</p>
      </div>
    </div>
  )
}
