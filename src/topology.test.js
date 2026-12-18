import assert from 'node:assert/strict'
import { test } from 'node:test'
import { connectCable, emptyTopology, gradeWiring, pingWiring, parts, restoreTopology, setPosition } from './topology.js'

function placed() {
  return parts.reduce((topology, item) => setPosition(topology, item.id), emptyTopology())
}
function link(topology, a, b, port) {
  const answer = connectCable(topology, a, b, port)
  assert.equal(answer.ok, true, answer.title)
  return answer.topology
}

test('cabos são necessários e o ping local dispensa o roteador', () => {
  const empty = emptyTopology()
  assert.match(pingWiring(empty, 'lab-a', 'lab-b').title, /não está no mapa/)
  const a = link(placed(), 'lab-a', 'switch-1')
  assert.match(pingWiring(a, 'lab-a', 'lab-b').title, /sem cabo/)
  const local = link(a, 'lab-b', 'switch-1')
  assert.equal(pingWiring(local, 'lab-a', 'lab-b').cables.length, 2)
  assert.match(gradeWiring(local).title, /sem ligação com o roteador/)
})

test('bloqueia cabos inválidos e identifica uma LAN trocada', () => {
  const base = placed()
  assert.equal(connectCable(base, 'lab-a', 'router', 'lab').ok, false)
  const withPort = link(base, 'router', 'switch-1', 'secretaria')
  assert.equal(connectCable(withPort, 'router', 'switch-2', 'secretaria').ok, false)
  assert.equal(connectCable(withPort, 'router', 'switch-1', 'lab').ok, false)
  const a = link(withPort, 'switch-1', 'lab-a')
  assert.equal(connectCable(a, 'lab-a', 'switch-2').ok, false)
  assert.match(pingWiring(a, 'lab-a', 'lab-b').title, /outra sala/)
})

test('testa o caminho entre salas, valida a escola e restaura o mapa', () => {
  let topology = placed()
  for (const [i, room] of ['lab','secretaria','coordenacao'].entries()) {
    const sw = 'switch-' + (i+1)
    topology = link(topology, 'router', sw, room)
    topology = link(topology, sw, room+'-a')
    topology = link(topology, sw, room+'-b')
  }
  assert.equal(gradeWiring(topology).ok, true)
  assert.equal(pingWiring(topology, 'lab-a', 'coordenacao-b').cables.length, 4)
  assert.deepEqual(restoreTopology(topology), topology)
  const moved = setPosition(topology, 'lab-a', {x: 0,y:100})
  assert.deepEqual(moved.positions['lab-a'], {x:12,y:88})
  assert.equal(gradeWiring({ ...topology, cables: topology.cables.slice(0,-1) }).ok, false)
})
