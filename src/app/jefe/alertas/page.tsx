'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import DashboardLayout from '@/components/DashboardLayout'

export default function JefeAlertasPage() {
  const supabase = createClient()
  const [alertas, setAlertas] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const loadAlertas = async () => {
    const { data } = await supabase.from('alertas_log').select('*').order('created_at', { ascending: false }).limit(50)
    if (data) setAlertas(data)
    setLoading(false)
  }

  useEffect(() => {
    loadAlertas()
    const channel = supabase.channel('alertas-jefe')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alertas_log' }, (payload) => {
        setAlertas(prev => [payload.new as any, ...prev])
      }).subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  const TIPO_ICONS: Record<string, string> = {
    capacitacion_insuficiente: '🚨', puesto_duplicado: '⚠️',
    asignacion_baja_vacaciones: '🚫', fichaje_desviacion: '🕐', general: '📢',
  }

  const SEV_STYLE: Record<string, string> = {
    critical: 'bg-red-500/10 text-red-400 border-red-500/30',
    warning: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
    info: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  }

  return (
    <DashboardLayout>
      <h1 className='text-2xl font-bold text-white mb-1'>Alertas</h1>
      <p className='text-sm text-zinc-500 mb-6'>Alertas de todos los turnos en tiempo real</p>

      <div className='bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden'>
        <div className='divide-y divide-zinc-800 max-h-[600px] overflow-y-auto'>
          {loading ? <div className='px-4 py-12 text-center text-zinc-600'>Cargando...</div> :
            alertas.length === 0 ? <div className='px-4 py-12 text-center text-zinc-600'>No hay alertas</div> :
            alertas.map(a => (
              <div key={a.id} className={'px-4 py-3 flex items-start gap-3 ' + (a.leida ? 'opacity-40' : '')}>
                <span className='text-lg mt-0.5'>{TIPO_ICONS[a.tipo] || '📢'}</span>
                <div className='flex-1 min-w-0'>
                  <div className='flex items-center gap-2 flex-wrap'>
                    <p className='text-sm font-medium text-white'>{a.titulo}</p>
                    <span className={'text-[10px] px-1.5 py-0.5 rounded border ' + (SEV_STYLE[a.severidad] || SEV_STYLE.info)}>{a.severidad}</span>
                    {a.turno && <span className='text-[10px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded capitalize'>{a.turno}</span>}
                  </div>
                  <p className='text-xs text-zinc-500 mt-0.5'>{a.mensaje}</p>
                  <p className='text-[10px] text-zinc-600 mt-1'>{new Date(a.created_at).toLocaleString('es-ES')}</p>
                </div>
              </div>
            ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
