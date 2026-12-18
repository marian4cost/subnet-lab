import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gradeNetwork, initialNetwork, parseMask, ping, restoreNetwork } from './networkSimulator.js'

function workingNetwork() {
  const config = initialNetwork('reparo')
  config.hosts['lab-b'].mask = '/25'
  config.hosts['secretaria-a'].gateway = '192.168.40.129'
  config.hosts['coordenacao-a'].ip = '192.168.40.200'
  return config
}

test('aceita CIDR e máscara decimal contígua', () => {
  assert.equal(parseMask('255.255.255.192'), 26)
  assert.equal(parseMask('0.0.0.0'), 0)
  assert.equal(parseMask('255.255.255.255'), 32)
  assert.equal(parseMask('255.0.255.0'), null)
  assert.equal(parseMask('/33'), null)
})

test('identifica máscara, gateway de retorno e broadcast no cenário de reparo', () => {
  const sim = initialNetwork('reparo')
  assert.equal(ping(sim, 'lab-a', 'lab-b').target, 'lab-b')
  assert.equal(ping(sim, 'lab-a', 'secretaria-a').target, 'secretaria-a')
  assert.match(ping(sim, 'lab-a', 'coordenacao-a').hint, /broadcast/)
})

test('separa ping no enlace de ping roteado e valida o VLSM completo', () => {
  const sim = workingNetwork()
  assert.equal(ping(sim, 'lab-a', 'lab-b').mode, 'local')
  assert.equal(ping(sim, 'secretaria-b', 'lab-a').mode, 'router')
  assert.equal(gradeNetwork(sim).ok, true)
  sim.hosts['lab-a'].gateway = ''
  assert.equal(ping(sim, 'lab-a', 'lab-b').ok, true)
  assert.equal(ping(sim, 'lab-a', 'secretaria-b').target, 'lab-a')
  sim.hosts['lab-a'].ip = sim.hosts['lab-b'].ip
  assert.match(ping(sim, 'lab-a', 'lab-b').title, /duplicado/)
})

test('detecta sobreposição e aceita blocos válidos em outra ordem', () => {
  const sim = workingNetwork()
  sim.ports.secretaria = { ip: '192.168.40.65', mask: '/26' }
  assert.match(gradeNetwork(sim).title, /sobrepõem/)
  sim.ports.secretaria.ip = '192.168.40.193'
  sim.ports.coordenacao.ip = '192.168.40.129'
  sim.hosts['secretaria-a'] = { ip: '192.168.40.194', mask: '/26', gateway: '192.168.40.193' }
  sim.hosts['secretaria-b'] = { ip: '192.168.40.195', mask: '/26', gateway: '192.168.40.193' }
  sim.hosts['coordenacao-a'] = { ip: '192.168.40.130', mask: '/28', gateway: '192.168.40.129' }
  sim.hosts['coordenacao-b'] = { ip: '192.168.40.131', mask: '/28', gateway: '192.168.40.129' }
  assert.equal(gradeNetwork(sim).ok, true)
})

test('o cenário vazio e dados locais antigos continuam editáveis', () => {
  const data = restoreNetwork('montagem', { hosts: { 'lab-a': { ip: '192.168.40.12', gateway: 7 } } })
  assert.equal(data.hosts['lab-a'].ip, '192.168.40.12')
  assert.equal(data.hosts['lab-a'].gateway, '')
  assert.equal(gradeNetwork(data).target, 'porta-lab')
})
