import { lazy, Suspense, useState } from 'react'
import { Apple, ArrowUpRight, ChevronRight, CircleUserRound, Droplets, Dumbbell, Flower2, HeartPulse, Home, Leaf, Menu, Moon, Sparkles, Sun, TrendingUp } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { HealthModule } from '../features/health/HealthModule'
import { NutritionModule } from '../features/nutrition/NutritionModule'
import { HydrationModule } from '../features/hydration/HydrationModule'
const ProgressModule = lazy(() => import('../features/progress/ProgressModule').then((module) => ({ default: module.ProgressModule })))

type SectionId = 'home' | 'health' | 'nutrition' | 'hydration' | 'progress' | 'training' | 'profile'
type Section = { id: SectionId; label: string; icon: LucideIcon; eyebrow: string; title: string; description: string }

const sections: Section[] = [
  { id: 'home', label: 'Inicio', icon: Home, eyebrow: 'TU ESPACIO DE BIENESTAR', title: 'Un pequeño paso\ncada día.', description: 'Cuida de ti con calma. Tu viaje empieza aquí, a tu propio ritmo.' },
  { id: 'health', label: 'Mi salud', icon: HeartPulse, eyebrow: 'CONOCE TU CUERPO', title: 'Mi salud', description: 'Tus datos corporales y objetivos personales, reunidos en un espacio seguro.' },
  { id: 'nutrition', label: 'Nutrición', icon: Apple, eyebrow: 'ALIMENTACIÓN CONSCIENTE', title: 'Nutrición', description: 'Un lugar para organizar tus comidas y descubrir tus hábitos.' },
  { id: 'hydration', label: 'Hidratación', icon: Droplets, eyebrow: 'UN SORBO A LA VEZ', title: 'Hidratación', description: 'Lleva un registro sencillo de tu agua durante el día.' },
  { id: 'progress', label: 'Evolución', icon: TrendingUp, eyebrow: 'MIRA TODO LO QUE AVANZAS', title: 'Evolución', description: 'Tus cambios se construyen paso a paso. Aquí podrás verlos con claridad.' },
  { id: 'training', label: 'Entrenamiento', icon: Dumbbell, eyebrow: 'EN PREPARACIÓN', title: 'Entrenamiento', description: 'Pronto tendrás aquí tu espacio para moverte y entrenar.' },
  { id: 'profile', label: 'Mi perfil', icon: CircleUserRound, eyebrow: 'TU ESPACIO PERSONAL', title: 'Mi perfil', description: 'Tus preferencias y objetivos vivirán aquí.' },
]

const featureCards = [
  { id: 'health' as const, label: 'Mi salud', note: 'Tu punto de partida', icon: HeartPulse, color: 'rose', value: 'A tu ritmo' },
  { id: 'nutrition' as const, label: 'Nutrición', note: 'Pequeños hábitos', icon: Apple, color: 'gold', value: 'Hoy empieza' },
  { id: 'hydration' as const, label: 'Hidratación', note: 'Cuida de ti', icon: Droplets, color: 'blue', value: 'Un sorbo más' },
]

function App() {
  const [active, setActive] = useState<SectionId>('home')
  const [menuOpen, setMenuOpen] = useState(false)
  const current = sections.find((section) => section.id === active) ?? sections[0]!
  const navigate = (id: SectionId) => { setActive(id); setMenuOpen(false) }

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <a className="brand" href="#inicio" onClick={(event) => { event.preventDefault(); navigate('home') }}>
        <span className="brand-mark"><Sparkles size={20} /></span><span><b>El Principito</b><small>FITNESS · NUTRICIÓN</small></span>
      </a>
      <div className="nav-caption">TU ESPACIO</div>
      <nav className="main-nav" aria-label="Navegación principal">
        {sections.map((section) => { const Icon = section.icon; return <button key={section.id} className={`nav-item ${active === section.id ? 'active' : ''}`} onClick={() => navigate(section.id)}><Icon size={18} strokeWidth={1.8} /><span>{section.label}</span>{active === section.id && <span className="nav-dot" />}</button> })}
      </nav>
      <div className="sidebar-note"><Flower2 size={20} /><p>“Lo esencial es invisible a los ojos.”</p><span>— Antoine de Saint-Exupéry</span></div>
      <div className="sidebar-footer"><span className="privacy-dot" /> Tus datos se quedan en este dispositivo</div>
    </aside>

    <main className="main-area">
      <header className="topbar"><button className="icon-button menu-button" aria-label="Abrir menú" onClick={() => setMenuOpen(!menuOpen)}><Menu size={20} /></button><div className="breadcrumb">Mi espacio <ChevronRight size={14} /> <span>{current.label}</span></div><div className="top-actions"><span className="today-label">UN DÍA A LA VEZ</span><button className="avatar" aria-label="Abrir perfil" onClick={() => navigate('profile')}>P</button></div></header>

      {active === 'health' ? <HealthModule /> : active === 'nutrition' ? <NutritionModule /> : active === 'hydration' ? <HydrationModule /> : active === 'progress' ? <Suspense fallback={<div className="page-content progress-loading">Cargando tu evolución…</div>}><ProgressModule /></Suspense> : active === 'home' ? <div className="page-content home-page">
        <section className="welcome-row"><div><div className="eyebrow"><Sun size={14} /> {current.eyebrow}</div><h1>Un pequeño paso<br /><em>cada día.</em></h1><p className="lead">Cuida de ti con calma. Tu viaje empieza aquí,<br className="desktop-break" /> a tu propio ritmo.</p><button className="primary-button" onClick={() => navigate('health')}>Preparar mi espacio <ArrowUpRight size={16} /></button></div><div className="hero-art"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-sun" /><img src="/images/portada.jpg" alt="El Principito te da la bienvenida a tu espacio de bienestar" /><div className="hero-caption"><span>✦</span> Un viaje para cuidarte</div></div></section>

        <section className="section-heading"><div><div className="eyebrow muted-eyebrow">AQUÍ COMIENZA TU CAMINO</div><h2>Tu bienestar, <em>en un solo lugar.</em></h2></div><span className="section-aside">ELIGE POR DÓNDE EMPEZAR <ArrowUpRight size={14} /></span></section>
        <section className="feature-grid">{featureCards.map((card, index) => { const Icon = card.icon; return <button key={card.id} className={`feature-card ${card.color}`} onClick={() => navigate(card.id)}><div className="card-top"><span className="card-icon"><Icon size={19} strokeWidth={1.7} /></span><span className="card-index">0{index + 1}</span></div><div><span className="card-note">{card.note}</span><h3>{card.label}</h3></div><div className="card-bottom"><span>{card.value}</span><span className="arrow-circle"><ArrowUpRight size={16} /></span></div><span className="card-decoration" /></button> })}</section>
        <section className="bottom-row"><div className="quote-card"><span className="quote-mark">“</span><p>Todos los mayores han sido primero niños.<br />Pero pocos lo recuerdan.</p><span className="quote-author">ANTOINE DE SAINT-EXUPÉRY</span><div className="quote-star">✦</div></div><div className="journey-card"><div className="journey-icon"><Leaf size={18} /></div><div><span className="card-note">TU RINCÓN PERSONAL</span><h3>Sin prisa, a tu manera.</h3><p>Este espacio crecerá contigo.<br />Empieza cuando quieras.</p></div><Moon className="journey-moon" size={32} /></div></section>
        <footer className="page-footer"><span>HECHO CON CALMA <span className="footer-star">✦</span> PARA TI</span><span>EL PRINCIPITO FITNESS <span className="footer-year">· 2026</span></span></footer>
      </div> : <ModulePage section={current} onHome={() => navigate('home')} />}
    </main>
    {menuOpen && <button className="mobile-scrim" aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} />}
  </div>
}

function ModulePage({ section, onHome }: { section: Section; onHome: () => void }) {
  const Icon = section.icon
  return <div className="page-content module-page"><div className="eyebrow"><Icon size={14} /> {section.eyebrow}</div><h1>{section.title}</h1><p className="lead">{section.description}</p><div className="module-hero"><div className="module-icon"><Icon size={26} /></div><div><span className="card-note">ESTAMOS PREPARANDO ESTE ESPACIO</span><h2>Tu próximo capítulo empieza aquí.</h2><p>La base ya está lista. Esta sección tomará forma en su fase de desarrollo.</p></div><Sparkles className="module-sparkle" size={38} /></div><button className="text-button" onClick={onHome}><ChevronRight size={16} className="back-chevron" /> Volver al inicio</button></div>
}

export default App
