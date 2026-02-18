'use client'
import { createClient } from '@/lib/supabase/client'
import { useRouter, usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

type UserProfile = { rol: string; nombre: string; apellidos: string; turno: string | null }

const NAV: Record<string, { label: string; href: string; icon: string }[]> = {
  rrhh: [
    { label: 'Dashboard', href: '/rrhh', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0h4' },
    { label: 'Mapa Puestos', href: '/encargado', icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7' },
  ],
  jefe_turno: [
    { label: 'Mapa Puestos', href: '/encargado', icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7' },
    { label: 'Activacion ETT', href: '/jefe/ett', icon: 'M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z' },
    { label: 'Alertas', href: '/jefe/alertas', icon: 'M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0' },
  ],
  encargado: [
    { label: 'Mapa Puestos', href: '/encargado', icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7' },
  ],
  empleado: [
    { label: 'Inicio', href: '/empleado', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0h4' },
  ],
}

const TURNO_LABELS: Record<string, string> = { manana: 'Manana 06-14h', tarde: 'Tarde 14-22h', noche: 'Noche 22-06h' }

const ROL_LABELS: Record<string, string> = { rrhh: 'RRHH', jefe_turno: 'JEFE DE TURNO', encargado: 'ENCARGADO', empleado: 'EMPLEADO' }

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      const { data } = await supabase.from('perfiles').select('rol, nombre, apellidos, turno').eq('id', user.id).single()
      if (data) setProfile(data)
      setLoading(false)
    }
    load()
  }, [])

  const handleLogout = async () => { await supabase.auth.signOut(); router.push('/login'); router.refresh() }

  if (loading) return <div className='min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400'>Cargando...</div>

  const navItems = profile ? NAV[profile.rol] || [] : []

  return (
    <div className='h-screen bg-zinc-950 flex overflow-hidden'>
      {/* Sidebar - FIXED */}
      <aside className='w-64 bg-zinc-900 border-r border-zinc-800 flex flex-col flex-shrink-0 h-screen'>
        {/* Logo */}
        <div className='h-16 flex items-center gap-3 px-4 border-b border-zinc-800 flex-shrink-0'>
          <div className='w-8 h-8 bg-amber-500 rounded-sm flex items-center justify-center'>
            <svg className='w-5 h-5 text-zinc-950' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={2.5}>
              <path strokeLinecap='round' strokeLinejoin='round' d='M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21' />
            </svg>
          </div>
          <span className='text-lg font-bold text-white tracking-tight'>SNELEKE</span>
        </div>

        {/* Navigation */}
        <nav className='flex-1 py-4 px-2 space-y-1 overflow-y-auto'>
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <a key={item.href} href={item.href}
                className={'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all ' + (isActive ? 'bg-amber-500/10 text-amber-500' : 'text-zinc-400 hover:text-white hover:bg-zinc-800')}>
                <svg className='w-5 h-5 flex-shrink-0' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={1.5}><path strokeLinecap='round' strokeLinejoin='round' d={item.icon} /></svg>
                <span className='font-medium'>{item.label}</span>
              </a>
            )
          })}
        </nav>

        {/* User info - ALWAYS VISIBLE AT BOTTOM */}
        <div className='p-4 border-t border-zinc-800 flex-shrink-0'>
          {profile && <div className='mb-3'>
            <p className='text-sm font-medium text-white truncate'>{profile.nombre} {profile.apellidos}</p>
            <p className='text-xs text-zinc-500 mt-0.5'>{ROL_LABELS[profile.rol] || profile.rol.toUpperCase()}{profile.turno ? ' - ' + (TURNO_LABELS[profile.turno] || profile.turno) : ''}</p>
          </div>}
          <button onClick={handleLogout} className='w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-500 hover:text-red-400 hover:bg-red-500/5 rounded-md transition-colors'>
            <svg className='w-4 h-4' fill='none' viewBox='0 0 24 24' stroke='currentColor' strokeWidth={2}><path strokeLinecap='round' strokeLinejoin='round' d='M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9' /></svg>
            Cerrar sesion
          </button>
        </div>
      </aside>

      {/* Main content - SCROLLABLE */}
      <main className='flex-1 flex flex-col min-w-0 h-screen'>
        <header className='h-16 bg-zinc-900/50 border-b border-zinc-800 flex items-center justify-end px-6 backdrop-blur-sm flex-shrink-0'>
          <span className='text-sm text-zinc-500'>{new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
        </header>
        <div className='flex-1 overflow-y-auto p-6'>
          {children}
        </div>
      </main>
    </div>
  )
}
