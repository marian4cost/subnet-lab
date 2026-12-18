import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Check, FlaskConical, Map, Network, Router } from 'lucide-react'
import { slides } from './lessons'
import { missions, missionStatus, nextStage, readRoute } from './missions'
import { MissionChecklist, MissionMap } from './NetworkBoard'
import { Bits, StudyVisual } from './StudyVisual'
import { Lab } from './Lab'
import { Simulator } from './Simulator'
import { GuidedSimulator } from './GuidedSimulator'
import { weights } from './subnet'
import './style.css'

const storageKey = 'subnet-lab-study-v2'
const slideIds = new Set(slides.map(slide => slide.id))
function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey))
    return Array.isArray(stored?.completed)
      ? [...new Set(stored.completed.filter(id => slideIds.has(id)))]
      : []
  } catch {
    return []
  }
}

function compareIp(value, expected) {
  const input = value.trim().replace(/\s*\/\s*/g, '/')
  return input === expected
}

function initialAnswer(exercise, complete) {
  if (exercise.type === 'bits') return weights.map((_, index) => complete && index < exercise.expected)
  if (exercise.type === 'fields') return exercise.fields.map(field => complete ? field.expected : '')
  if (exercise.type === 'assign') return complete ? exercise.expected : exercise.sectors.map(() => null)
  if (exercise.type === 'choice') return complete ? exercise.expected : null
  return complete ? String(exercise.expected) : ''
}

function AllocationExercise({ exercise, value, onChange, checks }) {
  const [sector, setSector] = useState(0)

  function connect(pool) {
    const linked = value.map((choice, index) => index === sector ? pool : choice === pool ? null : choice)
    onChange(linked)
    const next = linked.findIndex(choice => choice === null)
    if (next >= 0) setSector(next)
  }

  return <div className="assignment">
    <div className="sector-list" role="group" aria-label="Setores da escola">
      {exercise.sectors.map((item, index) => <button type="button" key={item.label} aria-pressed={sector === index}
        className={checks[index] === false ? 'port-error' : ''} onClick={() => setSector(index)}>
        <span>{item.label} <small>{item.hosts} hosts</small></span>
        <strong>{value[index] === null ? 'Sem faixa' : exercise.pools[value[index]]}</strong>
      </button>)}
    </div>
    <div className="pool-list" role="group" aria-label={'Faixas para ' + exercise.sectors[sector].label}>
      {exercise.pools.map((pool, index) => {
        const owner = value.indexOf(index)
        return <button type="button" key={pool} onClick={() => connect(index)}>
          <code>{pool}</code> <small>{owner === -1 ? 'Disponível' : exercise.sectors[owner].label}</small>
        </button>
      })}
    </div>
  </div>
}

function Exercise({ exercise, complete, onComplete }) {
  const [value, setValue] = useState(() => initialAnswer(exercise, complete))
  const [feedback, setFeedback] = useState(complete ? 'correct' : null)
  const [showHint, setShowHint] = useState(false)
  const [fieldChecks, setFieldChecks] = useState([])
  const solved = feedback === 'correct'
  const hasAnswer = exercise.type === 'bits'
    || (Array.isArray(value) ? value.every(field => field !== null && String(field).trim()) : value !== null && String(value).trim() !== '')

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
    } else if (exercise.type === 'assign') {
      const checks = value.map((pool, index) => pool === exercise.expected[index])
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
    <h2 id="exercise-title">Sua vez</h2>
    <p id="exercise-question" className="exercise-question">{exercise.question}</p>
    <fieldset disabled={solved}>
      <legend className="sr-only">Sua resposta</legend>
      {exercise.type === 'bits' && <>
        <Bits selected={value} onToggle={index => change(value.map((active, bit) => bit === index ? !active : active))} />
        <p className="current-sum" aria-live="polite">Soma selecionada <strong>{weights.reduce((sum, weight, index) => sum + (value[index] ? weight : 0), 0)}</strong></p>
      </>}
      {exercise.type === 'assign' && <AllocationExercise exercise={exercise} value={value} onChange={change} checks={fieldChecks} />}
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
      {solved ? <button className="button secondary" type="button" onClick={() => { change(initialAnswer(exercise, false)); setShowHint(false) }}>Refazer ação</button> : <>
        <button className="button primary" disabled={!hasAnswer}>{exercise.type === 'assign' ? 'Validar rede' : 'Testar resposta'}</button>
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

function App() {
  const [completed, setCompleted] = useState(readProgress)
  const [hash, setHash] = useState(() => location.hash.slice(1))
  const route = readRoute(hash, completed)
  const stage = slides.find(item => item.id === route)
  const mission = stage && missions.find(item => item.id === stage.chapter)
  const missionIndex = mission && missions.indexOf(mission)
  const stageIndex = mission && mission.stages.indexOf(stage)
  const complete = stage && completed.includes(stage.id)
  const missionComplete = mission && missionStatus(mission, completed).complete
  const following = stage && mission.stages[stageIndex + 1]
  const next = nextStage(completed)

  useEffect(() => {
    function navigate() {
      setHash(location.hash.slice(1))
      window.scrollTo(0, 0)
      document.getElementById('conteudo')?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify({completed})) } catch { /* A sessão funciona sem armazenamento. */ }
  }, [completed])

  function go(id) { location.hash = id }

  function markComplete() {
    setCompleted(previous => previous.includes(stage.id) ? previous : [...previous, stage.id])
  }

  return <div className="app">
    <a className="skip-link" href="#conteudo" onClick={event => { event.preventDefault(); document.getElementById('conteudo')?.focus() }}>Ir para o conteúdo</a>
    <header className="workbench-header">
      <div className="header-inner">
        <button className="brand" type="button" onClick={() => go('mapa')} aria-label="Subnet Lab, mapa de missões">
          <span className="brand-mark"><Network size={22} /></span><strong>Subnet Lab</strong>
        </button>
        <nav aria-label="Navegação da bancada">
          <button type="button" className="header-link" aria-current={route === 'mapa' || stage ? 'page' : undefined} onClick={() => go('mapa')}><Map size={17} /> Missões</button>
          <button type="button" className="header-link" aria-current={route === 'simulador' ? 'page' : undefined} onClick={() => go('simulador')}><Router size={17} /> Simulador</button>
          <button type="button" className="header-link" aria-current={route === 'laboratorio' ? 'page' : undefined} onClick={() => go('laboratorio')}><FlaskConical size={17} /> Laboratório</button>
        </nav>
        <div className="header-progress"><progress max={slides.length} value={completed.length} aria-label="Ações concluídas" /><span>{completed.length}/{slides.length} ações</span></div>
      </div>
    </header>
    <main id="conteudo" tabIndex={-1} className="workbench">
      {route === 'mapa' && <MissionMap completed={completed} go={go} />}
      {stage && <article key={stage.id} className={'mission-page mission-' + missionIndex}>
        <div className="mission-heading">
          <button type="button" className="button text-button" onClick={() => go('mapa')}><Map size={17} /> Mapa de missões</button>
          <p className="section-label">MISSÃO {missionIndex + 1} · {mission.title}</p>
          <h1>{stage.title}</h1>
          <p className="lead">{stage.lead}</p>
        </div>
        <div className="mission-layout">
          <MissionChecklist mission={mission} completed={completed} current={stage.id} go={go} />
          <div className="mission-work">
            <div className="activity-grid">
              <StudyVisual example={stage.example} />
              <Exercise exercise={stage.exercise} complete={complete} onComplete={markComplete} />
            </div>
            <div className={'mission-result' + (complete ? ' cleared' : '')} aria-live="polite">
              <div>
                <strong>{missionComplete && !following ? mission.reward : complete ? 'Ação concluída' : 'Ação ' + (stageIndex + 1) + ' de ' + mission.stages.length}</strong>
                <p>{complete ? (missionComplete && !following ? 'Missão concluída. O mapa da escola já mostra esta alteração.' : 'A próxima ação está liberada.') : 'Valide sua resposta para avançar na missão.'}</p>
              </div>
              <button className="button primary" disabled={!complete} onClick={() => go(following?.id ?? (completed.length === slides.length ? 'mapa' : next?.id ?? 'mapa'))}>
                {following ? 'Próxima ação' : completed.length === slides.length ? 'Ver rede em operação' : 'Continuar a operação'}
              </button>
            </div>
          </div>
        </div>
      </article>}
      {route === 'simulador' && (hash === 'simulador/lista' ? <GuidedSimulator /> : <Simulator key={hash} device={hash.split('/')[1]} />)}
      {route === 'laboratorio' && <article className="lab-page">
        <p className="section-label">Prática livre</p>
        <h1>Laboratório de IPv4</h1>
        <p className="lead">Experimente outros prefixos, divida redes em blocos iguais ou acompanhe o caminho de um pacote.</p>
        <Lab />
      </article>}
    </main>
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
