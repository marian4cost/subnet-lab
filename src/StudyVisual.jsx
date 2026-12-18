import React, { useState } from 'react'
import { Laptop, Router, Server } from 'lucide-react'
import { destinationIp, weights } from './subnet'

const allocations = [
  { name: 'Laboratório', prefix: '26', start: 0, size: 64 },
  { name: 'Secretaria', prefix: '27', start: 64, size: 32 },
  { name: 'Professores', prefix: '28', start: 96, size: 16 },
  { name: 'Coordenação', prefix: '29', start: 112, size: 8 },
]

export function Bits({ selected, onToggle }) {
  return <div className="bit-strip">
    {weights.map((weight, index) => {
      const active = selected[index]
      const contents = <><small>{weight}</small><strong>{active ? '1' : '0'}</strong></>
      const className = 'bit' + (active ? ' on' : '')
      return onToggle
        ? <button key={weight} className={className} type="button" aria-label={'Peso ' + weight}
            aria-pressed={active} onClick={() => onToggle(index)}>{contents}</button>
        : <span key={weight} className={className}>{contents}</span>
    })}
  </div>
}

function Blocks({ prefix, sample }) {
  const size = 2 ** (32 - prefix)
  const [active, setActive] = useState(Math.floor(sample / size))
  const start = active * size
  return <>
    <div className="block-grid" role="group" aria-label="Blocos do último octeto">
      {Array.from({length: 256 / size}, (_, index) => (
        <button key={index} type="button" aria-pressed={index === active} onClick={() => setActive(index)}>
          .{index * size}–.{(index + 1) * size - 1}
        </button>
      ))}
    </div>
    <p className="visual-readout" aria-live="polite">Rede <strong>.{start}</strong> · Broadcast <strong>.{start + size - 1}</strong></p>
  </>
}

function Allocation() {
  const [step, setStep] = useState(1)
  const visible = allocations.slice(0, step)
  const current = visible.at(-1)
  return <>
    <ol className="allocations" aria-label="Blocos já alocados">
      {visible.map(({name, prefix, start, size}) => <li key={name}><span>{name}</span><strong>.{start}/{prefix}</strong><small>{size} endereços</small></li>)}
    </ol>
    <p className="visual-readout" aria-live="polite">Próximo início <strong>.{current.start} + {current.size} = .{current.start + current.size}</strong></p>
    <div className="visual-controls">
      <button className="button secondary" disabled={step === 1} onClick={() => setStep(step - 1)}>Voltar bloco</button>
      <button className="button secondary" disabled={step === allocations.length} onClick={() => setStep(step + 1)}>Alocar próximo</button>
    </div>
  </>
}

function RouteExample() {
  const [target, setTarget] = useState(126)
  const [run, setRun] = useState(0)
  const route = destinationIp('192.168.30.77', '192.168.30.' + target, 26)
  return <>
    <div className="route-controls">
      <div className="field">
        <label htmlFor="example-destination">Destino</label>
        <select id="example-destination" value={target} onChange={event => { setTarget(Number(event.target.value)); setRun(0) }}>
          <option value={126}>192.168.30.126</option><option value={130}>192.168.30.130</option>
        </select>
      </div>
      <button className="button secondary" type="button" onClick={() => setRun(run + 1)}>Enviar pacote</button>
    </div>
    <div className="route-diagram" aria-label={'Caminho ' + (route === 'local' ? 'local' : 'via gateway')}>
      <div className="route-node"><Laptop size={20} />Origem</div>
      {route === 'gateway' && <div className="route-node"><Router size={20} />Gateway</div>}
      <div className="route-node"><Server size={20} />Destino</div>
      <span className="route-line" aria-hidden="true" />
      {run > 0 && <span key={run} className="route-packet" aria-hidden="true" />}
    </div>
    <div className="visual-readout" aria-live="polite">{run > 0 ? (route === 'local' ? 'Mesmo bloco. O quadro vai direto ao destino.' : 'Outro bloco. O primeiro quadro vai ao gateway.') : 'Rede da origem 192.168.30.64/26'}</div>
  </>
}

const labels = {
  octets: 'ANATOMIA DO ENDEREÇO', bits: 'OCTETO EM BINÁRIO', formula: 'EXEMPLO RESOLVIDO',
  blocks: 'MAPA DE BLOCOS', route: 'SIMULAÇÃO DE ENCAMINHAMENTO', allocation: 'ALOCAÇÃO POR ETAPA',
}

export function StudyVisual({ example }) {
  return <figure className="visual">
    <div className="visual-head"><span>{labels[example.type]}</span><span>IPv4</span></div>
    <div className="visual-body">
      {example.type === 'octets' && <div className="octets">
        {example.values.map((value, index) => <span key={index} className={index < 3 ? 'network-octet' : ''}><strong>{value}</strong><small>8 bits</small></span>)}
        <span className="octet-net">24 bits de rede</span><span className="octet-host">8 bits de host</span>
      </div>}
      {example.type === 'bits' && <Bits selected={weights.map((_, i) => i < example.active)} />}
      {example.type === 'formula' && <>
        <h3>{example.label}</h3>
        <dl className="formula">{example.rows.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
      </>}
      {example.type === 'blocks' && <Blocks prefix={example.prefix} sample={example.sample} />}
      {example.type === 'route' && <RouteExample />}
      {example.type === 'allocation' && <Allocation />}
    </div>
    <figcaption>{example.caption}</figcaption>
  </figure>
}
