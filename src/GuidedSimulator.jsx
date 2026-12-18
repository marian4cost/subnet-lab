import React, { useCallback, useEffect, useState } from 'react'
import { Check, Download, Lightbulb, Lock } from 'lucide-react'
import { exercises, exerciseLabs, gradeReport, reportFields, reportRows } from './exerciseList'
import { gradeNetwork, ping, restoreNetwork } from './networkSimulator'
import { Configuration } from './Simulator'
import { gradeWiring, pingWiring, restoreTopology, topologyModel } from './topology'
import { TopologyBuilder } from './TopologyBuilder'
import './guidedSimulator.css'

const steps = [
  {name:'Montar', hint:'Use um switch por setor. Ligue o PC ao switch e o switch à porta do roteador com o nome do setor.'},
  {name:'Configurar', hint:'Para cada LAN, conte os bits de host e descubra a faixa. Dê à porta do roteador e ao PC endereços úteis diferentes. A porta é o gateway.'},
  {name:'Testar', hint:'Escolha PCs de dois setores diferentes. A saída depende do gateway de origem, e a resposta depende do gateway do destino.'},
  {name:'Entregar', hint:'Comece pelo endereço de rede e pelo CIDR. Use o tamanho do bloco para calcular o broadcast e, então, os endpoints utilizáveis.'},
]
const storageKey = 'subnet-lab-guided-v1'
const topologyModels = Object.fromEntries(Object.entries(exerciseLabs).map(([key, lab]) => [key, topologyModel(lab)]))

function readStorage(key) {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}
function saveStorage(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)) } catch { /* A bancada continua funcional. */ }
}

function startSession(key, lab, model) {
  const stored = readStorage(storageKey + ':' + key)
  const answers = Object.fromEntries(lab.rooms.map(room => [room.id, Object.fromEntries(reportFields.map(field => {
    const value = stored?.answers?.[room.id]?.[field.key]
    return [field.key, typeof value === 'string' ? value.slice(0, 32) : '']
  }))]))
  return {
    network: restoreNetwork('montagem', stored?.network, lab),
    topology: restoreTopology(stored?.topology, model),
    step: Number.isInteger(stored?.step) ? Math.min(3, Math.max(0, stored.step)) : 0,
    answers,
    pingPassed: stored?.pingPassed === true,
    delivered: stored?.delivered === true,
  }
}

function Feedback({ outcome, guidance, select }) {
  const [show, setShow] = useState(false)
  const hint = outcome?.ok === false ? outcome.hint : guidance
  return <div className="guide-feedback" aria-live="polite">
    {outcome && <p className={'feedback ' + (outcome.ok ? 'success' : 'retry')}><strong>{outcome.title}</strong>{outcome.detail && ' ' + outcome.detail}</p>}
    {hint && <button className="button text-button" type="button" aria-expanded={show} onClick={() => setShow(!show)}>
      <Lightbulb size={17} /> {show ? 'Ocultar dica' : 'Ver dica'}
    </button>}
    {outcome?.target && !outcome.ok && select && <button className="button text-button" type="button" onClick={() => select(outcome.target)}>Abrir dispositivo</button>}
    {show && hint && <p className="feedback hint">{hint}</p>}
  </div>
}

function saveCSV(number, network, lab) {
  const header = ['Setor', ...reportFields.map(field => field.name)]
  const rows = [header, ...reportRows(network, lab)]
  const csv = rows.map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], {type:'text/csv;charset=utf-8'}))
  const link = document.createElement('a')
  link.href = url
  link.download = 'questao-' + number + '-' + lab.method + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Report({ exercise, lab, state, edit, check, outcome }) {
  return <section className="guide-report" aria-labelledby="guide-report-title">
    <div className="guide-section-head">
      <div>
        <h2 id="guide-report-title">{lab.method === 'vlsm' ? 'Ficha para entregar · questão ' : 'Ficha de treino · questão '}{exercise.id}</h2>
        <p>Registre os seis campos pedidos para cada setor. A ficha usa a rede que você montou e configurou.</p>
      </div>
      {state.delivered && <button type="button" className="button primary" onClick={() => saveCSV(exercise.id, state.network, lab)}><Download size={16} /> Baixar CSV</button>}
    </div>
    <form onSubmit={event => {event.preventDefault();check()}}>
      <div className="guide-report-grid">
        {lab.rooms.map(room => <fieldset key={room.id} className="guide-sector">
          <legend>{room.name}</legend>
          {reportFields.map((field, i) => <label className="field" key={field.key}>
            {String.fromCharCode(97 + i)}) {field.name}
            <input value={state.answers[room.id][field.key]} onChange={event => edit(room.id, field.key, event.target.value)}
              maxLength={32} aria-invalid={outcome?.room === room.id && outcome?.field === field.key || undefined}
              autoComplete="off" spellCheck={false} />
          </label>)}
        </fieldset>)}
      </div>
      <button className="button primary" type="submit">{state.delivered ? 'Conferir novamente' : 'Conferir ficha'}</button>
    </form>
    <Feedback key={outcome?.title ?? 'entrega'} outcome={outcome} guidance={steps[3].hint} />
  </section>
}

function PingForm({ lab, run, pingPassed, advance }) {
  const [source, setSource] = useState(lab.stations[0].id)
  const [target, setTarget] = useState(lab.stations.at(-1).id)
  return <form className="guide-test" onSubmit={event => {event.preventDefault();run(source,target)}}>
    <div className="guide-ping-fields">
      <div className="field">
        <label htmlFor="guide-ping-source">Origem do ping</label>
        <select id="guide-ping-source" value={source} onChange={event => setSource(event.target.value)}>
          {lab.stations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="guide-ping-target">Destino do ping</label>
        <select id="guide-ping-target" value={target} onChange={event => setTarget(event.target.value)}>
          {lab.stations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
      <button className="button secondary" type="submit">Enviar ping</button>
      <button className="button primary" type="button" disabled={!pingPassed} onClick={advance}>Abrir ficha</button>
    </div>
  </form>
}

function GuidedWorkspace({ exercise, method, recordDelivery }) {
  const variant = exercise.id + '/' + method
  const lab = exerciseLabs[variant]
  const model = topologyModels[variant]
  const [state, setState] = useState(() => startSession(variant, lab, model))
  const [selection, setSelection] = useState('porta-' + lab.rooms[0].id)
  const [outcome, setOutcome] = useState(null)
  const [packet, setPacket] = useState(null)
  const [consoleVersion, setConsoleVersion] = useState(0)
  const { step, network, topology } = state
  const device = selection.startsWith('porta-') ? 'router' : selection
  const configuredDevice = Object.hasOwn(topology.positions, device) && model.partById[device]?.kind !== 'switch'

  useEffect(() => { saveStorage(storageKey + ':' + variant, state) }, [variant, state])
  useEffect(() => {
    if (method === 'vlsm') recordDelivery(exercise.id, state.delivered)
  }, [method, exercise.id, state.delivered, recordDelivery])

  function show(value) {
    setOutcome(value)
    setConsoleVersion(previous => previous + 1)
  }

  function updateTopology(next, structural) {
    setState(previous => ({
      ...previous, topology:next, step:structural ? 0 : previous.step,
      pingPassed:!structural && previous.pingPassed, delivered:!structural && previous.delivered,
    }))
    if (structural) { show(null); setPacket(null) }
  }

  function apply(group,id,draft) {
    setState(previous => ({
      ...previous, step:Math.min(previous.step, 1), pingPassed:false, delivered:false,
      network:{...previous.network,[group]:{...previous.network[group],[id]:draft}},
    }))
    show(null)
    setPacket(null)
  }

  function advance() {
    if (step === 0) {
      const result = gradeWiring(topology, model)
      if (!result.ok) return show(result)
      show({ok:true,title:'Cabeamento conferido. Configure as interfaces.'})
    } else if (step === 1) {
      const result = gradeNetwork(network, lab)
      if (!result.ok) return show(result)
      show({ok:true,title:'Configuração conferida. Envie um ping entre dois setores.'})
    } else {
      if (!state.pingPassed) return
      show(null)
    }
    setState(previous => ({...previous,step:Math.min(previous.step + 1,3)}))
  }

  function run(sourceId, targetId) {
    const path = pingWiring(topology, sourceId, targetId, model)
    const output = path?.ok === false ? path : ping(network,sourceId,targetId,lab)
    setState(previous => ({...previous,pingPassed:output.ok}))
    show(output)
    setPacket(output.ok ? {
      id:consoleVersion + 1, cables:path?.cables ?? [], mode:output.mode,
      source:lab.stations.find(item => item.id === sourceId),
      target:lab.stations.find(item => item.id === targetId),
    } : null)
  }

  function edit(room, field, value) {
    setState(previous => ({...previous,delivered:false,answers:{...previous.answers,[room]:{...previous.answers[room],[field]:value}}}))
    if (outcome) show(null)
  }

  function checkReport() {
    const checked = gradeReport(network,lab,state.answers)
    setState(previous => ({...previous,delivered:checked.ok}))
    show(checked.ok ? {ok:true,title:method === 'vlsm' ? 'Ficha conferida. Sua entrega está pronta.' : 'Ficha de treino FLSM conferida.'} : checked)
  }

  return <>
    <section className="guide-brief">
      <div>
        <p className="section-label">QUESTÃO {exercise.id} · {method === 'vlsm' ? 'VLSM DA LISTA' : 'TREINO FLSM'}</p>
        <h2>{exercise.title}</h2>
        <p><code>{lab.block}/{lab.prefix}</code> · {method === 'vlsm' ? 'Use o menor bloco que atende a cada setor.' : 'Use a mesma máscara em todos os setores. A maior demanda determina o menor bloco comum.'}</p>
        <p className="guide-note">A bancada representa cada setor com um PC e a porta do roteador. Dimensione pelas demandas do enunciado. {exercise.id === '3' && 'Na Gerência, o PC e a porta do roteador usam os dois endereços úteis do menor bloco convencional.'}</p>
      </div>
      <ul className="guide-hosts">{lab.rooms.map(room => <li key={room.id}><span>{room.name}</span><strong>{room.demand} hosts</strong></li>)}</ul>
    </section>
    <ol className="guide-steps" aria-label="Etapas da bancada">
      {steps.map((item,i) => <li key={item.name} aria-current={i === step ? 'step' : undefined}>
        {i < step || (i === 3 && state.delivered) ? <Check size={18} /> : i > step ? <Lock size={16} /> : <strong>{i+1}</strong>}
        {item.name}
      </li>)}
    </ol>
    {step === 3 ? <Report exercise={exercise} lab={lab} state={state} edit={edit} check={checkReport} outcome={outcome} />
      : <>
        <div className="sim-workspace">
          <TopologyBuilder topology={topology} update={updateTopology} select={setSelection} selected={selection} packet={packet} model={model} />
          {step > 0 && configuredDevice
            ? <Configuration key={selection} selected={selection} select={setSelection} network={network} apply={apply} lab={lab} guided />
            : <section className="sim-config builder-inspector" aria-label="Configuração das interfaces">
              <div className="sim-panel-head"><h2>Configuração das interfaces</h2></div>
              <p>{step === 0 ? 'Conclua o cabeamento para liberar a configuração do roteador e dos PCs.'
                : 'Selecione o roteador ou um PC que está no mapa para configurar a interface.'}</p>
            </section>}
        </div>
        <section className="guide-action">
          {step === 2 ? <PingForm lab={lab} run={run} pingPassed={state.pingPassed} advance={advance} />
            : <button className="button primary" type="button" onClick={advance}>{step === 0 ? 'Conferir cabeamento' : 'Conferir configuração'}</button>}
          <Feedback key={consoleVersion} outcome={outcome} guidance={steps[step].hint} select={setSelection} />
        </section>
      </>}
    {step === 3 && <button className="button secondary guide-edit" type="button" onClick={() => {show(null);setState(previous => ({...previous,step:1}))}}>Revisar a configuração da rede</button>}
  </>
}

export function GuidedSimulator() {
  const saved = readStorage(storageKey)
  const [number, setNumber] = useState(exercises.some(exercise => exercise.id === saved?.number) ? saved.number : '1')
  const [method, setMethod] = useState(saved?.method === 'flsm' ? 'flsm' : 'vlsm')
  const exercise = exercises.find(item => item.id === number)
  const [deliveredIds, setDeliveredIds] = useState(() => exercises.filter(item => readStorage(storageKey + ':' + item.id + '/vlsm')?.delivered).map(item => item.id))

  useEffect(() => {saveStorage(storageKey,{number,method})},[number,method])
  const recordDelivery = useCallback((id, delivered) => {
    setDeliveredIds(previous => {
      const recorded = previous.includes(id)
      if (recorded === delivered) return previous
      return delivered ? [...previous,id] : previous.filter(item => item !== id)
    })
  }, [])

  return <article className="sim-page guided-page">
    <header className="sim-heading">
      <div><h1>Lista guiada</h1><p className="lead">Monte, configure e teste a rede antes de preencher a ficha. Os três enunciados originais são de VLSM. O modo FLSM serve para comparar com as mesmas demandas.</p></div>
      <div className="sim-score"><strong>{deliveredIds.length}/3</strong><span>fichas VLSM prontas</span></div>
    </header>
    <nav className="sim-challenges" aria-label="Áreas do simulador">
      <a href="#simulador/montagem" className="button secondary">Bancada da escola</a>
      <a href="#simulador" className="button secondary">Simulador livre</a>
    </nav>
    <div className="guide-picker">
      <div className="field"><label htmlFor="guide-exercise">Questão da lista</label>
        <select id="guide-exercise" value={number} onChange={event => setNumber(event.target.value)}>
          {exercises.map(item => <option key={item.id} value={item.id}>Questão {item.id} · {item.title}</option>)}
        </select>
      </div>
      <div className="sim-challenges" role="group" aria-label="Método">
        {['vlsm','flsm'].map(value => <button className="button secondary" type="button" key={value} aria-pressed={method===value} onClick={() => setMethod(value)}>{value === 'vlsm' ? 'VLSM da lista' : 'Treino FLSM'}</button>)}
      </div>
    </div>
    <GuidedWorkspace key={number + '/' + method} exercise={exercise} method={method} recordDelivery={recordDelivery} />
  </article>
}
