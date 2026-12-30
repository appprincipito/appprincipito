import { useEffect, useMemo, useState } from 'react'
import { Activity, Apple, CalendarDays, Check, Droplets, HeartPulse, Ruler, Scale, Sparkles, Target, TrendingDown, TrendingUp, Waves } from 'lucide-react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Repository } from '../../services/storage/repository'
import { goalForDate, todayKey } from '../hydration/model'
import type { HydrationData } from '../hydration/model'
import type { MeasurementKey, WeightEntry } from '../health/HealthModule'
import { averageHydration, averageNutrients, achievedHydrationGoalCount, dateLabel, hydrationDays, latestMeasureValues, measureOptions, measurementSeries, nutrientOptions, nutrientSeries, nutritionDays, previousRangeFor, rangeForPeriod, validLocalDate, weightSeries } from './model'
import type { HealthSnapshot, Period, SeriesPoint } from './model'
import './progress.css'

const healthRepository = new Repository<HealthSnapshot>('health:v1')
const nutritionRepository = new Repository<NutritionDataShape>('nutrition:v1')
const hydrationRepository = new Repository<HydrationData>('hydration:v1')
type NutritionDataShape = import('../nutrition/model').NutritionData
type Snapshot = { health: HealthSnapshot | null; nutrition: NutritionDataShape | null; hydration: HydrationData | null }
const emptySnapshot: Snapshot = { health: null, nutrition: null, hydration: null }
const periodChoices: { value: Period; label: string }[] = [{ value: 7, label: '7 días' }, { value: 30, label: '30 días' }, { value: 90, label: '90 días' }, { value: 365, label: '1 año' }, { value: 'all', label: 'Todo' }]
const fmt = (value: number | null | undefined, digits = 1) => value == null || !Number.isFinite(value) ? '—' : new Intl.NumberFormat('es-ES', { maximumFractionDigits: digits }).format(value)
const safeWeights = (health: HealthSnapshot | null): WeightEntry[] => health?.weights ?? []

export function ProgressModule() {
  const [snapshot, setSnapshot] = useState<Snapshot>(emptySnapshot)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState<Period>(30)
  const [endDate, setEndDate] = useState(todayKey())
  const [measure, setMeasure] = useState<MeasurementKey>('waist')
  const [view, setView] = useState<'overview' | 'body' | 'nutrition' | 'hydration'>('overview')

  useEffect(() => {
    let active = true
    Promise.all([healthRepository.getAll(), nutritionRepository.getAll(), hydrationRepository.getAll()])
      .then(([health, nutrition, hydration]) => {
        if (active) {
          setSnapshot({
            health: health ? { profile: health.profile ?? null, weights: health.weights ?? [], measurements: health.measurements ?? [] } : null,
            nutrition: nutrition ? { foods: nutrition.foods ?? [], days: nutrition.days ?? [] } : null,
            hydration: hydration ? { records: hydration.records ?? [], goalHistory: hydration.goalHistory ?? [] } : null,
          })
          setReady(true)
        }
      }).catch(() => { if (active) { setError('No se pudieron consultar todos los datos guardados en este dispositivo.'); setReady(true) } })
    return () => { active = false }
  }, [])

  const range = useMemo(() => rangeForPeriod(period, endDate), [period, endDate])
  const health = snapshot.health
  const nutrition = snapshot.nutrition
  const hydration = snapshot.hydration
  const bodyWeights = useMemo(() => weightSeries(health?.profile ?? null, safeWeights(health), range), [health, range])
  const nutritionPeriodDays = useMemo(() => nutrition ? nutritionDays(nutrition, range) : [], [nutrition, range])
  const hydrationPeriodDays = useMemo(() => hydration ? hydrationDays(hydration, range) : [], [hydration, range])
  const nutritionAverage = useMemo(() => averageNutrients(nutritionPeriodDays), [nutritionPeriodDays])
  const hydrationAverage = useMemo(() => averageHydration(hydrationPeriodDays), [hydrationPeriodDays])
  const hydrationCompliance = useMemo(() => achievedHydrationGoalCount(hydrationPeriodDays), [hydrationPeriodDays])
  const measuresInPeriod = useMemo(() => health ? latestMeasureValues(health.measurements, range) : {}, [health, range])
  const currentWeight = useMemo(() => {
    const weights = safeWeights(health).filter((entry) => validLocalDate(entry.date) && Number.isFinite(entry.weightKg) && entry.weightKg > 0).sort((a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    return weights.at(-1)?.weightKg ?? health?.profile?.initialWeightKg ?? null
  }, [health])
  const weightChange = currentWeight != null && health?.profile ? currentWeight - health.profile.initialWeightKg : null
  const firstInPeriod = bodyWeights[0]
  const lastInPeriod = bodyWeights.at(-1)
  const weightPeriodChange = firstInPeriod && lastInPeriod && bodyWeights.length > 1 ? lastInPeriod.value - firstInPeriod.value : null
  const allDates = useMemo(() => [
    ...safeWeights(health).map((entry) => entry.date), ...(health?.measurements ?? []).map((entry) => entry.date),
    ...(nutrition?.days ?? []).map((entry) => entry.date), ...(hydration?.records ?? []).map((entry) => entry.date),
  ].filter(validLocalDate), [health, nutrition, hydration])
  const previousRange = useMemo(() => previousRangeFor(range, period, allDates), [range, period, allDates])
  const previousNutritionAverage = useMemo(() => nutrition && previousRange ? averageNutrients(nutritionDays(nutrition, previousRange)) : null, [nutrition, previousRange])
  const previousHydrationAverage = useMemo(() => hydration && previousRange ? averageHydration(hydrationDays(hydration, previousRange)) : null, [hydration, previousRange])
  const selectedMeasureName = measureOptions.find((option) => option.key === measure)?.label ?? 'Medida'

  if (!ready) return <div className="progress-loading">Reuniendo tus datos de evolución…</div>

  return <div className="page-content progress-page">
    <div className="eyebrow"><TrendingUp size={14}/> MIRA TODO LO QUE AVANZAS</div>
    <div className="progress-title-row"><div><h1>Evolución</h1><p className="lead">Tus registros reunidos, a tu ritmo.</p></div><div className="progress-star"><Sparkles size={19}/> ✦</div></div>
    {error && <div className="progress-notice" role="alert">{error}</div>}
    <div className="progress-control-bar"><div className="progress-periods" role="group" aria-label="Periodo de evolución">{periodChoices.map((choice) => <button key={choice.value} className={period === choice.value ? 'selected' : ''} onClick={() => setPeriod(choice.value)}>{choice.label}</button>)}</div><label className="progress-end-date"><CalendarDays size={15}/><span>Hasta</span><input aria-label="Fecha final del periodo" type="date" value={endDate} max={todayKey()} onChange={(event) => validLocalDate(event.target.value) && setEndDate(event.target.value)}/></label></div>
    <nav className="progress-tabs" aria-label="Paneles de evolución">{([['overview','Resumen'],['body','Cuerpo'],['nutrition','Nutrición'],['hydration','Hidratación']] as const).map(([id,label]) => <button key={id} className={view === id ? 'selected' : ''} onClick={() => setView(id)}>{label}</button>)}</nav>
    <p className="progress-period-caption">{range.start ? `Periodo ${formatPeriodDate(range.start)} – ${formatPeriodDate(range.end)}` : `Todo el historial hasta ${formatPeriodDate(range.end)}`}</p>
    {view === 'overview' && <>
      <section className="progress-section-heading"><div><span className="progress-kicker">TU CAMINO</span><h2>Un vistazo a tu progreso</h2></div><span className="progress-section-icon"><HeartPulse size={18}/></span></section>
      <div className="progress-overview-grid">
        <MetricCard icon={Scale} label="Peso actual" value={currentWeight == null ? '—' : `${fmt(currentWeight)} kg`} note={weightChange == null ? 'Añade tu perfil y registros de peso' : `Desde el inicio: ${signed(weightChange)} kg`} tone="gold"/>
        <MetricCard icon={TrendingUp} label="Cambio de peso en el periodo" value={weightPeriodChange == null ? '—' : `${signed(weightPeriodChange)} kg`} note={firstInPeriod && lastInPeriod ? `${fmt(firstInPeriod.value)} → ${fmt(lastInPeriod.value)} kg` : 'Se necesitan dos registros en el periodo'} tone="blue"/>
        <MetricCard icon={Ruler} label="Medidas disponibles" value={`${Object.keys(measuresInPeriod).length} / 8`} note={Object.keys(measuresInPeriod).length ? 'Último valor por zona en el periodo' : 'Sin medidas en este periodo'} tone="teal"/>
        <MetricCard icon={Apple} label="Días de nutrición" value={`${nutritionPeriodDays.length}`} note={nutritionAverage ? `${fmt(nutritionAverage.calories)} kcal de media registrada` : 'Sin comidas registradas en este periodo'} tone="gold"/>
        <MetricCard icon={Activity} label="Proteína media" value={nutritionAverage ? `${fmt(nutritionAverage.protein)} g` : '—'} note={nutritionAverage ? `En ${nutritionPeriodDays.length} días con alimentos` : 'No hay días con alimentos registrados'} tone="blue"/>
        <MetricCard icon={Waves} label="Agua media" value={hydrationAverage == null ? '—' : `${fmt(hydrationAverage)} ml`} note={hydrationAverage == null ? 'Sin consumos registrados en este periodo' : `En ${hydrationPeriodDays.length} días con tomas`} tone="teal"/>
        <MetricCard icon={Target} label="Objetivo de agua vigente" value={goalForDate(hydration?.goalHistory ?? [], endDate) == null ? 'Sin objetivo' : `${fmt(goalForDate(hydration?.goalHistory ?? [], endDate))} ml`} note="Aplicable a la fecha final seleccionada" tone="gold"/>
        <MetricCard icon={Check} label="Días que alcanzaron el objetivo" value={hydrationCompliance.eligible ? `${hydrationCompliance.achieved} / ${hydrationCompliance.eligible}` : '—'} note={hydrationCompliance.percent == null ? 'No hay días con objetivo y registros' : `${hydrationCompliance.percent}% de los días evaluables`} tone="blue"/>
      </div>
      <section className="progress-comparison-grid"><ComparisonCard title="Nutrición frente al periodo anterior" current={nutritionAverage?.calories ?? null} previous={previousNutritionAverage?.calories ?? null} unit="kcal/día" currentDays={nutritionPeriodDays.length} previousDays={nutrition && previousRange ? nutritionDays(nutrition, previousRange).length : 0}/><ComparisonCard title="Agua frente al periodo anterior" current={hydrationAverage} previous={previousHydrationAverage} unit="ml/día" currentDays={hydrationPeriodDays.length} previousDays={hydration && previousRange ? hydrationDays(hydration, previousRange).length : 0}/></section>
      <div className="progress-summary-charts"><ChartCard title="Peso" subtitle="Evolución del periodo" points={bodyWeights} unit="kg" color="#b7924d"/><ChartCard title="Calorías diarias" subtitle="Días con alimentos registrados" points={nutritionSeries(nutritionPeriodDays, 'calories')} unit="kcal" color="#638e83"/></div>
      <p className="progress-data-note">Cada media usa solo días con registros. Un día ausente significa que no hay información guardada; no se interpreta como consumo cero.</p>
    </>}
    {view === 'body' && <>
      <section className="progress-section-heading"><div><span className="progress-kicker">DATOS CORPORALES</span><h2>Peso y medidas</h2></div><span className="progress-section-icon"><Ruler size={18}/></span></section>
      <div className="progress-body-summary"><MetricCard icon={Scale} label="Peso actual" value={currentWeight == null ? '—' : `${fmt(currentWeight)} kg`} note={weightChange == null ? 'Sin peso inicial guardado' : `Diferencia desde el peso inicial: ${signed(weightChange)} kg`} tone="gold"/><MetricCard icon={TrendingUp} label="Primer → último registro" value={weightPeriodChange == null ? '—' : `${signed(weightPeriodChange)} kg`} note={firstInPeriod && lastInPeriod ? `${formatPeriodDate(firstInPeriod.date)} · ${fmt(firstInPeriod.value)} kg → ${formatPeriodDate(lastInPeriod.date)} · ${fmt(lastInPeriod.value)} kg` : 'Se necesitan dos registros en el periodo'} tone="teal"/></div>
      <ChartCard title="Peso" subtitle="Historial corporal · kg" points={bodyWeights} unit="kg" color="#b7924d"/>
      <section className="progress-chart-panel"><div className="progress-chart-panel-head"><div><span className="progress-kicker">MEDIDAS CORPORALES</span><h3>Evolución por zona</h3></div><label className="progress-measure-select"><span>Medida</span><select aria-label="Elegir medida corporal" value={measure} onChange={(event) => setMeasure(event.target.value as MeasurementKey)}>{measureOptions.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}</select></label></div><ChartCard title={selectedMeasureName} subtitle="Registros en centímetros · valores reales" points={health ? measurementSeries(health.measurements, measure, range) : []} unit="cm" color="#4f9d96" bare/></section>
      <section className="progress-last-measures"><div className="progress-section-heading compact"><div><span className="progress-kicker">ÚLTIMOS VALORES</span><h3>Medidas en el periodo</h3></div></div>{Object.keys(measuresInPeriod).length === 0 ? <EmptyMessage text="No hay medidas registradas en este periodo."/> : <div className="progress-measure-grid">{measureOptions.map((option) => { const entry = measuresInPeriod[option.key]; if (!entry) return null; const change = entry.previous == null ? null : entry.value - entry.previous; return <article className="progress-measure-chip" key={option.key}><span>{option.label}</span><b>{fmt(entry.value)} cm</b><small>{change == null ? formatPeriodDate(entry.date) : `${signed(change)} cm desde el registro anterior`}</small></article> })}</div>}</section>
    </>}
    {view === 'nutrition' && <>
      <section className="progress-section-heading"><div><span className="progress-kicker">ALIMENTACIÓN REGISTRADA</span><h2>Medias y evolución</h2></div><span className="progress-section-icon"><Apple size={18}/></span></section>
      {nutritionAverage ? <><div className="progress-nutrient-grid">{nutrientOptions.map((item) => <MetricCard key={item.key} icon={item.key === 'calories' ? Activity : Apple} label={`${item.label} media`} value={`${fmt(nutritionAverage[item.key])} ${item.unit}`} note={`${nutritionPeriodDays.length} días con alimentos registrados`} tone={item.key === 'calories' ? 'gold' : 'teal'}/>)}</div><div className="progress-period-comparison"><ComparisonCard title="Calorías medias frente al periodo anterior" current={nutritionAverage.calories} previous={previousNutritionAverage?.calories ?? null} unit="kcal/día" currentDays={nutritionPeriodDays.length} previousDays={nutrition && previousRange ? nutritionDays(nutrition, previousRange).length : 0}/></div><div className="progress-nutrient-charts">{nutrientOptions.map((item) => <ChartCard key={item.key} title={item.label} subtitle={`Por día · ${item.unit}`} points={nutritionSeries(nutritionPeriodDays, item.key)} unit={item.unit} color={item.key === 'calories' ? '#b7924d' : '#548e84'}/>)}</div><p className="progress-data-note">Los promedios incluyen días con uno o más alimentos guardados. Los días sin registros no se cuentan como cero.</p></> : <EmptyMessage text="No hay comidas registradas en el periodo seleccionado. La media aparecerá cuando guardes alimentos en Nutrición."/>}
    </>}
    {view === 'hydration' && <>
      <section className="progress-section-heading"><div><span className="progress-kicker">AGUA REGISTRADA</span><h2>Tu ritmo de hidratación</h2></div><span className="progress-section-icon"><Droplets size={18}/></span></section>
      <div className="progress-hydration-grid"><MetricCard icon={Waves} label="Media diaria" value={hydrationAverage == null ? '—' : `${fmt(hydrationAverage)} ml`} note={hydrationAverage == null ? 'No hay días con consumos guardados' : `Media en ${hydrationPeriodDays.length} días con tomas`} tone="teal"/><MetricCard icon={Target} label="Objetivo vigente al final del periodo" value={goalForDate(hydration?.goalHistory ?? [], endDate) == null ? 'Sin objetivo' : `${fmt(goalForDate(hydration?.goalHistory ?? [], endDate))} ml`} note="Historial de objetivos de Hidratación" tone="gold"/><MetricCard icon={Check} label="Días que llegaron al objetivo" value={hydrationCompliance.eligible ? `${hydrationCompliance.achieved} / ${hydrationCompliance.eligible}` : '—'} note={hydrationCompliance.percent == null ? 'Sin días evaluables con objetivo vigente' : `${hydrationCompliance.percent}% de los días evaluables`} tone="blue"/><MetricCard icon={CalendarDays} label="Días con tomas guardadas" value={`${hydrationPeriodDays.length}`} note="No incluye días sin registros" tone="teal"/></div>
      {hydrationPeriodDays.length ? <><ComparisonCard title="Media de agua frente al periodo anterior" current={hydrationAverage} previous={previousHydrationAverage} unit="ml/día" currentDays={hydrationPeriodDays.length} previousDays={hydration && previousRange ? hydrationDays(hydration, previousRange).length : 0}/><HydrationTrendChart days={hydrationPeriodDays}/><section className="progress-daily-list"><h3>Consumo por día</h3>{[...hydrationPeriodDays].reverse().map((day) => <article key={day.date}><span>{formatPeriodDate(day.date)}</span><b>{fmt(day.totalMl)} ml</b><small>{day.goalMl == null ? 'Sin objetivo vigente' : `Objetivo ${fmt(day.goalMl)} ml · ${Math.round((day.totalMl / day.goalMl) * 100)}%`}</small></article>)}</section></> : <EmptyMessage text="No hay consumos de agua registrados en este periodo."/>}
      <p className="progress-data-note">El objetivo de cada día se lee del historial guardado en Hidratación. Los días sin tomas no se tratan como consumo cero.</p>
    </>}
    <footer className="progress-footer"><span>DATOS LEÍDOS DE MI SALUD · NUTRICIÓN · HIDRATACIÓN</span><span>HECHO CON CALMA ✦ PARA TI</span></footer>
  </div>
}

function MetricCard({icon:Icon,label,value,note,tone}:{icon:typeof Scale;label:string;value:string;note:string;tone:'gold'|'teal'|'blue'}) { return <article className={`progress-metric ${tone}`}><span className="progress-metric-icon"><Icon size={17}/></span><div><span>{label}</span><strong>{value}</strong><small>{note}</small></div></article> }

function ChartCard({title,subtitle,points,unit,color,bare=false}:{title:string;subtitle:string;points:SeriesPoint[];unit:string;color:string;bare?:boolean}) {
  const max = points.length ? Math.max(...points.map((point) => point.value), 1) : 1
  const content = points.length === 0 ? <EmptyMessage text="No hay registros para graficar en este periodo." compact/> : <ResponsiveContainer width="100%" height={230}><LineChart data={points} margin={{top:12,right:14,left:0,bottom:3}}><CartesianGrid stroke="#eeeae1" strokeDasharray="3 4" vertical={false}/><XAxis dataKey="date" tickFormatter={dateLabel} tick={{fill:'#929890',fontSize:9}} tickLine={false} axisLine={{stroke:'#e8e4da'}} minTickGap={22}/><YAxis domain={[0,Math.ceil(max * 1.12)]} tickFormatter={(value:number) => fmt(value,0)} tick={{fill:'#929890',fontSize:9}} tickLine={false} axisLine={false} width={43}/><Tooltip labelFormatter={(value) => formatPeriodDate(String(value))} formatter={(value) => [`${fmt(Number(value))} ${unit}`, title]} contentStyle={{border:'1px solid #e8e3d8',borderRadius:9,background:'#fffefa',fontSize:10}}/><Line type="monotone" dataKey="value" name={title} stroke={color} strokeWidth={2.5} dot={{r:3,fill:color,stroke:'#fffefa',strokeWidth:2}} activeDot={{r:5}} connectNulls={false}/></LineChart></ResponsiveContainer>
  return <section className={`progress-chart-card ${bare ? 'bare' : ''}`}><div className="progress-chart-heading"><div><h3>{title}</h3><span>{subtitle}</span></div>{points.length > 0 && <span className="progress-chart-count">{points.length} {points.length === 1 ? 'registro' : 'registros'}</span>}</div><div className="progress-chart-body">{content}</div><div className="progress-scale-note">Escala vertical desde cero · {unit}</div></section>
}

function HydrationTrendChart({days}:{days:{date:string;totalMl:number;goalMl:number|null}[]}) {
  const max = Math.max(...days.flatMap((day) => [day.totalMl,day.goalMl ?? 0]),1)
  return <section className="progress-chart-card"><div className="progress-chart-heading"><div><h3>Agua diaria</h3><span>Consumo y objetivo histórico · ml</span></div><span className="progress-chart-count">{days.length} días con tomas</span></div><div className="progress-chart-body"><ResponsiveContainer width="100%" height={240}><LineChart data={days} margin={{top:12,right:14,left:0,bottom:3}}><CartesianGrid stroke="#eeeae1" strokeDasharray="3 4" vertical={false}/><XAxis dataKey="date" tickFormatter={dateLabel} tick={{fill:'#929890',fontSize:9}} tickLine={false} axisLine={{stroke:'#e8e4da'}} minTickGap={22}/><YAxis domain={[0,Math.ceil(max * 1.12)]} tickFormatter={(value:number) => fmt(value,0)} tick={{fill:'#929890',fontSize:9}} tickLine={false} axisLine={false} width={43}/><Tooltip labelFormatter={(value) => formatPeriodDate(String(value))} formatter={(value,name) => [value == null ? 'Sin objetivo' : `${fmt(Number(value))} ml`, name === 'goalMl' ? 'Objetivo vigente' : 'Consumo']} contentStyle={{border:'1px solid #e8e3d8',borderRadius:9,background:'#fffefa',fontSize:10}}/><Legend formatter={(value) => value === 'totalMl' ? 'Consumo' : 'Objetivo vigente'} wrapperStyle={{fontSize:9}}/><Line type="monotone" dataKey="totalMl" name="totalMl" stroke="#459a91" strokeWidth={2.5} dot={{r:3,fill:'#459a91',stroke:'#fffefa',strokeWidth:2}}/><Line type="stepAfter" dataKey="goalMl" name="goalMl" stroke="#c29b4d" strokeWidth={1.8} strokeDasharray="5 4" dot={false} connectNulls={false}/></LineChart></ResponsiveContainer></div><div className="progress-scale-note">Escala vertical desde cero · solo días con registros de agua</div></section>
}

function ComparisonCard({title,current,previous,unit,currentDays,previousDays}:{title:string;current:number|null;previous:number|null;unit:string;currentDays:number;previousDays:number}) {
  const delta = current == null || previous == null ? null : current - previous
  return <section className="progress-comparison-card"><div><span className="progress-kicker">COMPARACIÓN</span><h3>{title}</h3></div>{delta == null ? <p>No hay datos suficientes en ambos periodos para comparar.</p> : <div className="progress-comparison-values"><span><small>Periodo actual</small><b>{fmt(current)} {unit}</b><small>{currentDays} días registrados</small></span><span className={delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}>{delta > 0 ? <TrendingUp size={16}/> : delta < 0 ? <TrendingDown size={16}/> : <Activity size={16}/>}<b>{signed(delta)} {unit}</b><small>cambio de media</small></span><span><small>Periodo anterior</small><b>{fmt(previous)} {unit}</b><small>{previousDays} días registrados</small></span></div>}</section>
}

function EmptyMessage({text,compact=false}:{text:string;compact?:boolean}) { return <div className={`progress-empty ${compact ? 'compact' : ''}`}><Sparkles size={compact ? 16 : 21}/><span>{text}</span></div> }
function nutritionSeries(days:ReturnType<typeof nutritionDays>,key:'calories'|'protein'|'carbs'|'fat'|'fiber'):SeriesPoint[] { return nutrientSeries(days,key) }
function signed(value:number) { return `${value > 0 ? '+' : ''}${fmt(value)}` }
function formatPeriodDate(value:string) { return new Date(`${value}T00:00:00`).toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}) }
