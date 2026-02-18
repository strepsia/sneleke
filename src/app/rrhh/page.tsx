'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import DashboardLayout from '@/components/DashboardLayout'

type Stats = {
  total: number
  activos: number
  baja: number
  vacaciones: number
  fijos: number
  ett_activos: number
  ett_inactivos: number
  alertas_pendientes: number
  por_turno: { turno: string; total: number; activos: number; baja: number; vacaciones: number }[]
}

export default function RRHHPage() {
  const supabase = createClient()
  const [stats, setStats] = useState<Stats | null>(null)
  const [alertas, setAlertas] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'dashboard' | 'empleados' | 'ett' | 'alertas'>('dashboard')

  useEffect(() => {
    loadStats()
    loadAlertas()

    const channel = supabase.channel('alertas-rrhh')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alertas_log' }, (payload) => {
        setAlertas(prev => [payload.new as any, ...prev])
        loadStats()
      }).subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  const loadStats = async () => {
    const [total, activos, baja, vac, fijos, ettAct, ettInact, alertPend] = await Promise.all([
      supabase.from('empleados').select('id', { count: 'exact', head: true }),
      supabase.from('empleados').select('id', { count: 'exact', head: true }).eq('estado', 'activo'),
      supabase.from('empleados').select('id', { count: 'exact', head: true }).eq('estado', 'baja'),
      supabase.from('empleados').select('id', { count: 'exact', head: true }).eq('estado', 'vacaciones'),
      supabase.from('empleados').select('id', { count: 'exact', head: true }).eq('tipo_contrato', 'fijo'),
      supabase.from('empleados').select('id', { count: 'exact', head: true }).eq('tipo_contrato', 'ett').eq('ett_activo', true),
      supabase.from('empleados').select('id', { count: 'exact', head: true }).eq('tipo_contrato', 'ett').eq('ett_activo', false),
      supabase.from('alertas_log').select('id', { count: 'exact', head: true }).eq('leida', false),
    ])

    setStats({
      total: total.count || 0,
      activos: activos.count || 0,
      baja: baja.count || 0,
      vacaciones: vac.count || 0,
      fijos: fijos.count || 0,
      ett_activos: ettAct.count || 0,
      ett_inactivos: ettInact.count || 0,
      alertas_pendientes: alertPend.count || 0,
      por_turno: [],
    })
    setLoading(false)
  }

  const loadAlertas = async () => {
    const { data } = await supabase.from('alertas_log').select('*').order('created_at', { ascending: false }).limit(50)
    if (data) setAlertas(data)
  }

  if (loading) return <DashboardLayout><div className='flex items-center justify-center h-96 text-zinc-400'>Cargando dashboard...</div></DashboardLayout>

  return (
    <DashboardLayout>
      <div className='flex items-center justify-between mb-6'>
        <div>
          <h1 className='text-2xl font-bold text-white'>Panel RRHH</h1>
          <p className='text-sm text-zinc-500 mt-1'>Gestion centralizada de recursos humanos</p>
        </div>
      </div>

      {/* Tabs */}
      <div className='flex gap-1 mb-6 bg-zinc-900 p-1 rounded-lg w-fit'>
        {[
          { id: 'dashboard', label: 'Dashboard' },
          { id: 'empleados', label: 'Bajas / Vacaciones' },
          { id: 'ett', label: 'Activacion ETT' },
          { id: 'alertas', label: 'Alertas' },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id as any)}
            className={'px-4 py-2 rounded-md text-sm font-medium transition-all ' + (tab === t.id ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-white')}>
            {t.label}
            {t.id === 'alertas' && stats && stats.alertas_pendientes > 0 && (
              <span className='ml-2 bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full'>{stats.alertas_pendientes}</span>
            )}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && <DashboardTab stats={stats!} />}
      {tab === 'empleados' && <EmpleadosTab supabase={supabase} onUpdate={loadStats} />}
      {tab === 'ett' && <ETTTab supabase={supabase} onUpdate={loadStats} />}
      {tab === 'alertas' && <AlertasTab alertas={alertas} supabase={supabase} onUpdate={loadAlertas} />}
    </DashboardLayout>
  )
}

// ============================================================================
// DASHBOARD TAB
// ============================================================================
function DashboardTab({ stats }: { stats: Stats }) {
  return (
    <div>
      <div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 mb-8'>
        <StatCard label='Total empleados' value={stats.total} color='text-white' />
        <StatCard label='Activos' value={stats.activos} color='text-green-400' />
        <StatCard label='En baja' value={stats.baja} color='text-red-400' />
        <StatCard label='Vacaciones' value={stats.vacaciones} color='text-blue-400' />
        <StatCard label='Alertas pendientes' value={stats.alertas_pendientes} color='text-amber-400' />
      </div>
      <div className='grid grid-cols-1 md:grid-cols-3 gap-4 mb-8'>
        <div className='bg-zinc-900 border border-zinc-800 rounded-lg p-5'>
          <h3 className='text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4'>Plantilla</h3>
          <div className='space-y-3'>
            <ProgressRow label='Fijos' value={stats.fijos} total={stats.total} color='bg-green-500' />
            <ProgressRow label='ETT activos' value={stats.ett_activos} total={stats.total} color='bg-purple-500' />
            <ProgressRow label='ETT inactivos' value={stats.ett_inactivos} total={stats.total} color='bg-zinc-600' />
          </div>
        </div>
        <div className='bg-zinc-900 border border-zinc-800 rounded-lg p-5'>
          <h3 className='text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4'>Estado</h3>
          <div className='space-y-3'>
            <ProgressRow label='Activos' value={stats.activos} total={stats.total} color='bg-green-500' />
            <ProgressRow label='Baja' value={stats.baja} total={stats.total} color='bg-red-500' />
            <ProgressRow label='Vacaciones' value={stats.vacaciones} total={stats.total} color='bg-blue-500' />
          </div>
        </div>
        <div className='bg-zinc-900 border border-zinc-800 rounded-lg p-5'>
          <h3 className='text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4'>Acciones rapidas</h3>
          <div className='space-y-2'>
            <p className='text-xs text-zinc-500'>Usa las pestanas superiores para:</p>
            <ul className='text-sm text-zinc-400 space-y-1.5 mt-2'>
              <li className='flex items-center gap-2'><span className='w-1.5 h-1.5 rounded-full bg-red-400'></span>Gestionar bajas y vacaciones</li>
              <li className='flex items-center gap-2'><span className='w-1.5 h-1.5 rounded-full bg-purple-400'></span>Activar ETTs para la semana</li>
              <li className='flex items-center gap-2'><span className='w-1.5 h-1.5 rounded-full bg-amber-400'></span>Revisar alertas del sistema</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// EMPLEADOS (BAJAS/VACACIONES) TAB
// ============================================================================
function EmpleadosTab({ supabase, onUpdate }: { supabase: any; onUpdate: () => void }) {
  const [empleados, setEmpleados] = useState<any[]>([])
  const [filter, setFilter] = useState<'todos' | 'activo' | 'baja' | 'vacaciones'>('todos')
  const [filterTurno, setFilterTurno] = useState('todos')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)

  const loadEmpleados = async () => {
    setLoading(true)
    let query = supabase.from('empleados')
      .select('id, numero_empleado, turno, tipo_contrato, estado, perfil:perfiles!empleados_perfil_id_fkey(nombre, apellidos)')
      .order('numero_empleado')

    if (filter !== 'todos') query = query.eq('estado', filter)
    if (filterTurno !== 'todos') query = query.eq('turno', filterTurno)

    const { data } = await query
    setEmpleados((data || []).map((x: any) => ({ ...x, perfil: Array.isArray(x.perfil) ? x.perfil[0] : x.perfil })))
    setLoading(false)
  }

  useEffect(() => { loadEmpleados() }, [filter, filterTurno])

  const showToast = (msg: string, ok: boolean) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3000) }

  const cambiarEstado = async (id: string, nuevoEstado: string) => {
    const { error } = await supabase.from('empleados').update({ estado: nuevoEstado }).eq('id', id)
    if (error) { showToast('Error: ' + error.message, false); return }
    showToast('Estado actualizado', true)
    loadEmpleados()
    onUpdate()
  }

  const filteredEmps = empleados.filter(e => {
    if (!search) return true
    return (e.perfil?.nombre + ' ' + e.perfil?.apellidos + ' ' + e.numero_empleado).toLowerCase().includes(search.toLowerCase())
  })

  const ESTADO_BADGE: Record<string, string> = {
    activo: 'bg-green-500/10 text-green-400 border-green-500/30',
    baja: 'bg-red-500/10 text-red-400 border-red-500/30',
    vacaciones: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    suspendido: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/30',
  }

  return (
    <div>
      {toast && <div className={'fixed top-20 right-6 z-50 px-4 py-3 rounded-lg border shadow-2xl max-w-sm ' + (toast.ok ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-red-500/10 border-red-500/30 text-red-400')}><p className='text-sm'>{toast.msg}</p></div>}

      <div className='flex flex-wrap items-center gap-3 mb-4'>
        <input type='text' placeholder='Buscar empleado...' value={search} onChange={e => setSearch(e.target.value)}
          className='bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-sm text-white w-72 focus:outline-none focus:border-amber-500 placeholder:text-zinc-600' />
        <select value={filter} onChange={e => setFilter(e.target.value as any)}
          className='bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-sm text-white'>
          <option value='todos'>Todos los estados</option>
          <option value='activo'>Activos</option>
          <option value='baja'>En baja</option>
          <option value='vacaciones'>Vacaciones</option>
        </select>
        <select value={filterTurno} onChange={e => setFilterTurno(e.target.value)}
          className='bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-sm text-white'>
          <option value='todos'>Todos los turnos</option>
          <option value='manana'>Manana</option>
          <option value='tarde'>Tarde</option>
          <option value='noche'>Noche</option>
        </select>
        <span className='text-xs text-zinc-500'>{filteredEmps.length} resultados</span>
      </div>

      <div className='bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden'>
        <div className='overflow-x-auto'>
          <table className='w-full text-sm'>
            <thead>
              <tr className='border-b border-zinc-800'>
                <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Empleado</th>
                <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Numero</th>
                <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Turno</th>
                <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Contrato</th>
                <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Estado</th>
                <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Acciones</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-zinc-800'>
              {loading ? (
                <tr><td colSpan={6} className='px-4 py-8 text-center text-zinc-600'>Cargando...</td></tr>
              ) : filteredEmps.length === 0 ? (
                <tr><td colSpan={6} className='px-4 py-8 text-center text-zinc-600'>No se encontraron empleados</td></tr>
              ) : filteredEmps.map(emp => (
                <tr key={emp.id} className='hover:bg-zinc-800/50 transition-colors'>
                  <td className='px-4 py-3 text-white font-medium'>{emp.perfil?.nombre} {emp.perfil?.apellidos}</td>
                  <td className='px-4 py-3 text-zinc-400 font-mono text-xs'>{emp.numero_empleado}</td>
                  <td className='px-4 py-3 text-zinc-400 capitalize'>{emp.turno}</td>
                  <td className='px-4 py-3'>
                    <span className={'text-xs px-1.5 py-0.5 rounded ' + (emp.tipo_contrato === 'ett' ? 'bg-purple-500/20 text-purple-400' : 'bg-zinc-700 text-zinc-300')}>
                      {emp.tipo_contrato.toUpperCase()}
                    </span>
                  </td>
                  <td className='px-4 py-3'>
                    <span className={'text-xs px-2 py-1 rounded border ' + (ESTADO_BADGE[emp.estado] || ESTADO_BADGE.suspendido)}>
                      {emp.estado}
                    </span>
                  </td>
                  <td className='px-4 py-3'>
                    <div className='flex gap-1'>
                      {emp.estado !== 'activo' && (
                        <button onClick={() => cambiarEstado(emp.id, 'activo')}
                          className='text-xs bg-green-500/10 text-green-400 hover:bg-green-500/20 px-2 py-1 rounded transition-colors'>
                          Activar
                        </button>
                      )}
                      {emp.estado !== 'baja' && (
                        <button onClick={() => cambiarEstado(emp.id, 'baja')}
                          className='text-xs bg-red-500/10 text-red-400 hover:bg-red-500/20 px-2 py-1 rounded transition-colors'>
                          Baja
                        </button>
                      )}
                      {emp.estado !== 'vacaciones' && (
                        <button onClick={() => cambiarEstado(emp.id, 'vacaciones')}
                          className='text-xs bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 px-2 py-1 rounded transition-colors'>
                          Vacaciones
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// ETT ACTIVATION TAB
// ============================================================================
function ETTTab({ supabase, onUpdate }: { supabase: any; onUpdate: () => void }) {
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
    showToast(activar ? 'ETT activado para la semana' : 'ETT desactivado', true)
    loadETTs()
    onUpdate()
  }

  const activarTodos = async (turno?: string) => {
    const { data: { user } } = await supabase.auth.getUser()
    let query = supabase.from('empleados').update({
      ett_activo: true,
      ett_activado_por: user?.id,
      ett_fecha_activacion: new Date().toISOString(),
    }).eq('tipo_contrato', 'ett').eq('estado', 'activo')

    if (turno && turno !== 'todos') query = query.eq('turno', turno)

    const { error } = await query
    if (error) { showToast('Error: ' + error.message, false); return }
    showToast('Todos los ETT activados', true)
    loadETTs()
    onUpdate()
  }

  const desactivarTodos = async (turno?: string) => {
    let query = supabase.from('empleados').update({
      ett_activo: false,
      ett_activado_por: null,
      ett_fecha_activacion: null,
    }).eq('tipo_contrato', 'ett')

    if (turno && turno !== 'todos') query = query.eq('turno', turno)

    const { error } = await query
    if (error) { showToast('Error: ' + error.message, false); return }
    showToast('Todos los ETT desactivados', true)
    loadETTs()
    onUpdate()
  }

  const activos = etts.filter(e => e.ett_activo).length
  const inactivos = etts.filter(e => !e.ett_activo).length

  return (
    <div>
      {toast && <div className={'fixed top-20 right-6 z-50 px-4 py-3 rounded-lg border shadow-2xl max-w-sm ' + (toast.ok ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-red-500/10 border-red-500/30 text-red-400')}><p className='text-sm'>{toast.msg}</p></div>}

      <div className='bg-zinc-900 border border-zinc-800 rounded-lg p-4 mb-4'>
        <div className='flex items-center justify-between'>
          <div>
            <p className='text-sm text-zinc-400'>Los viernes, activa a los ETT para la semana siguiente.</p>
            <p className='text-xs text-zinc-600 mt-1'>Activos: <span className='text-green-400 font-medium'>{activos}</span> / Inactivos: <span className='text-red-400 font-medium'>{inactivos}</span> / Total: {etts.length}</p>
          </div>
          <div className='flex gap-2'>
            <button onClick={() => activarTodos(filterTurno)} className='bg-green-500/10 text-green-400 hover:bg-green-500/20 border border-green-500/30 px-4 py-2 rounded-md text-sm font-medium transition-colors'>
              Activar todos
            </button>
            <button onClick={() => desactivarTodos(filterTurno)} className='bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30 px-4 py-2 rounded-md text-sm font-medium transition-colors'>
              Desactivar todos
            </button>
          </div>
        </div>
      </div>

      <div className='flex gap-3 mb-4'>
        <select value={filterTurno} onChange={e => setFilterTurno(e.target.value)}
          className='bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-sm text-white'>
          <option value='todos'>Todos los turnos</option>
          <option value='manana'>Manana</option>
          <option value='tarde'>Tarde</option>
          <option value='noche'>Noche</option>
        </select>
      </div>

      <div className='bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden'>
        <table className='w-full text-sm'>
          <thead>
            <tr className='border-b border-zinc-800'>
              <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Empleado ETT</th>
              <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Numero</th>
              <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Turno</th>
              <th className='text-left px-4 py-3 text-xs text-zinc-500 uppercase tracking-wider font-medium'>Estado laboral</th>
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
                <td className='px-4 py-3 text-zinc-400 capitalize'>{ett.turno}</td>
                <td className='px-4 py-3'>
                  <span className={'text-xs px-2 py-1 rounded border ' + (ett.estado === 'activo' ? 'bg-green-500/10 text-green-400 border-green-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30')}>
                    {ett.estado}
                  </span>
                </td>
                <td className='px-4 py-3'>
                  {ett.ett_activo ? (
                    <span className='text-xs bg-green-500/10 text-green-400 border border-green-500/30 px-2 py-1 rounded'>SI</span>
                  ) : (
                    <span className='text-xs bg-zinc-700 text-zinc-400 px-2 py-1 rounded'>NO</span>
                  )}
                </td>
                <td className='px-4 py-3'>
                  <button onClick={() => toggleETT(ett.id, !ett.ett_activo)}
                    className={'text-xs px-3 py-1 rounded transition-colors ' + (ett.ett_activo
                      ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                      : 'bg-green-500/10 text-green-400 hover:bg-green-500/20')}>
                    {ett.ett_activo ? 'Desactivar' : 'Activar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ============================================================================
// ALERTAS TAB
// ============================================================================
function AlertasTab({ alertas, supabase, onUpdate }: { alertas: any[]; supabase: any; onUpdate: () => void }) {
  const TIPO_ICONS: Record<string, string> = {
    capacitacion_insuficiente: '🚨',
    puesto_duplicado: '⚠️',
    asignacion_baja_vacaciones: '🚫',
    fichaje_desviacion: '🕐',
    general: '📢',
  }

  const SEVERIDAD_STYLE: Record<string, string> = {
    critical: 'bg-red-500/10 text-red-400 border-red-500/30',
    warning: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
    info: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  }

  const markRead = async (id: string) => {
    await supabase.from('alertas_log').update({ leida: true }).eq('id', id)
    onUpdate()
  }

  const markAllRead = async () => {
    await supabase.from('alertas_log').update({ leida: true }).eq('leida', false)
    onUpdate()
  }

  return (
    <div>
      <div className='flex items-center justify-between mb-4'>
        <span className='text-xs text-zinc-500'>{alertas.filter(a => !a.leida).length} sin leer de {alertas.length}</span>
        <button onClick={markAllRead} className='text-xs text-amber-500 hover:text-amber-400 transition-colors'>Marcar todas como leidas</button>
      </div>

      <div className='bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden'>
        <div className='divide-y divide-zinc-800 max-h-[600px] overflow-y-auto'>
          {alertas.length === 0 ? (
            <div className='px-4 py-12 text-center text-zinc-600'>No hay alertas</div>
          ) : alertas.map(a => (
            <div key={a.id} className={'px-4 py-3 flex items-start gap-3 transition-colors ' + (a.leida ? 'opacity-40' : 'hover:bg-zinc-800/50')}>
              <span className='text-lg mt-0.5'>{TIPO_ICONS[a.tipo] || '📢'}</span>
              <div className='flex-1 min-w-0'>
                <div className='flex items-center gap-2 flex-wrap'>
                  <p className='text-sm font-medium text-white'>{a.titulo}</p>
                  <span className={'text-[10px] px-1.5 py-0.5 rounded border ' + (SEVERIDAD_STYLE[a.severidad] || SEVERIDAD_STYLE.info)}>{a.severidad}</span>
                  {a.turno && <span className='text-[10px] text-zinc-600'>{a.turno}</span>}
                </div>
                <p className='text-xs text-zinc-500 mt-0.5'>{a.mensaje}</p>
                <p className='text-[10px] text-zinc-600 mt-1'>{new Date(a.created_at).toLocaleString('es-ES')}</p>
              </div>
              {!a.leida && (
                <button onClick={() => markRead(a.id)} className='text-xs text-zinc-500 hover:text-amber-400 px-2 py-1 rounded hover:bg-amber-500/5 transition-colors flex-shrink-0'>
                  Leida
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// SHARED COMPONENTS
// ============================================================================
function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className='bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3'>
      <p className='text-xs text-zinc-500 uppercase tracking-wider'>{label}</p>
      <p className={'text-2xl font-bold mt-1 ' + color}>{value}</p>
    </div>
  )
}

function ProgressRow({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0
  return (
    <div>
      <div className='flex justify-between text-sm mb-1'>
        <span className='text-zinc-400'>{label}</span>
        <span className='text-white font-medium'>{value} <span className='text-zinc-600'>({pct}%)</span></span>
      </div>
      <div className='w-full bg-zinc-800 rounded-full h-1.5'>
        <div className={color + ' h-1.5 rounded-full transition-all'} style={{ width: pct + '%' }} />
      </div>
    </div>
  )
}
