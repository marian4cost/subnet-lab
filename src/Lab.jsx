import React, { useState } from 'react'
import { Binary, FlaskConical, Laptop, Network, Play, Router, Server, Split } from 'lucide-react'
import { describeOctet, destinationIp, formatIp, minimumPrefix, parseIp, subnet, weights } from './subnet'

const integerFormat = new Intl.NumberFormat('pt-BR')

function Metric({ label, children }) {
  return <div className="metric"><span>{label}</span><strong>{children}</strong></div>
}

function BitStrip({ prefix, setPrefix }) {
  const { index, active, value } = describeOctet(prefix)
  const sum = weights.slice(0, active).join(' + ')

  return <>
    <div className="bit-caption"><strong>{index + 1}º octeto da máscara</strong><span>{sum ? sum + ' = ' + value : 'Soma dos pesos ativos = 0'}</span></div>
    <div className="bit-strip" aria-label={'Bits do octeto ' + (index + 1) + ' da máscara'}>
      {weights.map((weight, bit) => <button key={weight} className={'bit' + (bit < active ? ' on' : '')}
        aria-label={'Peso ' + weight + ', bit ' + (bit < active ? '1' : '0') + '. Ajustar prefixo.'}
        aria-pressed={bit < active} onClick={() => setPrefix(index * 8 + (bit === active - 1 ? bit : bit + 1))}>
        <strong>{bit < active ? '1' : '0'}</strong><span>{weight}</span>
      </button>)}
    </div>
  </>
}

function NumberField({ label, value, change, min, max }) {
  return <label className="field">{label}<input type="number" min={min} max={max} step="1"
    value={value} onChange={event => change(event.target.value)} /></label>
}

function MaskLab({ compact }) {
  const [ip, setIp] = useState('192.168.0.77')
  const [prefix, setPrefix] = useState(26)
  const data = subnet(ip, prefix)
  const prefixId = compact ? 'home-prefix' : 'lab-prefix'

  return <div className="mask-lab">
    <div className="lab-controls">
      <label className="field">Endereço IPv4<input type="text" value={ip}
        autoComplete="off" spellCheck={false} onChange={event => setIp(event.target.value)} /></label>
      <label className="field" htmlFor={prefixId}>Prefixo <output>/{prefix}</output>
        <input type="range" id={prefixId} min="0" max="32" value={prefix}
          aria-valuetext={'barra ' + prefix} onChange={event => setPrefix(Number(event.target.value))} />
      </label>
    </div>
    <BitStrip prefix={prefix} setPrefix={setPrefix} />
    {!data && <p className="feedback retry" role="alert">Informe quatro octetos de 0 a 255, como 192.168.0.77.</p>}
    {data && <div aria-live="polite">
      <div className="metric-grid">
        <Metric label="Máscara">{data.mask}</Metric>
        <Metric label="Rede">{data.network}</Metric>
        <Metric label="Broadcast">{data.broadcast ?? 'Sem broadcast'}</Metric>
        <Metric label={prefix === 32 ? 'Endereço individual' : 'Endereços utilizáveis'}>{integerFormat.format(data.usable)}</Metric>
      </div>
      <p className="calc-note">{prefix < 31
        ? <>Sobram <strong>{32 - prefix} bits de host</strong>. São <strong>{integerFormat.format(data.size)}</strong> endereços por bloco, com rede e broadcast reservados.</>
        : prefix === 31
          ? <>Um /31 pode usar os dois endereços em um enlace ponto a ponto.</>
          : <>Um /32 representa apenas o próprio endereço.</>}</p>
      {data.size > 1 && <p className="calc-note">Faixa utilizável <strong>{data.firstHost} a {data.lastHost}</strong></p>}
    </div>}
  </div>
}

function Planner() {
  const [networks, setNetworks] = useState('4')
  const [hosts, setHosts] = useState('50')
  const prefix = minimumPrefix(24, Number(networks), Number(hosts))
  const data = prefix === null ? null : subnet('192.168.0.0', prefix)
  const count = prefix === null ? 0 : 2 ** (prefix - 24)
  const valid = [networks, hosts].every(value => /^\d+$/.test(value) && Number(value) > 0)

  return <div>
    <h2>Divida 192.168.0.0/24 em blocos iguais</h2>
    <p className="muted">Aumente a quantidade de redes ou de hosts e veja como uma exigência afeta a outra.</p>
    <div className="lab-controls">
      <NumberField label="Redes necessárias" value={networks} change={setNetworks} min={1} />
      <NumberField label="Hosts por rede" value={hosts} change={setHosts} min={1} />
    </div>
    {!data ? <p className="feedback retry" role="alert">{valid ? 'Esse /24 não comporta a quantidade de redes e hosts informada com blocos iguais de LAN.' : 'Informe números inteiros positivos para redes e hosts.'}</p> : <>
      <div className="metric-grid">
        <Metric label="Prefixo">/{prefix}</Metric>
        <Metric label="Bits emprestados">{prefix - 24}</Metric>
        <Metric label="Redes disponíveis">{count}</Metric>
        <Metric label="Hosts por bloco">{data.usable}</Metric>
      </div>
      <div className="blocks-band" style={{gridTemplateColumns: 'repeat(' + count + ', minmax(0, 1fr))'}} aria-hidden="true">
        {Array.from({length: count}, (_, index) => <span key={index} className={index < Number(networks) ? 'allocated' : ''} />)}
      </div>
      <div className="table-wrap">
        <table><thead><tr><th scope="col">Rede / prefixo</th><th scope="col">Hosts utilizáveis</th><th scope="col">Broadcast</th></tr></thead>
          <tbody>{Array.from({length: count}, (_, index) => {
            const row = subnet(formatIp(parseIp('192.168.0.0') + index * data.size), prefix)
            return <tr key={row.network}><td>{row.network}/{prefix}</td><td>{row.firstHost} – {row.lastHost}</td><td>{row.broadcast}</td></tr>
          })}</tbody>
        </table>
      </div>
    </>}
  </div>
}

function RouteLab() {
  const [target, setTarget] = useState('192.168.0.130')
  const [prefix, setPrefix] = useState('26')
  const [run, setRun] = useState(0)
  const source = '192.168.0.77'
  const valid = /^\d+$/.test(prefix) && Number(prefix) <= 30
  const sourceNet = valid ? subnet(source, Number(prefix)) : null
  const targetNet = valid ? subnet(target, Number(prefix)) : null
  const route = sourceNet && targetNet ? destinationIp(source, target, Number(prefix)) : null

  function change(setter, value) {
    setter(value)
    setRun(0)
  }

  return <div>
    <h2>Direto ou via gateway?</h2>
    <p className="muted">A origem é {source}. Compare os blocos usando a máscara escolhida.</p>
    <div className="lab-controls">
      <label className="field">IP de destino<input value={target} onChange={event => change(setTarget, event.target.value)} /></label>
      <NumberField label="Prefixo da origem" min={0} max={30} value={prefix} change={value => change(setPrefix, value)} />
    </div>
    {route ? <>
      <div className="route-diagram" aria-label={route === 'local' ? 'Caminho direto ao destino' : 'Caminho pelo gateway'}>
        <div className="route-node"><Laptop size={23} /><span>Origem</span></div>
        {route === 'gateway' && <div className="route-node"><Router size={23} /><span>Gateway</span></div>}
        <div className="route-node"><Server size={23} /><span>Destino</span></div>
        <div className="route-line" aria-hidden="true" />
        {run > 0 && <div key={run} className="route-packet" aria-hidden="true" />}
      </div>
      <div className="route-result" aria-live="polite">
        <p className="calc-note">Rede da origem <strong>{sourceNet.network}</strong> · Rede calculada do destino <strong>{targetNet.network}</strong></p>
        {run > 0 && <p className="feedback success">{route === 'local'
          ? 'Mesmo prefixo de rede. Neste cenário, o quadro pode ir direto à interface de destino.'
          : 'Prefixos de rede diferentes. Com rota via gateway, o primeiro quadro vai para o roteador.'}</p>}
      </div>
      <button className="button primary" onClick={() => setRun(previous => previous + 1)}><Play size={16} /> Enviar pacote</button>
    </> : <p role="alert" className="feedback retry">Use um IPv4 válido e um prefixo inteiro entre 0 e 30.</p>}
  </div>
}

const simulations = [
  {key: 'mascara', title: 'Bits e máscaras', Icon: Binary},
  {key: 'divisao', title: 'Divisão FLSM', Icon: Split},
  {key: 'rota', title: 'Caminho do pacote', Icon: Network},
]

export function Lab({ compact = false }) {
  const [simulation, setSimulation] = useState('mascara')
  return <section className="panel lab">
    {compact ? <div className="lab-top"><FlaskConical size={21} /><h3>Simulador de máscaras</h3></div>
      : <div className="lab-tabs" role="group" aria-label="Escolher uma simulação">
        {simulations.map(({key, title, Icon}) => <button type="button" key={key} aria-pressed={simulation === key} onClick={() => setSimulation(key)}><Icon size={19} />{title}</button>)}
      </div>}
    {simulation === 'mascara' && <MaskLab compact={compact} />}
    {simulation === 'divisao' && <Planner />}
    {simulation === 'rota' && <RouteLab />}
  </section>
}
