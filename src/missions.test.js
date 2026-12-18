import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canOpen, missionStatus, missions, nextStage, readRoute } from './missions.js'

test('libera apenas a próxima ação e preserva a revisão de ações concluídas', () => {
  assert.equal(readRoute('projeto-final', []), 'mapa')
  assert.equal(readRoute('bits', []), 'ipv4')
  assert.equal(readRoute('sumario', []), 'mapa')
  const completed = missions[0].stages.map(stage => stage.id)
  assert.equal(missionStatus(missions[0], completed).complete, true)
  assert.equal(nextStage(completed).id, 'capacidade')
  assert.equal(canOpen('ipv4', completed), true)
  assert.equal(canOpen('capacidade', completed), true)
  assert.equal(canOpen('gateway', completed), false)
})

test('mantém acessíveis ações já concluídas em um progresso legado parcial', () => {
  const completed = ['gateway', 'projeto-final']
  assert.equal(canOpen('gateway', completed), true)
  assert.equal(canOpen('projeto-final', completed), true)
  assert.equal(nextStage(completed).id, 'ipv4')
})
