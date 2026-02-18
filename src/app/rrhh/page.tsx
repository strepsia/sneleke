'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import DashboardLayout from '@/components/DashboardLayout'

export default function RRHHPage() {
  const supabase = createClient()
  const [alertas, setAlertas] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('alertas_log').select('*').order('created_at', { ascending: false }).limit(20)
      if (data) setAlertas(data)
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    const channel = supabase.channel('alertas-rrhh')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alertas_log' }, (payload) => {
        setAlertas(prev => [payload.new as any, ...prev])
      }).subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  return (
    <DashboardLayout>
      <h1 className='text-2xl font-bold text-white mb-1'>Dashboard RRHH</h1>
      <p className='text-sm text-zinc-500 mb-8'>Vista general del estado operativo</p>
      <div className='bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden'>
        <div className='px-4 py-3 border-b border-zinc-800 flex items-center justify-between'>
          <h3 className='text-sm font-semibold text-white uppercase tracking-wider'>Alertas recientes</h3>
          <span className='text-xs bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-full'>{alertas.filter(a => !a.leida).length} sin leer</span>
        </div>
        <div className='divide-y divide-zinc-800 max-h-[500px] overflow-y-auto'>
          {loading ? <p className='px-4 py-8 text-center text-zinc-600 text-sm'>Cargando...</p> :
            alertas.length === 0 ? <p className='px-4 py-8 text-center text-zinc-600 text-sm'>No hay alertas</p> :
            alertas.map(a => (
              <div key={a.id} className={'px-4 py-3 ' + (a.leida ? 'opacity-50' : '')}>
                <p className='text-sm font-medium text-white'>{a.titulo}</p>
                <p className='text-xs text-zinc-500 mt-0.5'>{a.mensaje}</p>
                <p className='text-[10px] text-zinc-600 mt-1'>{new Date(a.created_at).toLocaleString('es-ES')}</p>
              </div>
            ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
