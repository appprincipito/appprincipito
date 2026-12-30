import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { BarChart3, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Droplets, Pencil, Plus, Save, Sparkles, Target, Trash2, Waves, X } from 'lucide-react'
import { Repository } from '../../services/storage/repository'
import { createStableId, emptyHydrationData, formatDate, goalForDate, isValidDateKey, localDateKey, sortedRecords, todayKey, totalForDate } from './model'
import type { HydrationData, HydrationGoalChange, HydrationRecord } from './model'
import './hydration.css'

const repository = new Repository<HydrationData>('hydration:v1')
const quickAmounts = [150, 200, 250, 330, 500, 750]
const periods = [7, 30, 90, 365] as const
const numberText = (value: number, digits = 0) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: digits }).format(value)
const validTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
const currentTime = () => { const date = new Date(); return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}` }

export function HydrationModule() {
  const [data, setData] = useState<HydrationData>(emptyHydrationData())
  const [ready, setReady] = useState(false)
  const [view, setView] = useState<'day' | 'history'>('day')
  const [date, setDate] = useState(todayKey())
  const [period, setPeriod] = useState<number>(7)
  const [amount, setAmount] = useState('')
  const [quickNote, setQuickNote] = useState('')
  const [editing, setEditing] = useState<HydrationRecord | null>(null)
  const [goalEditor, setGoalEditor] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)

  useEffect(() => {
    let alive = true
    repository.getAll().then((stored) => {
      if (!alive) return
      setData(stored ? { records: stored.records ?? [], goalHistory: stored.goalHistory ?? [] } : emptyHydrationData())
      setReady(true)
    }).catch(() => { if (alive) { setReady(true); setNotice('No se pudieron leer los datos guardados en este dispositivo.') } })
    return () => { alive = false }
  }, [])

  const persist = async (next: HydrationData, message: string) => {
    if (busyRef.current) return false
    busyRef.current = true
    setBusy(true)
    try {
      await repository.save(next)
      setData(next)
      setNotice(message)
      window.setTimeout(() => setNotice(''), 3500)
      return true
    } catch {
      setNotice('No se pudo guardar. Comprueba el almacenamiento del dispositivo.')
      return false
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const dayRecords = useMemo(() => sortedRecords(data.records, date), [data.records, date])
  const total = totalForDate(data.records, date)
  const goal = goalForDate(data.goalHistory, date)
  const percent = goal ? Math.round((total / goal) * 100) : null
  const remaining = goal == null ? null : Math.max(0, goal - total)

  const addRecord = async (amountMl: number, notes = '') => {
    if (!Number.isFinite(amountMl) || amountMl <= 0 || amountMl > 10000 || !isValidDateKey(date) || date > todayKey()) return
    const now = new Date().toISOString()
    const record: HydrationRecord = { id: createStableId(), amountMl: Math.round(amountMl), date, time: date === todayKey() ? currentTime() : '12:00', notes: notes.trim(), createdAt: now, updatedAt: now }
    if (await persist({ ...data, records: [...data.records, record] }, `${numberText(record.amountMl)} ml guardados en el día.`)) {
      setAmount('')
      setQuickNote('')
    }
  }

  const saveCustomAmount = (event: FormEvent) => {
    event.preventDefault()
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0 || value > 10000) { setNotice('La cantidad debe estar entre 1 y 10 000 ml.'); return }
    void addRecord(value, quickNote)
  }

  const saveRecord = async (record: HydrationRecord) => {
    if (!Number.isFinite(record.amountMl) || record.amountMl <= 0 || record.amountMl > 10000) return
    if (!isValidDateKey(record.date) || record.date > todayKey()) return
    if (!validTime(record.time)) return
    const next = data.records.map((item) => item.id === record.id ? { ...record, amountMl: Math.round(record.amountMl), notes: record.notes.trim(), updatedAt: new Date().toISOString() } : item)
    if (await persist({ ...data, records: next }, 'Registro de agua actualizado.')) setEditing(null)
  }

  const deleteRecord = async (record: HydrationRecord) => {
    if (!window.confirm(`¿Eliminar los ${numberText(record.amountMl)} ml del ${formatDate(record.date, { day: 'numeric', month: 'long', year: 'numeric' })} a las ${record.time}?`)) return
    await persist({ ...data, records: data.records.filter((item) => item.id !== record.id) }, 'Registro eliminado.')
  }

  const saveGoal = async (goalMl: number) => {
    if (!Number.isFinite(goalMl) || goalMl <= 0 || goalMl > 15000) return
    const change: HydrationGoalChange = { id: createStableId(), goalMl: Math.round(goalMl), effectiveDate: todayKey(), changedAt: new Date().toISOString() }
    if (await persist({ ...data, goalHistory: [...data.goalHistory, change] }, 'Objetivo actualizado desde hoy.')) setGoalEditor(false)
  }

  const changeDate = (delta: number) => {
    const next = new Date(`${date}T00:00:00`)
    next.setDate(next.getDate() + delta)
    const nextKey = localDateKey(next)
    if (nextKey <= todayKey()) setDate(nextKey)
  }

  if (!ready) return <div className="hydration-loading">Preparando tu rincón de hidratación…</div>

  return <div className="page-content hydration-page">
    <div className="eyebrow"><Droplets size={14} /> UN SORBO A LA VEZ</div>
    <div className="hydration-title-row"><div><h1>Hidratación</h1><p className="lead">Pequeños sorbos, a tu propio ritmo.</p></div><div className="hydration-star"><Sparkles size={19} /> ✦</div></div>
    <nav className="hydration-tabs" aria-label="Secciones de Hidratación">
      <button className={view === 'day' ? 'selected' : ''} onClick={() => setView('day')}>Mi día</button>
      <button className={view === 'history' ? 'selected' : ''} onClick={() => setView('history')}>Evolución</button>
    </nav>
    {notice && <div className="hydration-notice" role="status">{notice}</div>}
    {view === 'day' ? <>
      <div className="hydration-datebar"><button onClick={() => changeDate(-1)} aria-label="Día anterior"><ChevronLeft size={18}/></button><label><CalendarDays size={16}/><input aria-label="Fecha de hidratación" type="date" value={date} max={todayKey()} onChange={(event) => isValidDateKey(event.target.value) && setDate(event.target.value)}/></label><button onClick={() => changeDate(1)} disabled={date >= todayKey()} aria-label="Día siguiente"><ChevronRight size={18}/></button><button className="hydration-today-chip" onClick={() => setDate(todayKey())}>Hoy</button><span>{formatDate(date)}</span></div>
      <section className="hydration-overview">
        <div className="hydration-progress-wrap"><ProgressRing percent={percent}/><div className="hydration-progress-copy"><span className="hydration-kicker">AGUA REGISTRADA</span><strong>{numberText(total)} <small>ml</small></strong><span>{goal == null ? 'Configura tu objetivo personal' : `de ${numberText(goal)} ml personales`}</span><button className="hydration-goal-button" onClick={() => setGoalEditor(true)}><Target size={14}/>{goal == null ? 'Definir objetivo' : 'Cambiar objetivo'}</button></div></div>
        <div className="hydration-stats"><HydrationStat icon={Waves} label="Te queda" value={remaining == null ? '—' : `${numberText(remaining)} ml`} note={goal == null ? 'Añade un objetivo personal' : remaining === 0 ? 'Objetivo alcanzado' : 'Para llegar a tu objetivo'}/><HydrationStat icon={Target} label="Cumplimiento" value={percent == null ? '—' : `${numberText(percent)}%`} note="Referencia personal, no médica"/><HydrationStat icon={Droplets} label="Registros" value={`${dayRecords.length}`} note="Tomas guardadas hoy"/></div>
      </section>
      <section className="hydration-card hydration-timeline-card"><div className="hydration-card-heading"><div><span className="hydration-kicker">A LO LARGO DEL DÍA</span><h2>Tu camino de agua</h2></div><span className="hydration-mini-icon"><Clock3 size={17}/></span></div><HydrationTimeline records={dayRecords} goal={goal}/></section>
      <section className="hydration-card hydration-add-card"><div className="hydration-card-heading"><div><span className="hydration-kicker">REGISTRO RÁPIDO</span><h2>¿Cuánto has bebido?</h2></div><div className="hydration-drop-mark"><Droplets size={18}/></div></div><p className="hydration-helper">Toca una cantidad para añadirla al día seleccionado.</p><div className="hydration-quick-grid">{quickAmounts.map((value) => <button key={value} disabled={busy || date > todayKey()} onClick={() => void addRecord(value)}><Plus size={14}/><b>{value}</b><small>ml</small></button>)}</div><form className="hydration-custom-form" onSubmit={saveCustomAmount}><label className="hydration-field"><span>Cantidad personalizada (ml)</span><input type="number" min="1" max="10000" step="1" inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Por ejemplo, 420" disabled={busy || date > todayKey()}/></label><label className="hydration-field"><span>Observación (opcional)</span><input type="text" maxLength={180} value={quickNote} onChange={(event) => setQuickNote(event.target.value)} placeholder="Un vaso después de caminar" disabled={busy || date > todayKey()}/></label><button className="hydration-primary-button" type="submit" disabled={busy || date > todayKey()}><Plus size={16}/>Guardar cantidad</button></form>{date > todayKey() && <p className="hydration-inline-hint">No se pueden registrar consumos en fechas futuras.</p>}</section>
      <section className="hydration-card hydration-records-card"><div className="hydration-card-heading"><div><span className="hydration-kicker">TU HISTORIAL DEL DÍA</span><h2>Registros de agua</h2></div><span className="hydration-record-total">{dayRecords.length} {dayRecords.length === 1 ? 'registro' : 'registros'}</span></div>{dayRecords.length === 0 ? <div className="hydration-empty"><div><Sparkles size={20}/></div><b>Aún no hay sorbos guardados.</b><span>Cuando registres agua, aparecerá aquí con su hora.</span></div> : <div className="hydration-record-list">{dayRecords.map((record) => <article className="hydration-record-row" key={record.id}><span className="hydration-record-drop"><Droplets size={17}/></span><div className="hydration-record-main"><b>{numberText(record.amountMl)} ml</b><span><Clock3 size={12}/>{record.time}{record.notes ? ` · ${record.notes}` : ''}</span></div><div className="hydration-record-actions"><button disabled={busy} onClick={() => setEditing(record)} aria-label={`Editar ${record.amountMl} ml a las ${record.time}`}><Pencil size={15}/></button><button disabled={busy} onClick={() => void deleteRecord(record)} aria-label={`Eliminar ${record.amountMl} ml a las ${record.time}`}><Trash2 size={15}/></button></div></article>)}</div>}</section>
      <p className="hydration-privacy"><span className="hydration-privacy-dot"/> Tu objetivo es personal y configurable. Los datos se guardan en este dispositivo.</p>
    </> : <HydrationHistory data={data} period={period} setPeriod={setPeriod} date={date} setDate={setDate} onEdit={setEditing} onDelete={deleteRecord}/>}
    <footer className="hydration-footer"><span><span className="hydration-privacy-dot"/>Datos privados en este dispositivo</span><span>HECHO CON CALMA ✦ PARA TI</span></footer>
    {goalEditor && <GoalEditor current={goalForDate(data.goalHistory, todayKey())} busy={busy} onCancel={() => setGoalEditor(false)} onSave={saveGoal}/>}
    {editing && <RecordEditor record={editing} busy={busy} onCancel={() => setEditing(null)} onSave={saveRecord}/>}
  </div>
}

function ProgressRing({percent}:{percent:number|null}) {
  const radius = 58
  const circumference = 2 * Math.PI * radius
  const progress = percent == null ? 0 : Math.min(100, Math.max(0, percent))
  return <div className="hydration-ring-wrap"><svg viewBox="0 0 144 144" role="img" aria-label={percent == null ? 'No hay objetivo de hidratación configurado' : `${percent} por ciento del objetivo personal`}><circle className="hydration-ring-track" cx="72" cy="72" r={radius}/><circle className="hydration-ring-progress" cx="72" cy="72" r={radius} strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress / 100)}/><circle className="hydration-ring-glint" cx="72" cy="72" r="39"/></svg><span className="hydration-ring-center"><Droplets size={19}/><b>{percent == null ? '—' : `${numberText(percent)}%`}</b></span></div>
}

function HydrationStat({icon:Icon,label,value,note}:{icon:typeof Droplets;label:string;value:string;note:string}) { return <article className="hydration-stat"><span className="hydration-stat-icon"><Icon size={16}/></span><div><span>{label}</span><b>{value}</b><small>{note}</small></div></article> }

function HydrationTimeline({records,goal}:{records:HydrationRecord[];goal:number|null}) {
  if (records.length === 0) return <div className="hydration-timeline-empty"><Waves size={19}/><span>Tu evolución de hoy aparecerá aquí al guardar el primer registro.</span></div>
  const cumulative: {x:number;y:number;record:HydrationRecord;total:number}[] = []
  let running = 0
  const ceiling = Math.max(goal ?? 0, records.reduce((sum, record) => sum + record.amountMl, 0), 500) * 1.08
  records.forEach((record) => {
    running += record.amountMl
    const [hours, minutes] = record.time.split(':').map(Number)
    cumulative.push({ x: 16 + (((hours ?? 0) * 60 + (minutes ?? 0)) / 1439) * 408, y: 112 - (running / ceiling) * 88, record, total: running })
  })
  const path = cumulative.map(({x,y}, index) => `${index ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const goalY = goal == null ? null : 112 - (goal / ceiling) * 88
  return <div className="hydration-timeline"><svg viewBox="0 0 440 142" role="img" aria-label="Consumo acumulado según los registros del día"><line x1="16" y1="112" x2="424" y2="112" className="hydration-axis"/>{goalY != null && goalY >= 12 && <><line x1="16" y1={goalY} x2="424" y2={goalY} className="hydration-goal-line"/><text x="418" y={goalY - 5} textAnchor="end" className="hydration-goal-label">objetivo</text></>}{cumulative.length > 1 && <path d={path} className="hydration-timeline-path"/>}{cumulative.map(({x,y,record,total:runningTotal}) => <g key={record.id}><circle cx={x} cy={y} r="5" className="hydration-point"/><title>{record.time}: {record.amountMl} ml · acumulado {runningTotal} ml</title></g>)}<text x="16" y="132" className="hydration-time-label">00:00</text><text x="220" y="132" textAnchor="middle" className="hydration-time-label">12:00</text><text x="424" y="132" textAnchor="end" className="hydration-time-label">23:59</text></svg><p><span>{records.length} {records.length === 1 ? 'toma registrada' : 'tomas registradas'}</span><b>{numberText(records.reduce((sum, record) => sum + record.amountMl, 0))} ml acumulados</b></p></div>
}

function GoalEditor({current,busy,onCancel,onSave}:{current:number|null;busy:boolean;onCancel:()=>void;onSave:(goal:number)=>void}) {
  const [value,setValue] = useState(current == null ? '' : String(current))
  const [error,setError] = useState('')
  const submit = (event:FormEvent) => { event.preventDefault(); const amount = Number(value); if (!Number.isFinite(amount) || amount <= 0 || amount > 15000) { setError('El objetivo debe ser mayor que cero y no superar 15 000 ml.'); return }; onSave(amount) }
  return <div className="hydration-modal-backdrop" role="presentation" onClick={(event) => event.target === event.currentTarget && onCancel()}><form className="hydration-modal" role="dialog" aria-modal="true" aria-label="Configurar objetivo de hidratación" onSubmit={submit}><div className="hydration-modal-heading"><div><span className="hydration-kicker">A TU MEDIDA</span><h2>Tu objetivo de agua</h2></div><button type="button" className="hydration-close" onClick={onCancel} aria-label="Cerrar"><X size={18}/></button></div><p>Elige una referencia personal en mililitros. No es una recomendación médica universal.</p><label className="hydration-field"><span>Objetivo diario (ml)</span><input autoFocus type="number" min="1" max="15000" step="1" inputMode="numeric" value={value} onChange={(event) => { setValue(event.target.value); setError('') }} placeholder="Por ejemplo, 1800"/></label><small className="hydration-goal-note">El cambio se aplica desde hoy. Los días anteriores conservan el objetivo vigente entonces.</small>{error && <p className="hydration-form-error">{error}</p>}<div className="hydration-modal-actions"><button type="button" className="hydration-secondary-button" onClick={onCancel}>Cancelar</button><button className="hydration-primary-button" type="submit" disabled={busy}><Save size={15}/>Guardar objetivo</button></div></form></div>
}

function RecordEditor({record,busy,onCancel,onSave}:{record:HydrationRecord;busy:boolean;onCancel:()=>void;onSave:(record:HydrationRecord)=>void}) {
  const [draft,setDraft] = useState(record)
  const [error,setError] = useState('')
  const submit = (event:FormEvent) => { event.preventDefault(); if (!Number.isFinite(draft.amountMl) || draft.amountMl <= 0 || draft.amountMl > 10000) { setError('La cantidad debe estar entre 1 y 10 000 ml.'); return }; if (!isValidDateKey(draft.date) || draft.date > todayKey()) { setError('Elige una fecha válida que no sea futura.'); return }; if (!validTime(draft.time)) { setError('Revisa la hora del registro.'); return }; onSave(draft) }
  return <div className="hydration-modal-backdrop" role="presentation" onClick={(event) => event.target === event.currentTarget && onCancel()}><form className="hydration-modal hydration-record-editor" role="dialog" aria-modal="true" aria-label="Editar registro de hidratación" onSubmit={submit}><div className="hydration-modal-heading"><div><span className="hydration-kicker">REGISTRO DE AGUA</span><h2>Editar consumo</h2></div><button type="button" className="hydration-close" onClick={onCancel} aria-label="Cerrar"><X size={18}/></button></div><div className="hydration-editor-grid"><label className="hydration-field"><span>Cantidad (ml)</span><input autoFocus type="number" min="1" max="10000" step="1" value={draft.amountMl} onChange={(event) => setDraft({...draft,amountMl:Number(event.target.value)})}/></label><label className="hydration-field"><span>Fecha</span><input type="date" max={todayKey()} value={draft.date} onChange={(event) => setDraft({...draft,date:event.target.value})}/></label><label className="hydration-field"><span>Hora</span><input type="time" value={draft.time} onChange={(event) => setDraft({...draft,time:event.target.value})}/></label><label className="hydration-field hydration-editor-notes"><span>Observación (opcional)</span><input type="text" maxLength={180} value={draft.notes} onChange={(event) => setDraft({...draft,notes:event.target.value})}/></label></div>{error && <p className="hydration-form-error">{error}</p>}<div className="hydration-modal-actions"><button type="button" className="hydration-secondary-button" onClick={onCancel}>Cancelar</button><button className="hydration-primary-button" type="submit" disabled={busy}><Save size={15}/>Guardar cambios</button></div></form></div>
}

type DaySummary = { date:string; total:number; goal:number|null; records:HydrationRecord[] }
function hydrationDaySummaries(data:HydrationData, endDate:string, period:number):DaySummary[] {
  const start = new Date(`${endDate}T00:00:00`)
  start.setDate(start.getDate() - (period - 1))
  const startKey = localDateKey(start)
  const dates = [...new Set(data.records.map((record) => record.date).filter((recordDate) => isValidDateKey(recordDate) && recordDate >= startKey && recordDate <= endDate))].sort()
  return dates.map((dayDate) => ({ date:dayDate, total:totalForDate(data.records,dayDate), goal:goalForDate(data.goalHistory,dayDate), records:sortedRecords(data.records,dayDate) }))
}

function HydrationHistory({data,period,setPeriod,date,setDate,onEdit,onDelete}:{data:HydrationData;period:number;setPeriod:(period:number)=>void;date:string;setDate:(date:string)=>void;onEdit:(record:HydrationRecord)=>void;onDelete:(record:HydrationRecord)=>void}) {
  const days = useMemo(() => hydrationDaySummaries(data,date,period), [data,date,period])
  const total = days.reduce((sum,day) => sum + day.total,0)
  const average = days.length ? total / days.length : 0
  const goalDays = days.filter((day) => day.goal != null)
  const reachedDays = goalDays.filter((day) => day.goal != null && day.total >= day.goal).length
  const reachedPercent = goalDays.length ? Math.round((reachedDays / goalDays.length) * 100) : null
  const best = days.slice().sort((a,b) => b.total - a.total)[0]
  return <section className="hydration-history"><div className="hydration-history-heading"><div><span className="hydration-kicker">PASO A PASO</span><h2>Tu evolución</h2><p>Las estadísticas se calculan solo con días que tienen registros.</p></div><span className="hydration-history-icon"><BarChart3 size={21}/></span></div><div className="hydration-history-controls"><label>Hasta el día <input type="date" max={todayKey()} value={date} onChange={(event) => isValidDateKey(event.target.value) && setDate(event.target.value)}/></label><div>{periods.map((value) => <button key={value} className={period === value ? 'selected' : ''} onClick={() => setPeriod(value)}>{value === 365 ? '1 año' : `${value} días`}</button>)}</div></div>{days.length === 0 ? <div className="hydration-empty"><div><Sparkles size={20}/></div><b>Aún no hay días para mostrar.</b><span>Registra agua en el diario para empezar a ver tu evolución.</span></div> : <><div className="hydration-history-stats"><HydrationStat icon={Waves} label="Media registrada" value={`${numberText(average)} ml`} note="Media por día con registros"/><HydrationStat icon={Check} label="Objetivo alcanzado" value={reachedPercent == null ? '—' : `${reachedDays}/${goalDays.length} · ${reachedPercent}%`} note="Entre días con objetivo vigente"/><HydrationStat icon={Target} label="Mejor día" value={best ? `${numberText(best.total)} ml` : '—'} note={best ? formatDate(best.date,{day:'numeric',month:'short'}) : 'Sin datos'}/><HydrationStat icon={CalendarDays} label="Días registrados" value={`${days.length}`} note="En el periodo seleccionado"/></div><HydrationChart days={days}/><div className="hydration-history-list"><h3>Días registrados</h3>{[...days].reverse().map((day) => <article className="hydration-history-day" key={day.date}><div className="hydration-history-day-head"><div><CalendarDays size={15}/><b>{formatDate(day.date,{weekday:'short',day:'numeric',month:'long',year:'numeric'})}</b></div><strong>{numberText(day.total)} ml</strong></div><div className="hydration-history-day-meta"><span>{day.goal == null ? 'Sin objetivo registrado' : `Objetivo ${numberText(day.goal)} ml · ${Math.round((day.total / day.goal) * 100)}%`}</span><span>{day.records.length} {day.records.length === 1 ? 'registro' : 'registros'}</span></div><div className="hydration-history-records">{day.records.map((record) => <div className="hydration-history-record" key={record.id}><span><Clock3 size={12}/>{record.time}</span><b>{numberText(record.amountMl)} ml</b>{record.notes && <small>{record.notes}</small>}<span className="hydration-history-actions"><button onClick={() => onEdit(record)} aria-label={`Editar registro de ${record.amountMl} ml`}><Pencil size={13}/></button><button onClick={() => void onDelete(record)} aria-label={`Eliminar registro de ${record.amountMl} ml`}><Trash2 size={13}/></button></span></div>)}</div></article>)}</div><div className="hydration-goal-history"><div className="hydration-card-heading"><div><span className="hydration-kicker">TUS CAMBIOS</span><h3>Historial de objetivos</h3></div><Target size={17}/></div>{data.goalHistory.length === 0 ? <p>Aún no has configurado un objetivo personal.</p> : [...data.goalHistory].sort((a,b) => b.changedAt.localeCompare(a.changedAt)).map((item) => <div key={item.id}><span>{formatDate(item.effectiveDate,{day:'numeric',month:'long',year:'numeric'})}</span><b>{numberText(item.goalMl)} ml</b></div>)}</div></>}{days.length === 0 && data.goalHistory.length > 0 && <GoalHistoryView goals={data.goalHistory}/>}</section>
}

function GoalHistoryView({goals}:{goals:HydrationGoalChange[]}) {
  return <div className="hydration-goal-history"><div className="hydration-card-heading"><div><span className="hydration-kicker">TUS CAMBIOS</span><h3>Historial de objetivos</h3></div><Target size={17}/></div>{goals.length === 0 ? <p>Aún no has configurado un objetivo personal.</p> : [...goals].sort((a,b) => b.changedAt.localeCompare(a.changedAt)).map((item) => <div key={item.id}><span>{formatDate(item.effectiveDate,{day:'numeric',month:'long',year:'numeric'})}</span><b>{numberText(item.goalMl)} ml</b></div>)}</div>
}

function HydrationChart({days}:{days:DaySummary[]}) {
  if (days.length < 2) return <div className="hydration-chart-card"><h3>Consumo por día</h3><div className="hydration-chart-empty">{days.length === 1 ? `Hay un día registrado (${numberText(days[0]!.total)} ml). Añade otro día para comparar.` : 'No hay consumos en este periodo.'}</div></div>
  const max = Math.max(...days.map((day) => day.total),1)
  const points = days.map((day,index) => ({x:20 + (index * 460) / (days.length - 1), y:112 - (day.total / max) * 82, day}))
  const line = points.map(({x,y},index) => `${index ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  return <div className="hydration-chart-card"><div className="hydration-chart-title"><h3>Consumo por día</h3><span>{days.length} días con registros · ml</span></div><svg viewBox="0 0 500 145" role="img" aria-label="Evolución del consumo diario de agua"><line x1="18" y1="114" x2="482" y2="114" className="hydration-axis"/><path d={line} className="hydration-chart-path"/>{points.map(({x,y,day}) => <g key={day.date}><circle cx={x} cy={y} r="4" className="hydration-chart-point"/><title>{formatDate(day.date)}: {numberText(day.total)} ml{day.goal == null ? '' : `; objetivo ${numberText(day.goal)} ml`}</title></g>)}</svg><div className="hydration-chart-labels"><span>{formatDate(days[0]!.date,{day:'numeric',month:'short'})}</span><b>{numberText(days.at(-1)!.total)} ml</b><span>{formatDate(days.at(-1)!.date,{day:'numeric',month:'short'})}</span></div></div>
}
