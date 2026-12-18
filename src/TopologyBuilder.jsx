import React, { useState } from 'react'
import { Cable, EthernetPort, Laptop, Network, Router, Trash2 } from 'lucide-react'
import { connectCable, defaultTopology, setPosition } from './topology'

const icons = { router: Router, switch: Network, pc: Laptop }
const groups = [{kind:'router', name:'Roteador'}, {kind:'switch', name:'Switches'}, {kind:'pc', name:'Computadores'}]
const arrows = {ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]}

export function TopologyBuilder({ topology, update, select, selected, packet, model = defaultTopology }) {
  const {rooms, parts, partById, PCsPerRoom} = model
  const [wired, setWired] = useState(false)
  const [from, setFrom] = useState(null)
  const [port, setPort] = useState(rooms[0].id)
  const [notice, setNotice] = useState(null)
  const placed = Object.keys(topology.positions).length

  function place(id, point) {
    if (!Object.hasOwn(partById, id)) return
    const exists = Object.hasOwn(topology.positions, id)
    update(setPosition(topology, id, point, model), !exists)
    setNotice(exists ? null : {title: partById[id].label + ' colocado no mapa.'})
    if (!exists && !wired) select(id === 'router' ? 'porta-' + rooms[0].id : id)
  }

  function drag(event, id) {
    event.dataTransfer.setData('text/plain', id)
    event.dataTransfer.effectAllowed = 'copyMove'
  }

  function drop(event) {
    event.preventDefault()
    const rect = event.currentTarget.getBoundingClientRect()
    place(event.dataTransfer.getData('text/plain'), {
      x: (event.clientX - rect.left) / rect.width * 100,
      y: (event.clientY - rect.top) / rect.height * 100,
    })
  }

  function clickPart(id) {
    if (!wired) {
      select(id === 'router' ? (selected.startsWith('porta-') ? selected : 'porta-' + rooms[0].id) : id)
      return
    }
    if (!from || from === id) {
      setFrom(from === id ? null : id)
      setNotice(null)
      return
    }
    const result = connectCable(topology, from, id, port, model)
    if (result.ok) {
      update(result.topology, true)
      setFrom(null)
      setNotice({title: 'Cabo conectado.'})
    } else {
      setNotice(result)
    }
  }

  function moveByKey(event, part, point) {
    if (wired || !Object.hasOwn(arrows, event.key)) return
    const [x,y] = arrows[event.key]
    event.preventDefault()
    place(part.id, {x: point.x + x, y: point.y + y})
  }

  return <section className="builder" aria-labelledby="builder-title">
    <div className="builder-head">
      <div><p className="section-label">TOPOLOGIA IPV4</p><h2 id="builder-title">Bancada de montagem</h2></div>
      <span>{placed}/{parts.length} equipamentos · {topology.cables.length}/{parts.length - 1} cabos</span>
    </div>
    <div className="builder-body">
      <aside className="builder-palette" aria-label="Bandeja de equipamentos">
        <h3>Equipamentos</h3>
        <p>Arraste para o mapa ou clique para adicionar.</p>
        {groups.map(group => <div className="builder-palette-group" key={group.kind}>
          <h4>{group.name}</h4>
          {parts.filter(part => part.kind === group.kind).map(part => {
            const Icon = icons[part.kind]
            const added = Object.hasOwn(topology.positions, part.id)
            return <button key={part.id} type="button" aria-label={'Adicionar ' + part.label} draggable={!added} disabled={added}
              onDragStart={event => drag(event, part.id)} onClick={() => place(part.id)} title={part.label}>
              <Icon size={17} aria-hidden="true" /><span>{part.short}</span>
            </button>
          })}
        </div>)}
      </aside>
      <div className="builder-work">
        <div className="builder-tools">
          <button type="button" className="button secondary" aria-pressed={wired} onClick={() => {setWired(!wired);setFrom(null);setNotice(null)}}>
            <Cable size={18} aria-hidden="true" /> {wired ? 'Sair do modo cabo' : 'Ligar cabos'}
          </button>
          {wired && <label className="field">Porta do roteador<select value={port} onChange={event => setPort(event.target.value)}>
            {rooms.map((room, index) => <option key={room.id} value={room.id}>LAN {index + 1} · {room.name}</option>)}
          </select></label>}
        </div>
        <p className="builder-instruction">{wired
          ? (from ? 'Conecte ' + partById[from].label + ' a outro equipamento.' : 'Clique nos dois equipamentos. Para ligar o roteador, escolha primeiro a porta LAN.')
          : ('Roteador → switch → ' + (PCsPerRoom === 1 ? 'um PC por setor.' : 'dois PCs por sala.') + ' Clique para configurar ou arraste para reorganizar.')}</p>
        <div className={'builder-canvas' + (wired ? ' cabling' : '')} aria-label="Mapa de montagem"
          onDragOver={event => event.preventDefault()} onDrop={drop}>
          {!placed && <div className="builder-empty">
            <Network size={41} aria-hidden="true" /><strong>Comece pelo roteador</strong><span>Arraste o primeiro equipamento para esta área.</span>
          </div>}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="builder-lines">
            {topology.cables.map(cable => {
              const a = topology.positions[cable.a]
              const b = topology.positions[cable.b]
              return <line key={cable.id} className={packet?.cables.includes(cable.id) ? 'carrying' : ''}
                x1={a.x} y1={a.y} x2={b.x} y2={b.y} vectorEffect="non-scaling-stroke" />
            })}
          </svg>
          {parts.filter(part => Object.hasOwn(topology.positions, part.id)).map(part => {
            const point = topology.positions[part.id]
            const Icon = icons[part.kind]
            const active = wired ? from === part.id : (part.id === 'router' ? selected.startsWith('porta-') : selected === part.id)
            return <button type="button" className={'builder-device ' + part.kind} key={part.id}
              aria-label={wired ? 'Conectar ' + part.label : 'Selecionar ' + part.label} aria-pressed={active}
              style={{left: point.x + '%', top: point.y + '%'}} onClick={() => clickPart(part.id)}
              draggable={!wired} onDragStart={event => drag(event, part.id)} onKeyDown={event => moveByKey(event, part, point)}>
              <Icon size={22} aria-hidden="true" /><strong>{part.short}</strong>
            </button>
          })}
        </div>
        <div className="builder-notice" aria-live="polite">
          {notice && <div className={'feedback ' + (notice.ok === false ? 'retry' : 'success')}><strong>{notice.title}</strong> {notice.hint}</div>}
          {packet && <p className="builder-instruction">{packet.mode === 'router' ? 'Ping pelo roteador. ' : 'Ping pelo switch da sala. '}{packet.source.name} → {packet.target.name}</p>}
        </div>
        {topology.cables.length > 0 && <details className="builder-connections">
          <summary><EthernetPort size={16} aria-hidden="true" /> Cabos ligados ({topology.cables.length})</summary>
          <ul>{topology.cables.map(cable => {
            const description = partById[cable.a].label + ' ↔ ' + partById[cable.b].label
            return <li key={cable.id}>
              <span>{description}{cable.port && <small>LAN · {rooms.find(room => room.id === cable.port).name}</small>}</span>
              <button type="button" className="button secondary" aria-label={'Remover cabo: ' + description}
                onClick={() => {update({...topology, cables: topology.cables.filter(item => item.id !== cable.id)}, true);setNotice({title:'Cabo removido.'})}}>
                <Trash2 size={17} aria-hidden="true" />
              </button>
            </li>
          })}</ul>
        </details>}
      </div>
    </div>
  </section>
}
