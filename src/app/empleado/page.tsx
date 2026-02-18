'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import DashboardLayout from '@/components/DashboardLayout'

export default function EmpleadoPage() {
  const supabase = createClient()
  const [perfil, setPerfil] = useState<any>(null)
  const [empleado, setEmpleado] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const [p, e] = await Promise.all([
        supabase.from('perfiles').select('*').eq('id', user.id).single(),
        supabase.from('empleados').select('*').eq('perfil_id', user.id).single(),
      ])
      setPerfil(p.data); setEmpleado(e.data); setLoading(false)
    }
    load()
  }, [])

  if (loading) return <DashboardLayout><div className='flex items-center justify-center h-96 text-zinc-400'>Cargando...</div></DashboardLayout>

  const TURNO: Record<string, string> = { manana: 'Manana (06-14)', tarde: 'Tarde (14-22)', noche: 'Noche (22-06)' }

  return (
    <DashboardLayout>
      <div className='max-w-2xl'>
        <h1 className='text-2xl font-bold text-white mb-1'>Hola, {perfil?.nombre}</h1>
        <p className='text-sm text-zinc-500 mb-8'>Portal de empleado</p>
        <div className='bg-zinc-900 border border-zinc-800 rounded-lg p-6'>
          <h2 className='text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4'>Mi informacion</h2>
          <div className='space-y-3 text-sm'>
            {[
              ['Nombre', perfil?.nombre + ' ' + perfil?.apellidos],
              ['N Empleado', empleado?.numero_empleado],
              ['Turno', TURNO[empleado?.turno] || empleado?.turno],
              ['Contrato', empleado?.tipo_contrato === 'fijo' ? 'Fijo' : 'ETT'],
              ['Estado', empleado?.estado],
            ].map(([l, v]) => (
              <div key={l} className='flex justify-between py-1 border-b border-zinc-800/50'>
                <span className='text-zinc-500'>{l}</span>
                <span className={'font-medium ' + (l === 'Estado' && v === 'activo' ? 'text-green-400' : 'text-white')}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
