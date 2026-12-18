import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight, BookOpen, Check, CircleHelp, Cpu, FlaskConical, GraduationCap,
  House, Layers3, Menu, Network, Router, Server, Target, X, Zap,
} from 'lucide-react'
import { lessons, practiceQuestions } from './lessons'
import { Lab } from './Lab'
import './style.css'

const icons = [Cpu, Layers3, Network]
const storageKey = 'subnet-lab-progress-v1'
const blank = { completed: [], solved: [] }
const pages = new Set(['inicio', 'laboratorio', 'desafios', ...lessons.map(lesson => lesson.id)])

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    return {
      completed: lessons.map(lesson => lesson.id).filter(id => saved?.completed?.includes(id)),
      solved: practiceQuestions.map(question => question.id).filter(id => saved?.solved?.includes(id)),
    }
  } catch {
    return blank
  }
}

function currentPage() {
  const hash = location.hash.slice(1)
  return pages.has(hash) ? hash : 'inicio'
}

function Quiz({ question, onCorrect }) {
  const [choice, setChoice] = useState(null)
  const [checked, setChecked] = useState(false)
  const correct = checked && choice === question.correct

  function verify() {
    if (choice === null) return
    setChecked(true)
    if (choice === question.correct) onCorrect()
  }

  return <div className="quiz">
    <h3>{question.text}</h3>
    <fieldset disabled={correct}>
      <legend className="sr-only">Escolha uma resposta</legend>
      {question.choices.map((answer, index) => <label key={answer} className={'answer' + (choice === index ? ' selected' : '')}>
        <input type="radio" name="answer" checked={choice === index} onChange={() => { setChoice(index); setChecked(false) }} />
        {answer}
      </label>)}
    </fieldset>
    <div aria-live="polite">
      {checked && <p className={correct ? 'feedback success' : 'feedback retry'}>
        <strong>{correct ? 'Resposta certa.' : 'Tente de novo.'}</strong> {question.explanation}
      </p>}
    </div>
    {!correct && <button className="button primary" disabled={choice === null} onClick={verify}>Conferir resposta</button>}
  </div>
}

function Sidebar({ page, completed, open, close }) {
  const nav = (id, label, Icon) => <a className={'nav-item' + (page === id ? ' active' : '')}
    aria-current={page === id ? 'page' : undefined} href={'#' + id} onClick={close}>
    <Icon size={19} /> <span>{label}</span>
  </a>

  return <>
    {open && <button className="nav-backdrop" aria-label="Fechar navegação" onClick={close} />}
    <aside className={'sidebar' + (open ? ' opened' : '')}>
      <a href="#inicio" className="brand" onClick={close}><span className="brand-icon"><Network size={22} /></span><span>Subnet<span className="brand-accent">Lab</span></span></a>
      <nav aria-label="Navegação do curso">
        {nav('inicio', 'Visão geral', House)}
        <p className="nav-label">TRILHA DE APRENDIZADO</p>
        {lessons.map((lesson, index) => <a key={lesson.id} href={'#' + lesson.id}
          className={'nav-item' + (page === lesson.id ? ' active' : '')} onClick={close}
          aria-current={page === lesson.id ? 'page' : undefined}>
          <span className={'unit-index ' + lesson.color}>{completed.includes(lesson.id) ? <Check size={13} /> : '0' + (index + 1)}</span>
          <span>{lesson.short}</span>
        </a>)}
        <p className="nav-label">PRÁTICA</p>
        {nav('laboratorio', 'Laboratório', FlaskConical)}
        {nav('desafios', 'Desafios', Target)}
      </nav>
      <div className="progress-card">
        <div className="progress-title"><GraduationCap size={18} /> Progresso da trilha</div>
        <progress max={lessons.length} value={completed.length} aria-label="Progresso da trilha" />
        <small>{completed.length} de {lessons.length} lições concluídas</small>
      </div>
    </aside>
  </>
}

function Circuit() {
  return <div className="circuit" aria-hidden="true">
    <div className="circuit-orbit orbit-outer" /><div className="circuit-orbit orbit-inner" />
    <div className="connection conn-one" /><div className="connection conn-two" /><div className="connection conn-three" />
    <div className="circuit-node node-one"><Server size={19} /></div>
    <div className="circuit-node node-two"><Cpu size={19} /></div>
    <div className="circuit-node node-three"><Router size={19} /></div>
    <div className="circuit-core"><Network size={34} /></div>
    <div className="circuit-label ip-label">192.168.0.0</div><div className="circuit-label prefix-label">/26</div>
    <div className="circuit-label binary-label">11000000</div>
  </div>
}

function Home({ completed }) {
  const next = lessons.find(lesson => !completed.includes(lesson.id))
  return <>
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow"><Zap size={15} /> CURSO INTERATIVO DE IPV4</span>
        <h1>Domine o cálculo<br className="hero-break" /> de <em>sub-redes.</em></h1>
        <p>Transforme bits em máscaras, encontre blocos de endereços e teste suas decisões no laboratório.</p>
        <div className="hero-actions">
          <a className="button primary" href={'#' + (next?.id ?? 'desafios')}>{completed.length === 0 ? 'Começar trilha' : next ? 'Continuar trilha' : 'Praticar desafios'}</a>
          <a className="button secondary" href="#laboratorio"><FlaskConical size={17} /> Abrir laboratório</a>
        </div>
      </div>
      <Circuit />
    </section>
    <section className="section-block">
      <div className="section-intro"><div><h2>Trilha de aprendizado</h2><p>Três lições para ir dos bits ao planejamento de redes.</p></div></div>
      <div className="lesson-grid">
        {lessons.map((lesson, index) => {
          const Icon = icons[index]
          return <a href={'#' + lesson.id} className={'lesson-card ' + lesson.color} key={lesson.id}>
            <div className="lesson-card-top"><div className="lesson-icon"><Icon size={24} /></div><span className="xp-tag">{completed.includes(lesson.id) ? 'Concluída' : '+' + lesson.xp + ' XP'}</span></div>
            <h3>{lesson.title}</h3>
            <p>{lesson.description}</p>
            <span className="card-action">{completed.includes(lesson.id) ? 'Revisar lição' : 'Estudar lição'} <ArrowRight size={17} /></span>
          </a>
        })}
      </div>
    </section>
    <section className="section-block">
      <div className="section-intro"><div><h2>Experimente no laboratório</h2><p>Mova o prefixo e veja a máscara mudar bit a bit.</p></div></div>
      <Lab compact />
    </section>
  </>
}

function Lesson({ lesson, complete, onCorrect }) {
  const index = lessons.indexOf(lesson)
  const next = lessons[index + 1]?.id ?? 'desafios'

  return <article>
    <div className="page-heading">
      <span className="eyebrow"><BookOpen size={16} /> LIÇÃO {index + 1} DE {lessons.length}</span>
      <h1>{lesson.title}</h1>
      <p>{lesson.description}</p>
    </div>
    <ol className="steps">
      {lesson.steps.map(([heading, body], i) => <li key={heading}>
        <span className="step-number">{i + 1}</span>
        <div><h2>{heading}</h2><p>{body}</p></div>
      </li>)}
    </ol>
    <section className="panel lesson-quiz">
      <h2>Teste seu entendimento</h2>
      <Quiz key={lesson.id} question={lesson.question} onCorrect={onCorrect} />
      {complete && <div className="next-row">
        <span className="earned"><Check size={18} /> Lição concluída · +{lesson.xp} XP</span>
        <a href={'#' + next} className="button secondary">{index < lessons.length - 1 ? 'Próxima lição' : 'Ir aos desafios'}</a>
      </div>}
    </section>
  </article>
}

function Challenges({ solved, onCorrect }) {
  const [index, setIndex] = useState(() => {
    const first = practiceQuestions.findIndex(question => !solved.includes(question.id))
    return first < 0 ? 0 : first
  })
  const question = practiceQuestions[index]

  return <article>
    <div className="page-heading">
      <span className="eyebrow"><Target size={16} /> PRÁTICA</span>
      <h1>Desafios de sub-redes</h1>
      <p>Resolva os casos no papel. Cada resposta certa rende 25 XP na primeira vez.</p>
    </div>
    <section className="panel">
      <div className="challenge-head"><strong>Questão {index + 1} de {practiceQuestions.length}</strong><span className="earned">{solved.length} resolvidas</span></div>
      <progress max={practiceQuestions.length} value={solved.length} aria-label="Questões resolvidas" />
      <Quiz key={question.id} question={question} onCorrect={() => onCorrect(question.id)} />
      <div className="next-row">
        <button className="button secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}>Questão anterior</button>
        <button className="button secondary" disabled={index === practiceQuestions.length - 1} onClick={() => setIndex(index + 1)}>Próxima questão</button>
      </div>
    </section>
    {solved.length === practiceQuestions.length && <p className="feedback success"><Check size={18} /> Você resolveu todos os desafios e ganhou 150 XP.</p>}
  </article>
}

function App() {
  const [page, setPage] = useState(currentPage)
  const [progress, setProgress] = useState(readProgress)
  const [navOpen, setNavOpen] = useState(false)
  const selectedLesson = lessons.find(lesson => lesson.id === page)
  const xp = lessons.filter(lesson => progress.completed.includes(lesson.id)).reduce((sum, lesson) => sum + lesson.xp, 0) + progress.solved.length * 25
  const title = selectedLesson?.short ?? {inicio: 'Visão geral', laboratorio: 'Laboratório', desafios: 'Desafios'}[page]

  useEffect(() => {
    function navigate() {
      setPage(currentPage())
      setNavOpen(false)
      window.scrollTo(0, 0)
      document.getElementById('conteudo')?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(progress)) } catch { /* A sessão continua sem armazenamento. */ }
  }, [progress])

  useEffect(() => {
    if (!navOpen) return
    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setNavOpen(false)
        document.getElementById('mobile-nav-toggle')?.focus()
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [navOpen])

  function award(type, id) {
    setProgress(previous => previous[type].includes(id) ? previous : {...previous, [type]: [...previous[type], id]})
  }

  return <div className="app">
    <a className="skip-link" href="#conteudo" onClick={event => { event.preventDefault(); document.getElementById("conteudo")?.focus() }}>Ir para o conteúdo</a>
    <Sidebar page={page} completed={progress.completed} open={navOpen} close={() => setNavOpen(false)} />
    <div className="workspace">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="crumb">
            <button id="mobile-nav-toggle" className="icon-button mobile-menu" type="button" aria-label={navOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}>{navOpen ? <X /> : <Menu />}</button>
            <span className="crumb-root">Curso</span><span className="crumb-divider">/</span><strong>{title}</strong>
          </div>
          <div className="top-xp" aria-live="polite"><Zap size={18} /> <strong>{xp} XP</strong></div>
        </div>
      </header>
      <main id="conteudo" tabIndex={-1} className="main">
        {page === 'inicio' && <Home completed={progress.completed} />}
        {page === 'laboratorio' && <><div className="page-heading"><span className="eyebrow"><FlaskConical size={16} /> SIMULAÇÕES</span><h1>Laboratório de IPv4</h1><p>Experimente o cálculo, planeje divisões e acompanhe a decisão de encaminhamento.</p></div><Lab /></>}
        {selectedLesson && <Lesson key={page} lesson={selectedLesson} complete={progress.completed.includes(page)} onCorrect={() => award('completed', page)} />}
        {page === 'desafios' && <Challenges solved={progress.solved} onCorrect={id => award('solved', id)} />}
        <footer><CircleHelp size={16} /><span>Método de cálculo inspirado na <a href="https://www.aluracursos.com/blog/como-calcular-mascaras-de-subred-de-forma-simple" target="_blank" rel="noreferrer">aula de sub-redes da Alura</a>.</span></footer>
      </main>
    </div>
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
