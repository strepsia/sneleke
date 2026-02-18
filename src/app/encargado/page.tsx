'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import DashboardLayout from '@/components/DashboardLayout'

export default function EncargadoPage() {
  const supabase = createClient()
  const [fecha, setFecha] = useState(() => new Date().toISOString().split('T')[0])
  const [turno, setTurno] = useState('')
  const [puestos, setPuestos] = useState<any[]>([])
  const [empleados, setEmpleados] = useState<any[]>([])
  const [asignaciones, setAsignaciones] = useState<any[]>([])
  const [dragOver, setDragOver] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [generando, setGenerando] = useState(false)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)
  const [filterArea, setFilterArea] = useState('todas')
  const [search, setSearch] = useState('')

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: perfil } = await supabase.from('perfiles').select('turno, rol').eq('id', user.id).single()
      setTurno(perfil?.turno || 'manana')
    }
    init()
  }, [])

  const loadData = useCallback(async () => {
    if (!turno) return
    setLoading(true)
    const [p, e, a] = await Promise.all([
      supabase.from('puestos').select('*').eq('turno', turno).eq('activo', true).order('area').order('codigo'),
      supabase.from('empleados').select('id, numero_empleado, tipo_contrato, estado, puesto_default_id, perfil:perfiles!empleados_perfil_id_fkey(nombre, apellidos)').eq('turno', turno).eq('estado', 'activo'),
      supabase.from('asignaciones_diarias').select('id, puesto_id, empleado_id, estado, empleado:empleados!asignaciones_diarias_empleado_id_fkey(id, numero_empleado, tipo_contrato, perfil:perfiles!empleados_perfil_id_fkey(nombre, apellidos))').eq('fecha', fecha).eq('turno', turno).neq('estado', 'cancelado'),
    ])
    setPuestos(p.data || [])
    setEmpleados((e.data || []).map((x: any) => ({ ...x, perfil: Array.isArray(x.perfil) ? x.perfil[0] : x.perfil })))
    setAsignaciones((a.data || []).map((x: any) => {
      const emp = Array.isArray(x.empleado) ? x.empleado[0] : x.empleado
      return { ...x, empleado: { ...emp, perfil: Array.isArray(emp?.perfil) ? emp.perfil[0] : emp?.perfil } }
    }))
    setLoading(false)
  }, [turno, fecha])

  useEffect(() => { loadData() }, [loadData])

  const showToast = (msg: string, ok: boolean) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 5000) }

  const handleGenerarPlantilla = async () => {
    setGenerando(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setGenerando(false); return }
    const { data, error } = await supabase.rpc('generar_asignaciones_diarias', {
      p_fecha: fecha,
      p_turno: turno,
      p_usuario_id: user.id,
    })
    if (error) {
      showToast('Error: ' + error.message, false)
    } else {
      const r = data as any
      let msg = 'Plantilla cargada: ' + r.insertados + ' asignados'
      if (r.saltados_baja_vacaciones > 0) msg += ', ' + r.saltados_baja_vacaciones + ' en baja/vacaciones'
      if (r.puestos_vacios?.length > 0) msg += '. Vacios: ' + r.puestos_vacios.join(', ')
      showToast(msg, true)
      loadData()
    }
    setGenerando(false)
  }

  const handleLimpiarDia = async () => {
    if (!confirm('Esto cancelara todas las asignaciones del dia. Continuar?')) return
    await supabase.from('asignaciones_diarias').update({ estado: 'cancelado' }).eq('fecha', fecha).eq('turno', turno).neq('estado', 'cancelado')
    showToast('Asignaciones del dia canceladas', true)
    loadData()
  }

  const handleAssign = async (puestoId: string, empleadoId: string) => {
    setDragOver(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error } = await supabase.from('asignaciones_diarias').insert({ fecha, turno, puesto_id: puestoId, empleado_id: empleadoId, asignado_por: user.id })
    if (error) { showToast(error.message, false); return }
    showToast('Asignado correctamente', true)
    loadData()
  }

  const handleRemove = async (id: string) => {
    await supabase.from('asignaciones_diarias').update({ estado: 'cancelado' }).eq('id', id)
    showToast('Desasignado', true)
    loadData()
  }

  const areas = [...new Set(puestos.map(p => p.area))]
  const assigned = new Set(asignaciones.map(a => a.empleado_id))
  const filtered = filterArea === 'todas' ? puestos : puestos.filter(p => p.area === filterArea)
  const filtEmp = empleados.filter(e => !search || (e.perfil?.nombre + ' ' + e.perfil?.apellidos + ' ' + e.numero_empleado).toLowerCase().includes(search.toLowerCase()))
  const ocupados = asignaciones.length

  if (loading && !puestos.length) return <DashboardLayout><div className='flex items-center justify-center h-96 text-zinc-400'>Cargando mapa...</div></DashboardLayout>

  return (
    <DashboardLayout>
      {toast && <div className={'fixed top-20 right-6 z-50 px-4 py-3 rounded-lg border shadow-2xl max-w-md ' + (toast.ok ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-red-500/10 border-red-500/30 text-red-400')}><p className='text-sm font-medium'>{toast.msg}</p></div>}
      <div className='flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6'>
        <div>
          <h1 className='text-2xl font-bold text-white'>Mapa de Puestos</h1>
          <p className='text-sm text-zinc-500 mt-1'>Turno: {turno}</p>
        </div>
        <div className='flex items-center gap-3'>
          <input type='date' value={fecha} onChange={e => setFecha(e.target.value)} className='bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500' />
          <select value={filterArea} onChange={e => setFilterArea(e.target.value)} className='bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500'>
            <option value='todas'>Todas las areas</option>
            {areas.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <button onClick={handleGenerarPlantilla} disabled={generando}
            className='bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold px-4 py-2 rounded-md text-sm transition-all disabled:opacity-50'>
            {generando ? 'Generando...' : 'Cargar Plantilla'}
          </button>
          <button onClick={handleLimpiarDia}
            className='bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-4 py-2 rounded-md text-sm transition-all border border-zinc-700'>
            Limpiar dia
          </button>
        </div>
      </div>
      <div className='grid grid-cols-2 md:grid-cols-4 gap-3 mb-6'>
        <div className='bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3'>
          <p className='text-xs text-zinc-500 uppercase'>Cobertura</p>
          <p className='text-2xl font-bold text-white mt-1'>{puestos.length > 0 ? Math.round(ocupados / puestos.length * 100) : 0}%</p>
        </div>
        <div className='bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3'>
          <p className='text-xs text-zinc-500 uppercase'>Ocupados</p>
          <p className='text-2xl font-bold text-green-400 mt-1'>{ocupados}<span className='text-sm text-zinc-500'>/{puestos.length}</span></p>
        </div>
        <div className='bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3'>
          <p className='text-xs text-zinc-500 uppercase'>Vacios</p>
          <p className='text-2xl font-bold text-red-400 mt-1'>{puestos.length - ocupados}</p>
        </div>
        <div className='bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3'>
          <p className='text-xs text-zinc-500 uppercase'>Disponibles</p>
          <p className='text-2xl font-bold text-amber-400 mt-1'>{empleados.length - assigned.size}</p>
        </div>
      </div>
      <div className='space-y-6 mb-6'>
        {areas.filter(a => filterArea === 'todas' || a === filterArea).map(area => {
          const ap = filtered.filter(p => p.area === area)
          const ao = ap.filter(p => asignaciones.some(a => a.puesto_id === p.id)).length
          return (
            <div key={area} className='bg-zinc-900/50 border border-zinc-800 rounded-lg overflow-hidden'>
              <div className='px-4 py-3 border-b border-zinc-800 flex items-center justify-between'>
                <div className='flex items-center gap-3'>
                  <h3 className='text-sm font-semibold text-white uppercase tracking-wider'>{area}</h3>
                  <span className='text-xs text-zinc-500'>{ao}/{ap.length}</span>
                </div>
              </div>
              <div className='p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-3'>
                {ap.map(puesto => {
                  const asig = asignaciones.find(a => a.puesto_id === puesto.id)
                  const isOver = dragOver === puesto.id
                  const ocupado = !!asig
                  return (
                    <div key={puesto.id} data-puesto-id={puesto.id}
                      className={'rounded-lg border p-3 min-w-[130px] transition-all ' + (isOver ? 'border-amber-500 bg-amber-500/10 scale-105' : ocupado ? 'border-green-500/30 bg-green-500/5' : 'border-red-500/30 bg-red-500/5')}
                      onDragOver={e => { e.preventDefault(); setDragOver(puesto.id) }}
                      onDragLeave={() => setDragOver(null)}
                      onDrop={e => { e.preventDefault(); const eid = e.dataTransfer.getData('empleadoId'); if (eid) handleAssign(puesto.id, eid) }}>
                      <p className='text-[10px] font-mono text-zinc-500 mb-1'>{puesto.codigo}</p>
                      {asig?.empleado ? (
                        <div>
                          <p className='text-sm font-medium text-white truncate'>{asig.empleado.perfil?.nombre} {asig.empleado.perfil?.apellidos?.split(' ')[0]}</p>
                          <div className='flex items-center gap-1 mt-1'>
                            <span className='text-[10px] text-zinc-500'>{asig.empleado.numero_empleado}</span>
                            {asig.empleado.tipo_contrato === 'ett' && <span className='text-[9px] bg-purple-500/20 text-purple-400 px-1 rounded'>ETT</span>}
                          </div>
                          <button onClick={() => handleRemove(asig.id)} className='text-[10px] text-zinc-600 hover:text-red-400 mt-1'>desasignar</button>
                        </div>
                      ) : <p className='text-xs text-zinc-600 italic'>Sin asignar</p>}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <div className='sticky bottom-0 bg-zinc-950 border-t border-zinc-800 -mx-6 -mb-6 px-6 py-4'>
        <div className='flex items-center justify-between mb-3'>
          <div className='flex items-center gap-3'>
            <h3 className='text-sm font-semibold text-white'>Empleados disponibles</h3>
            <span className='text-xs bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-full'>{empleados.length - assigned.size} sin asignar</span>
          </div>
          <input type='text' placeholder='Buscar...' value={search} onChange={e => setSearch(e.target.value)}
            className='bg-zinc-900 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-white w-64 focus:outline-none focus:border-amber-500 placeholder:text-zinc-600' />
        </div>
        <div className='flex gap-2 overflow-x-auto pb-2'>
          {filtEmp.map(emp => (
            <div key={emp.id} draggable={!assigned.has(emp.id)} onDragStart={e => e.dataTransfer.setData('empleadoId', emp.id)}
              className={'flex items-center gap-2 px-3 py-2 rounded-md border transition-all whitespace-nowrap ' + (assigned.has(emp.id) ? 'bg-zinc-800/50 border-zinc-800 opacity-40 cursor-not-allowed' : 'bg-zinc-900 border-zinc-700 cursor-grab hover:border-amber-500/50')}>
              <div className={'w-2 h-2 rounded-full flex-shrink-0 ' + (assigned.has(emp.id) ? 'bg-zinc-600' : emp.tipo_contrato === 'ett' ? 'bg-purple-500' : 'bg-green-500')} />
              <div>
                <p className='text-xs font-medium text-white truncate'>{emp.perfil?.nombre} {emp.perfil?.apellidos?.split(' ')[0]}</p>
                <p className='text-[10px] text-zinc-500'>{emp.numero_empleado}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  )
}
