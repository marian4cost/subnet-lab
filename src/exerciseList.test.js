import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exerciseLabs, exercises, gradeReport, reportFields, reportRows } from './exerciseList.js'
import { gradeNetwork, initialNetwork, ping } from './networkSimulator.js'
import { formatIp, parseIp, subnet } from './subnet.js'
import { connectCable, emptyTopology, gradeWiring, setPosition, topologyModel } from './topology.js'

function completedNetwork(lab) {
  const network = initialNetwork('montagem', lab)
  let start = parseIp(lab.block)
  const biggestDemand = Math.max(...lab.rooms.map(room => room.demand))
  for (const room of lab.rooms) {
    const demand = lab.method === 'flsm' ? biggestDemand : room.demand
    const size = 2 ** Math.ceil(Math.log2(demand+2))
    const mask = '/' + (32 - Math.log2(size))
    const gateway = formatIp(start + 1)
    network.ports[room.id] = {ip:gateway, mask}
    const station = lab.stations.find(pc => pc.room === room.id)
    network.hosts[station.id] = {ip:formatIp(start + 2), mask, gateway}
    start += size
  }
  return network
}

test('mantém os blocos e demandas dos três enunciados, com os seis campos', () => {
  assert.deepEqual(exercises.map(item => [item.block,item.prefix,item.rooms.map(room=>room.demand)]), [
    ['192.168.10.0',24,[55,28,14,5]], ['192.168.30.0',24,[60,30,14,6]],
    ['10.10.0.0',16,[100,50,25,12,6,2]],
  ])
  assert.equal(reportFields.length,6)
})

test('valida rede, cabos, ping e ficha nos seis treinos', () => {
  for (const [id, lab] of Object.entries(exerciseLabs)) {
    const network = completedNetwork(lab)
    const model = topologyModel(lab)
    assert.equal(model.parts.length, 1 + lab.rooms.length * 2)
    let topology = model.parts.reduce((placed, part) => setPosition(placed, part.id, null, model), emptyTopology())
    assert.equal(gradeWiring(topology,model).ok, false)
    lab.rooms.forEach((room,i) => {
      const sw = 'switch-' + (i+1)
      topology = connectCable(topology,'router',sw,room.id,model).topology
      topology = connectCable(topology,sw,lab.stations[i].id,room.id,model).topology
    })
    assert.equal(gradeWiring(topology,model).ok,true)
    assert.equal(gradeNetwork(network,lab).ok,true,id)
    assert.equal(ping(network,lab.stations[0].id,lab.stations.at(-1).id,lab).ok,true)
    const output = reportRows(network,lab)
    const answer = Object.fromEntries(lab.rooms.map((room,i) => [
      room.id, Object.fromEntries(reportFields.map((field,j) => [field.key,output[i][j+1]])),
    ]))
    assert.equal(gradeReport(network,lab,answer).ok,true)
    answer[lab.rooms[0].id].broadcast = lab.block
    const bad = gradeReport(network,lab,answer)
    assert.equal(bad.field,'broadcast')
    assert.ok(!bad.hint.includes(output[0].at(-1)))
  }
})

test('a Gerência aceita /30 em VLSM e o bloco uniforme em FLSM', () => {
  assert.equal(completedNetwork(exerciseLabs['3/vlsm']).ports.gerencia.mask, '/30')
  assert.equal(completedNetwork(exerciseLabs['3/flsm']).ports.gerencia.mask, '/25')
  const small = subnet('10.10.0.1',30)
  assert.equal(small.usable,2)
})
