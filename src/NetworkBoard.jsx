import React from 'react'
import { Check, Circle, GraduationCap, Laptop, Lock, Router, Workflow } from 'lucide-react'
import { canOpen, missionStatus, missions, nextStage } from './missions'

export const missionIcons = [Router, Workflow, GraduationCap]

export function NetworkBoard({ states, go }) {
  return <div className="board" aria-label="Estado da rede da escola">
    <div className="board-top"><span>Rede da escola</span><span>{states.every(state => state.complete) ? 'Operacional' : 'Em configuração'}</span></div>
    <div className="board-diagram">
      <button type="button" className={'board-router' + (states[0].complete ? ' connected' : '')} aria-label="Configurar roteador no simulador" onClick={() => go('simulador/roteador')}><Router size={26} /><span>Roteador</span></button>
      <div className={'board-links' + (states[1].complete ? ' connected' : '')} aria-hidden="true"><i /><i /><i /></div>
      <div className="board-rooms">
        {[['lab', 'Laboratório'], ['secretaria', 'Secretaria'], ['coordenacao', 'Coordenação']].map(([id, name]) => <button type="button" key={id} className={'board-room' + (states[2].complete ? ' connected' : '')} aria-label={'Configurar ' + name + ' no simulador'} onClick={() => go('simulador/' + id)}><Laptop size={20} /><span>{name}</span></button>)}
      </div>
    </div>
    <div className="board-status">
      {states.map((state, index) => <span key={missions[index].id} className={state.complete ? 'connected' : ''}>
        {state.complete ? <Check size={13} aria-hidden="true" /> : <Circle size={10} aria-hidden="true" />}
        <span className="sr-only">{state.complete ? 'Concluído: ' : 'Pendente: '}</span>{missions[index].reward}
      </span>)}
    </div>
  </div>
}

export function MissionMap({ completed, go }) {
  const states = missions.map(mission => missionStatus(mission, completed))
  const next = nextStage(completed)
  const done = completed.length
  return <article className="map-page">
    <section className="map-intro" aria-labelledby="map-title">
      <div className="map-intro-copy">
        <p className="section-label">OPERAÇÃO IPv4</p>
        <h1 id="map-title">Uma escola<br /> para conectar.</h1>
        <p>Configure o roteador, teste o enlace entre as salas e distribua os endereços da escola. O bloco da escola é 192.168.40.0/24.</p>
        <div className="map-actions">
          <button className="button primary" onClick={() => go(next?.id ?? missions.at(-1).stages.at(-1).id)}>
            {!next ? 'Revisar entrega' : done ? 'Retomar missão' : 'Iniciar missão'}
          </button>
          <button className="button secondary" onClick={() => go('simulador')}><Router size={17} /> Abrir simulador</button>
        </div>
      </div>
      <NetworkBoard states={states} go={go} />
    </section>
    <section className="journey" aria-labelledby="journey-title">
      <div className="journey-head"><h2 id="journey-title">Mapa de missões</h2><span>{states.filter(state => state.complete).length} de {missions.length} missões entregues</span></div>
      <ol className="mission-list">
        {missions.map((mission, index) => {
          const status = states[index]
          const Icon = missionIcons[index]
          const target = mission.stages.find(stage => canOpen(stage.id, completed) && !completed.includes(stage.id)) ?? mission.stages[0]
          return <li className={'mission-row mission-' + index + (status.unlocked ? '' : ' locked')} key={mission.id}>
            <div className="mission-marker">{status.complete ? <Check size={21} /> : <Icon size={23} />}</div>
            <div className="mission-card">
              <div className="mission-card-copy">
                <span className="mission-meta">MISSÃO {index + 1} <span>· {mission.skill}</span></span>
                <h3>{mission.title}</h3>
                <p>{mission.brief}</p>
              </div>
              <div className="mission-card-actions">
                <span>{status.done}/{status.total} ações</span>
                <button className={'button ' + (status.unlocked && !status.complete ? 'primary' : 'secondary')} disabled={!status.unlocked} onClick={() => go(target.id)}>
                  {!status.unlocked && <Lock size={15} />}
                  {status.complete ? 'Revisar' : status.unlocked ? 'Entrar na missão' : 'Bloqueada'}
                </button>
              </div>
            </div>
          </li>
        })}
      </ol>
    </section>
  </article>
}

export function MissionChecklist({ mission, completed, current, go }) {
  return <aside className="mission-checklist" aria-label="Ações da missão">
    <h2>Ações da missão</h2>
    <p>{mission.brief}</p>
    <ol>{mission.stages.map((stage, index) => {
      const done = completed.includes(stage.id)
      const available = canOpen(stage.id, completed)
      return <li key={stage.id}>
        <button type="button" aria-current={current === stage.id ? 'step' : undefined} disabled={!available} onClick={() => go(stage.id)}>
          <span className={'objective-state' + (done ? ' checked' : '')}>
            {done ? <Check size={15} aria-label="Concluída" /> : available ? index + 1 : <Lock size={13} aria-label="Bloqueada" />}
          </span>
          {mission.actions[index]}
        </button>
      </li>
    })}</ol>
  </aside>
}
