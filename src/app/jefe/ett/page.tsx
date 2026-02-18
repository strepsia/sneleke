'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import DashboardLayout from '@/components/DashboardLayout'

export default function JefeETTPage() {
  const supabase = createClient()
  const [etts, setETTs] = useState<any[]>([])
  const [filterTurno, setFilterTurno] = useState('todos')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)

  const loadETTs = async () => {
    setLoading(true)
    let query = supabase.from('empleados')
      .select('id, numero_empleado, turno, estado, ett_activo, perfil:perfiles!empleados_perfil_id_fkey(nombre, apellidos)')
      .eq('tipo_contrato', 'ett')
      .order('turno')
      .order('numero_empleado')

    if (filterTurno !== 'todos') query = query.eq('turno', filterTurno)
    const { data } = await query
    setETTs((data || []).map((x: any) => ({ ...x, perfil: Array.isArray(x.perfil) ? x.perfil[0] : x.perfil })))
    setLoading(false)
  }

  useEffect(() => { loadETTs() }, [filterTurno])

  const showToast = (msg: string, ok: boolean) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3000) }

  const toggleETT = async (id: string, activar: boolean) => {
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('empleados').update({
      ett_activo: activar,
      ett_activado_por: activar ? user?.id : null,
      ett_fecha_activacion: activar ? new Date().toISOString() : null,
    }).eq('id', id)
    if (error) { showToast('Error: ' + error.message, false); return }
    showToast(activar ? 'ETT activado' : 'ETT desactivado', true)
    loadETTs()
  }

  const activarTodos = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    let query = supabase.from('empleados').update({
      ett_activo: true,
      ett_activado_por: user?.id,
      ett_fecha_activacion: new Date().toISOString(),
    }).eq('tipo_contrato', 'ett').eq('estado', 'activo')
    if (filterTurno !== 'todos') query = query.eq('turno', filterTurno)
    const { error } = await query
    if (error) { showToast('Error: ' + error.message, false); return }
    showToast('Todos los ETT activados', true)
    loadETTs()
  }

  const desactivarTodos = async () => {
    let query = supabase.from('empleados').update({
      ett_activo: false, ett_activado_por: null, ett_fecha_activacion: null,
    }).eq('tipo_contrato', 'ett')
    if (filterTurno !== 'todos') query = query.eq('turno', filterTurno)
    const { error } = await query
    if (error) { showToast('Error: ' + error.message, false); return }
    showToast('Todos los ETT desactivados', true)
    loadETTs()
  }

  const activos = etts.filter(e => e.ett_activo).length
  const TURNO_COLORS: Record<string, string> = { manana: 'text-amber-400', tarde: 'text-orange-400', noche: 'text-indigo-400' }

  return (
    <DashboardLayout>
      {toast && <div className={'fixed top-20 right-6 z-50 px-4 py-3 rounded-lg border shadow-2xl max-w-sm ' + (toast.ok ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-red-500/10 border-red-500/30 text-red-400')}><p className='text-sm'>{toast.msg}</p></div>}

      <h1 className='text-2xl font-bold text-white mb-1'>Activacion ETT</h1>
      <p className='text-sm text-zinc-500 mb-6'>Activa los ETT para la semana siguiente. Todos los turnos.</p>

      <div className='bg-zinc-900 border border-zinc-800 rounded-lg p-4 mb-4'>
        <div className='flex items-center justify-between'>
          <div>
            <p className='text-sm text-zinc-400'>Activos: <span className='text-green-400 font-bold'>{activos}</span> / Total: <span className='text-white font-bold'>{etts.length}</span></p>
          </div>
          <div className='flex gap-2'>
            <select value={filterTurno} onChange={e => setFilterTurno(e.target.value)}
              className='bg-zinc-800 border border-zinc-700 rounded-md px-3 py-2 text-sm text-white'>
              <option value='todos'>Todos los turnos</option>
              <option value='manana'>Manana</option>
              <option value='tarde'>Tarde</option>
              <option value='noche'>Noche</option>
            </select>
            <button onClick={activarTodos} className='bg-green-500/10 text-green-400 hover:bg-green-500/20 border border-green-500/30 px-4 py-2 rounded-md text-sm font-medium transition-colors'>Activar todos</button>
            <button onClick={desactivarTodos} className='bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30 px-4 py-2 rounded-md text-sm font-medium transition-colors'>Desactivar todos</button>
          </div>
        </div>
      </div>

      <div className='bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='border-b border-zinc-800'>
              <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Empleado</th>
              <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Numero</th>
              <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Turno</th>
              <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Estado</th>
              <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Activado</th>
              <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Accion</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-zinc-800'>
            {loading ? (
              <tr><td colSpan={6} className='px-4 py-8 text-center text-zinc-600'>Cargando...</td></tr>
            ) : etts.map(ett => (
              <tr key={ett.id} className='hover:bg-zinc-800/50 transition-colors'>
                <td className='px-4 py-3 text-white font-medium'>{ett.perfil?.nombre} {ett.perfil?.apellidos}</td>
                <td className='px-4 py-3 text-zinc-400 font-mono text-xs'>{ett.numero_empleado}</td>
                <td className={'px-4 py-3 capitalize font-medium ' + (TURNO_COLORS[ett.turno] || 'text-zinc-400')}>{ett.turno}</td>
                <td className='px-4 py-3'>
                  <span className={'text-xs px-2 py-1 rounded border ' + (ett.estado === 'activo' ? 'bg-green-500/10 text-green-400 border-green-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30')}>{ett.estado}</span>
                </td>
                <td className='px-4 py-3'>
                  {ett.ett_activo
                    ? <span className='text-xs bg-green-500/10 text-green-400 border border-green-500/30 px-2 py-1 rounded'>SI</span>
                    : <span className='text-xs bg-zinc-700 text-zinc-400 px-2 py-1 rounded'>NO</span>}
                </td>
                <td className='px-4 py-3'>
                  <button onClick={() => toggleETT(ett.id, !ett.ett_activo)}
                    className={'text-xs px-3 py-1 rounded transition-colors ' + (ett.ett_activo ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-green-500/10 text-green-400 hover:bg-green-500/20')}>
                    {ett.ett_activo ? 'Desactivar' : 'Activar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  )
}
