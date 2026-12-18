import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Check, FlaskConical, List } from 'lucide-react'
import { chapters, slides } from './lessons'
import { Bits, StudyVisual } from './StudyVisual'
import { Lab } from './Lab'
import { weights } from './subnet'
import './style.css'

const storageKey = 'subnet-lab-study-v2'
const slideIds = new Set(slides.map(slide => slide.id))
const aliases = { bits: 'ipv4', blocos: 'capacidade', projeto: 'demanda', desafios: 'projeto-final' }
const first = slides[0].id

function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey))
    return {
      completed: Array.isArray(stored?.completed) ? stored.completed.filter(id => slideIds.has(id)) : [],
      last: slideIds.has(stored?.last) ? stored.last : first,
    }
  } catch {
    return { completed: [], last: first }
  }
}

function readRoute(last) {
  const hash = location.hash.slice(1)
  if (hash === 'sumario' || hash === 'laboratorio') return hash
  return Object.hasOwn(aliases, hash) ? aliases[hash] : slideIds.has(hash) ? hash : last
}

function compareIp(value, expected) {
  const input = value.trim().replace(/\s*\/\s*/g, '/')
  return input === expected
}

function initialAnswer(exercise, complete) {
  if (exercise.type === 'bits') return weights.map((_, index) => complete && index < exercise.expected)
  if (exercise.type === 'fields') return exercise.fields.map(field => complete ? field.expected : '')
  if (exercise.type === 'choice') return complete ? exercise.expected : null
  return complete ? String(exercise.expected) : ''
}

function Exercise({ exercise, complete, onComplete }) {
  const [value, setValue] = useState(() => initialAnswer(exercise, complete))
  const [feedback, setFeedback] = useState(complete ? 'correct' : null)
  const [showHint, setShowHint] = useState(false)
  const [fieldChecks, setFieldChecks] = useState([])
  const solved = feedback === 'correct'
  const hasAnswer = exercise.type === 'bits' || (exercise.type === 'fields' ? value.every(field => field.trim()) : value !== null && String(value).trim() !== '')

  function change(next) {
    setValue(next)
    setFeedback(null)
    setFieldChecks([])
  }

  function verify(event) {
    event.preventDefault()
    if (!hasAnswer || solved) return
    let correct
    if (exercise.type === 'bits') {
      correct = value.every((active, index) => active === (index < exercise.expected))
    } else if (exercise.type === 'fields') {
      const checks = exercise.fields.map((field, index) => compareIp(value[index], field.expected))
      setFieldChecks(checks)
      correct = checks.every(Boolean)
    } else if (exercise.type === 'choice') {
      correct = value === exercise.expected
    } else if (exercise.type === 'number') {
      correct = /^\d+$/.test(value.trim()) && Number(value) === exercise.expected
    } else {
      correct = compareIp(value, exercise.expected)
    }
    setFeedback(correct ? 'correct' : 'retry')
    if (correct) onComplete()
  }

  return <form className="exercise" onSubmit={verify} aria-labelledby="exercise-title">
    <h2 id="exercise-title">Exercício da etapa</h2>
    <p id="exercise-question" className="exercise-question">{exercise.question}</p>
    <fieldset disabled={solved}>
      <legend className="sr-only">Sua resposta</legend>
      {exercise.type === 'bits' && <>
        <Bits selected={value} onToggle={index => change(value.map((active, bit) => bit === index ? !active : active))} />
        <p className="current-sum" aria-live="polite">Soma selecionada <strong>{weights.reduce((sum, weight, index) => sum + (value[index] ? weight : 0), 0)}</strong></p>
      </>}
      {exercise.type === 'choice' && <div className="choices">{exercise.choices.map((choice, index) => <label key={choice}>
        <input type="radio" name="answer" checked={value === index} onChange={() => change(index)} />{choice}
      </label>)}</div>}
      {exercise.type === 'fields' && <div className="answer-fields">{exercise.fields.map((field, index) => (
        <div className="field" key={field.label}>
          <label htmlFor={'answer-' + index}>{field.label}</label>
          <input id={'answer-' + index} autoComplete="off" spellCheck={false} value={value[index]}
            aria-invalid={fieldChecks[index] === false || undefined}
            aria-describedby={fieldChecks.length > 0 ? 'result-' + index : undefined}
            onChange={event => change(value.map((current, i) => i === index ? event.target.value : current))} />
          {fieldChecks.length > 0 && <small id={'result-' + index} className={fieldChecks[index] ? 'right-field' : 'wrong-field'}>{fieldChecks[index] ? 'Correto' : 'Revise este campo'}</small>}
        </div>
      ))}</div>}
      {['number', 'ip'].includes(exercise.type) && <label className="field">
        Sua resposta
        <input autoComplete="off" spellCheck={false} inputMode={exercise.type === 'number' ? 'numeric' : 'text'}
          value={value} onChange={event => change(event.target.value)} aria-describedby="exercise-question" aria-invalid={feedback === 'retry' || undefined} />
      </label>}
    </fieldset>
    <div className="exercise-actions">
      {solved ? <button className="button secondary" type="button" onClick={() => { change(initialAnswer(exercise, false)); setShowHint(false) }}>Refazer exercício</button> : <>
        <button className="button primary" disabled={!hasAnswer}>Conferir</button>
        <button className="button text-button" type="button" aria-expanded={showHint} onClick={() => setShowHint(!showHint)}>{showHint ? 'Ocultar dica' : 'Ver dica'}</button>
      </>}
    </div>
    <div aria-live="polite">
      {feedback === 'retry' && <p className="feedback retry"><strong>Revise e tente de novo.</strong> {exercise.hint}</p>}
      {showHint && !feedback && <p className="feedback hint">{exercise.hint}</p>}
      {solved && <p className="feedback success"><strong><Check size={17} /> Correto.</strong> {exercise.success}</p>}
    </div>
  </form>
}

function DeckMap({ completed, go }) {
  return <article className="deck-page" aria-labelledby="map-title">
    <div className="slide-topic">Redes de computadores</div>
    <h1 id="map-title">Sumário da aula</h1>
    <p className="lead">Escolha uma etapa para estudar ou revisar. As etapas concluídas têm um visto.</p>
    <div className="chapter-list">
      {chapters.map((chapter, index) => <section key={chapter.id} className="chapter">
        <h2>{index + 1}. {chapter.title}</h2>
        <ul>{slides.filter(slide => slide.chapter === chapter.id).map(slide => (
          <li key={slide.id}><button className="map-link" onClick={() => go(slide.id)}>{slide.title}{completed.includes(slide.id) && <span aria-label="Concluída"><Check size={17} /></span>}</button></li>
        ))}</ul>
      </section>)}
    </div>
  </article>
}

function App() {
  const [progress, setProgress] = useState(readProgress)
  const [route, setRoute] = useState(() => readRoute(progress.last))
  const slideIndex = slides.findIndex(slide => slide.id === route)
  const slide = slides[slideIndex]
  const chapter = slide && chapters.find(section => section.id === slide.chapter)
  const complete = slide && progress.completed.includes(slide.id)
  const count = progress.completed.length
  const completionPercent = Math.round(100 * count / slides.length)

  useEffect(() => {
    function navigate() {
      const current = readRoute(readProgress().last)
      setRoute(current)
      if (slideIds.has(current)) setProgress(previous => ({ ...previous, last: current }))
      window.scrollTo(0, 0)
      document.getElementById('conteudo')?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(progress)) } catch { /* A sessão funciona sem armazenamento. */ }
  }, [progress])

  useEffect(() => {
    function navigateWithKeys(event) {
      if (event.target.closest('input, select, button, textarea, a, [contenteditable]') ||
          event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return
      const offset = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      if (offset && slide && slides[slideIndex + offset]) {
        event.preventDefault()
        location.hash = slides[slideIndex + offset].id
      }
    }
    window.addEventListener('keydown', navigateWithKeys)
    return () => window.removeEventListener('keydown', navigateWithKeys)
  }, [slide, slideIndex])

  function go(id) {
    location.hash = id
  }

  function markComplete() {
    setProgress(previous => previous.completed.includes(slide.id) ? previous : ({
      ...previous, completed: [...previous.completed, slide.id],
    }))
  }

  return <div className="app">
    <a className="skip-link" href="#conteudo" onClick={event => { event.preventDefault(); document.getElementById('conteudo')?.focus() }}>Ir para o slide</a>
    <header className="study-toolbar">
      <div className="toolbar-brand">
        <button className="button syllabus" onClick={() => go('sumario')} aria-current={route === 'sumario' ? 'page' : undefined}><List size={17} /> Sumário</button>
        <div><strong>Subnet Lab</strong><span>Máscaras e sub-redes IPv4</span></div>
      </div>
      <div className="toolbar-controls">
        <button className="button lab-link" onClick={() => go('laboratorio')} aria-current={route === 'laboratorio' ? 'page' : undefined}><FlaskConical size={17} /> Laboratório</button>
        <div className="progress-meter"><span>{completionPercent}% concluído</span><progress max={slides.length} value={count} aria-label="Exercícios concluídos" /></div>
        <div className="stage-picker">
          <label htmlFor="stage-select">Etapa</label>
          <select id="stage-select" value={slide?.id ?? ''} onChange={event => go(event.target.value)}>
            {!slide && <option value="" disabled>Escolha uma etapa</option>}
            {chapters.map(section => <optgroup key={section.id} label={section.title}>
              {slides.map((item, index) => item.chapter === section.id && <option key={item.id} value={item.id}>{index + 1}. {item.title}</option>)}
            </optgroup>)}
          </select>
        </div>
      </div>
    </header>
    <main id="conteudo" tabIndex={-1} className="deck">
      {slide && <article key={slide.id} className="deck-page slide" aria-label={'Etapa ' + (slideIndex + 1) + ' de ' + slides.length}>
        <div className="slide-topic">{chapter.title}</div>
        <h1>{slide.title}</h1>
        <p className="lead">{slide.lead}</p>
        <div className="slide-body">
          <StudyVisual example={slide.example} />
          <Exercise exercise={slide.exercise} complete={complete} onComplete={markComplete} />
        </div>
        {count === slides.length && <p className="feedback success completion"><Check size={18} /> Você concluiu as {slides.length} etapas. Use o sumário para revisar qualquer cálculo.</p>}
      </article>}
      {route === 'sumario' && <DeckMap completed={progress.completed} go={go} />}
      {route === 'laboratorio' && <article className="deck-page">
        <div className="slide-topic">Prática livre</div>
        <h1>Laboratório de IPv4</h1>
        <p className="lead">Teste suas próprias máscaras, divida uma rede em blocos iguais ou compare o caminho de um pacote.</p>
        <Lab />
      </article>}
    </main>
    <footer className="study-footer">
      <div className="footer-progress">
        <span>{slide ? 'Etapa ' + (slideIndex + 1) + ' de ' + slides.length : count + ' de ' + slides.length + ' etapas concluídas'}</span>
        {complete && <span className="completed-label"><Check size={16} /> Concluída</span>}
      </div>
      <nav aria-label="Ações de estudo">
        {slide ? <>
          <button className="button secondary" disabled={slideIndex === 0} onClick={() => go(slides[slideIndex - 1].id)}>Anterior</button>
          <button className="button primary" onClick={() => go(slides[slideIndex + 1]?.id ?? 'sumario')}>{slideIndex < slides.length - 1 ? 'Próxima etapa' : 'Ver sumário'}</button>
        </> : <button className="button primary" onClick={() => go(progress.last)}>Voltar à aula</button>}
      </nav>
    </footer>
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
