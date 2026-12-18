import React, { useEffect, useState } from 'react'
import { Activity, Check, CircleAlert, EthernetPort, Laptop, Lightbulb, Router } from 'lucide-react'
import {
  challenges, defaultLab, gradeNetwork, ping, readPort, readStation, restoreNetwork, rooms, stations,
} from './networkSimulator'
import { TopologyBuilder } from './TopologyBuilder'
import { gradeWiring, partById, pingWiring, restoreTopology } from './topology'
import './simulator.css'

const storageKey = 'subnet-lab-network-v1'

function readSavedState() {
  let saved
  try { saved = JSON.parse(localStorage.getItem(storageKey)) } catch { /* Use os exercícios iniciais. */ }
  return saved
}

function loadNetworks() {
  const saved = readSavedState()
  return Object.fromEntries(challenges.map(({id}) => [id, {
    network: restoreNetwork(id, saved?.[id]?.network),
    topology: id === 'montagem' ? restoreTopology(saved?.[id]?.topology) : null,
    validated: saved?.[id]?.validated === true
      && (id !== 'montagem' || gradeWiring(restoreTopology(saved?.[id]?.topology)).ok),
  }]))
}

function loadChallenge() {
  const active = readSavedState()?.active
  return challenges.some(item => item.id === active) ? active : challenges[0].id
}

function selectedDevice(requested) {
  if (rooms.some(room => room.id === requested)) return requested + '-a'
  if (stations.some(station => station.id === requested)) return requested
  if (rooms.some(room => 'porta-' + room.id === requested)) return requested
  return 'porta-lab'
}

function Topology({ selected, select, network, packet, validated }) {
  const activeRooms = packet ? [packet.source.room, packet.target.room] : []
  const passingRouter = packet?.mode === 'router'
  const roomClass = room => activeRooms.includes(room.id) ? ' lit' : ''
  const allRooms = rooms.every(room => network.ports[room.id].ip.trim())
  return <section className="sim-topology" aria-labelledby="sim-map-title">
    <div className="sim-panel-head">
      <h2 id="sim-map-title">Topologia da escola</h2><code>192.168.40.0/24</code>
    </div>
    <div className="sim-diagram">
      <button type="button" className={'sim-node sim-router' + (selected.startsWith('porta-') ? ' selected' : '') + (passingRouter ? ' lit' : '')}
        aria-pressed={selected.startsWith('porta-')} onClick={() => select(selected.startsWith('porta-') ? selected : 'porta-lab')}>
        <Router size={25} aria-hidden="true" /><strong>Roteador</strong><small>{allRooms ? '3 portas com IP' : '3 portas de LAN'}</small>
      </button>
      <div className={'sim-cables' + (passingRouter ? ' transmitting' : '')} aria-hidden="true" key={packet?.id ?? 'idle'}>
        {rooms.map(room => <span key={room.id} className={passingRouter
          ? (packet.source.room === room.id ? 'lit outbound' : packet.target.room === room.id ? 'lit inbound' : '')
          : ''} />)}
      </div>
      <div className="sim-room-grid">
        {rooms.map(room => <div className={'sim-room' + roomClass(room)} key={room.id}>
          <button type="button" className={'sim-room-title' + (selected.startsWith(room.id + '-') ? ' selected' : '')}
            onClick={() => select(room.id + '-a')} aria-label={'Abrir sala ' + room.name}>{room.name}</button>
          <div className="sim-station-grid">
            {stations.filter(station => station.room === room.id).map(station => (
              <button key={station.id} type="button" aria-pressed={selected === station.id} aria-label={'Configurar ' + station.name}
                onClick={() => select(station.id)} className="sim-pc">
                <Laptop size={21} aria-hidden="true" /><span>{station.name.split(' · ')[1]}</span>
              </button>
            ))}
          </div>
          <small>{room.demand} interfaces</small>
        </div>)}
      </div>
    </div>
    <p className="sim-map-note">{packet ? (
      <><Activity size={17} /> {packet.mode === 'router' ? 'Trajeto pelo roteador' : 'Trajeto direto na sala'} · {packet.source.name} → {packet.target.name}</>
    ) : <><EthernetPort size={17} /> {validated ? 'Topologia validada. Você ainda pode fazer novos testes.' : 'Clique no roteador ou em uma sala para começar a configurar.'}</>}</p>
  </section>
}

export function Configuration({ selected, select, network, apply, lab = defaultLab, guided = false }) {
  const {rooms, stations} = lab
  const isPort = selected.startsWith('porta-')
  const id = isPort ? selected.slice(6) : selected
  const room = isPort ? rooms.find(item => item.id === id) : null
  const station = !isPort ? stations.find(item => item.id === id) : null
  const group = isPort ? 'ports' : 'hosts'
  const current = network[group][id]
  const [draft, setDraft] = useState(current)
  const [seen, setSeen] = useState(false)
  const port = isPort ? readPort(network, room) : readStation(network, station)
  const dirty = Object.keys(draft).some(field => draft[field] !== current[field])

  function save(event) {
    event.preventDefault()
    apply(group, id, draft)
    setSeen(true)
  }

  return <section className="sim-config" id="sim-config" aria-labelledby="sim-config-title">
    <div className="sim-panel-head">
      <h2 id="sim-config-title">{isPort ? 'Portas do roteador' : station.name}</h2>
      {isPort ? <Router size={20} aria-hidden="true" /> : <Laptop size={20} aria-hidden="true" />}
    </div>
    <div className="sim-config-body">
      {isPort && <div className="field">
        <label htmlFor="sim-port-select">Porta ligada à sala</label>
        <select id="sim-port-select" value={selected} onChange={event => select(event.target.value)}>
          {rooms.map((entry, index) => <option key={entry.id} value={'porta-' + entry.id}>LAN {index + 1} · {entry.name}</option>)}
        </select>
      </div>}
      {!isPort && <p className="sim-config-context">LAN da sala {rooms.find(entry => entry.id === station.room).name}</p>}
      <form className="sim-fields" onSubmit={save}>
        <label className="field">Endereço IPv4<input type="text" value={draft.ip} placeholder={guided ? 'IP utilizável do bloco' : 'Ex.: 192.168.40.10'}
          autoComplete="off" spellCheck={false} maxLength={32} onChange={event => setDraft({...draft, ip: event.target.value})} /></label>
        <label className="field">Máscara ou prefixo<input type="text" value={draft.mask} placeholder={guided ? '/prefixo ou máscara decimal' : 'Ex.: /25 ou 255.255.255.128'}
          autoComplete="off" spellCheck={false} maxLength={32} onChange={event => setDraft({...draft, mask: event.target.value})} /></label>
        {!isPort && <label className="field">Gateway padrão<input type="text" value={draft.gateway} placeholder="IP da porta do roteador"
          autoComplete="off" spellCheck={false} maxLength={32} onChange={event => setDraft({...draft, gateway: event.target.value})} /></label>}
        <button className="button primary" disabled={!dirty}>Aplicar configuração</button>
      </form>
      <div aria-live="polite">
        {dirty ? <p className="sim-config-context">Aplique para usar estes valores no próximo teste.</p>
          : seen && <p className="sim-config-context saved"><Check size={16} /> Configuração aplicada.</p>}
        {!guided && !dirty && (port.ok
          ? <dl className="sim-addresses">
            <div><dt>Rede</dt><dd>{port.block.network}/{port.prefix}</dd></div>
            <div><dt>Broadcast</dt><dd>{port.block.broadcast}</dd></div>
            <div><dt>Máscara decimal</dt><dd>{port.block.mask}</dd></div>
          </dl>
          : current.ip.trim() && current.mask.trim() && <div className="feedback retry"><strong>{port.title}</strong> {port.hint}</div>)}
      </div>
    </div>
  </section>
}

function ConnectionTools({ network, topology, challenge, onResult, result, select, markValidated }) {
  const [source, setSource] = useState('lab-a')
  const [target, setTarget] = useState('lab-b')
  const [hint, setHint] = useState(false)

  function runPing(event) {
    event.preventDefault()
    setHint(false)
    const wiring = topology ? pingWiring(topology, source, target) : null
    const outcome = wiring?.ok === false ? wiring : ping(network, source, target)
    onResult(outcome, { source, target, cables: wiring?.cables ?? [] })
  }

  function validate() {
    setHint(false)
    const wiring = topology && gradeWiring(topology)
    const checked = wiring?.ok === false ? wiring : gradeNetwork(network)
    onResult(checked)
    markValidated(checked.ok)
  }

  return <section className="sim-console" aria-labelledby="sim-test-title">
    <div className="sim-panel-head">
      <h2 id="sim-test-title">Teste de conexão</h2><Activity size={21} aria-hidden="true" />
    </div>
    <div className="sim-console-body">
      <form className="sim-ping-form" onSubmit={runPing}>
        {[['Origem do ping', source, setSource], ['Destino do ping', target, setTarget]].map(([label, current, update], index) => (
          <div className="field" key={label}>
            <label htmlFor={'sim-ping-' + index}>{label}</label>
            <select id={'sim-ping-' + index} value={current} onChange={event => update(event.target.value)}>
              {stations.map(station => <option key={station.id} value={station.id}>{station.name}</option>)}
            </select>
          </div>
        ))}
        <button className="button primary"><Activity size={17} /> Enviar ping</button>
        <button className="button secondary" type="button" onClick={validate}>Validar topologia</button>
      </form>
      <div className="sim-output" aria-live="polite" aria-atomic="true">
        {result ? <>
          <div className={'sim-result ' + (result.ok ? 'success' : 'retry')}>
            {result.ok ? <Check size={20} aria-hidden="true" /> : <CircleAlert size={20} aria-hidden="true" />}
            <div><strong>{result.title}</strong>{result.detail && <p>{result.detail}</p>}</div>
          </div>
          {!result.ok && <>
            <div className="sim-result-actions">
              <button className="button secondary" type="button" aria-expanded={hint} onClick={() => setHint(!hint)}><Lightbulb size={16} /> {hint ? 'Ocultar dica' : 'Ver dica'}</button>
              {result.target && <button className="button text-button" type="button" onClick={() => select(result.target, true)}>Abrir dispositivo</button>}
            </div>
            {hint && <p className="feedback hint">{result.hint}</p>}
          </>}
        </> : <p className="sim-config-context">{challenge === 'reparo' ? 'Experimente começar com um ping entre os dois PCs do Laboratório.' : 'Configure os PCs das salas e use o ping para verificar a comunicação.'}</p>}
      </div>
    </div>
  </section>
}

export function Simulator({ device }) {
  const [states, setStates] = useState(loadNetworks)
  const [challenge, setChallenge] = useState(() => device === 'montagem' ? 'montagem' : loadChallenge())
  const [selected, setSelected] = useState(() => selectedDevice(device))
  const [result, setResult] = useState(null)
  const [packet, setPacket] = useState(null)
  const [transmission, setTransmission] = useState(0)
  const { network, topology, validated } = states[challenge]
  const deviceId = selected.startsWith('porta-') ? 'router' : selected
  const canConfigure = !topology || (Object.hasOwn(topology.positions, deviceId) && partById[deviceId]?.kind !== 'switch')
  const active = challenges.find(item => item.id === challenge)
  const total = challenges.filter(item => states[item.id].validated).length

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify({...states, active: challenge})) } catch { /* O simulador continua funcional. */ }
  }, [states, challenge])

  function select(id, scroll) {
    setSelected(id)
    if (scroll) document.getElementById('sim-config')?.scrollIntoView({block: 'nearest', behavior: 'instant'})
  }

  function apply(group, id, draft) {
    setStates(previous => ({ ...previous, [challenge]: {
      ...previous[challenge], validated: false,
      network: { ...network, [group]: { ...network[group], [id]: draft } },
    }}))
    setResult(null)
    setPacket(null)
  }

  function updateTopology(next, structural) {
    setStates(previous => ({ ...previous, [challenge]: {
      ...previous[challenge], topology: next, validated: !structural && previous[challenge].validated,
    }}))
    if (structural) { setResult(null); setPacket(null) }
  }

  function markValidated(value) {
    setStates(previous => ({ ...previous, [challenge]: { ...previous[challenge], validated: value } }))
  }

  function showResult(outcome, ids) {
    setResult(outcome)
    const isPing = outcome.ok && ids
    setPacket(isPing ? {
      mode: outcome.mode,
      id: transmission + 1,
      cables: ids.cables,
      source: stations.find(item => item.id === ids.source),
      target: stations.find(item => item.id === ids.target),
    } : null)
    setTransmission(transmission + 1)
  }

  return <article className="sim-page">
    <header className="sim-heading">
      <div>
        <h1>Simulador de rede</h1>
        <p className="lead">Configure as interfaces da escola e teste a comunicação entre PCs. Use o mapa para editar os dispositivos e diagnosticar falhas de endereçamento.</p>
      </div>
      <div className="sim-score"><strong>{total}/{challenges.length}</strong><span>cenários validados</span></div>
    </header>
    <div className="sim-challenges" role="group" aria-label="Cenário de estudo">
      <a href="#simulador/lista" className="button secondary">Lista guiada · FLSM e VLSM</a>
      {challenges.map(item => <button key={item.id} className="button secondary" type="button" aria-pressed={item.id === challenge}
        onClick={() => { if (challenge !== item.id) { setChallenge(item.id); setSelected('porta-lab'); setResult(null); setPacket(null) } }}>
        {states[item.id].validated && <Check size={17} />}{item.title}
      </button>)}
    </div>
    <p className="sim-brief">{active.detail}</p>
    <div className="sim-workspace">
      {topology
        ? <TopologyBuilder topology={topology} update={updateTopology} select={select} selected={selected} packet={packet} />
        : <Topology selected={selected} select={id => select(id, window.matchMedia('(max-width: 760px)').matches)} network={network} packet={packet} validated={validated} />}
      {canConfigure ? <Configuration key={challenge + selected} selected={selected} select={select} network={network} apply={apply} />
        : <section className="sim-config builder-inspector" id="sim-config">
          <div className="sim-panel-head"><h2>{partById[deviceId]?.kind === 'switch' ? partById[deviceId].label : 'Configuração'}</h2></div>
          <p>{partById[deviceId]?.kind === 'switch' ? 'O switch liga os dois PCs da sala ao roteador. Neste exercício, ele precisa apenas dos cabos.' : 'Adicione o roteador ou um PC. Clique nele no mapa para configurar IP, máscara e gateway.'}</p>
        </section>}
    </div>
    <ConnectionTools key={challenge} network={network} topology={topology} challenge={challenge} onResult={showResult} result={result} select={select} markValidated={markValidated} />
    <p className="sim-footnote">O modelo usa três LANs cabeadas e um roteador com rotas diretamente conectadas. Aqui você pratica IP, máscara, gateway e divisão de endereços.</p>
  </article>
}
