import { slides } from './lessons.js'

export const missions = [
  {
    id: 'bits', title: 'Programe o roteador', skill: 'Bits e máscaras',
    brief: 'A escola recebeu seu bloco de endereços. Prepare a máscara que o roteador vai usar para ler o prefixo.',
    reward: 'Máscaras validadas',
    actions: ['Separe rede e host', 'Ligue os pesos certos', 'Converta um /28', 'Configure o terceiro octeto'],
  },
  {
    id: 'blocos', title: 'Ligue as salas de aula', skill: 'Limites e encaminhamento',
    brief: 'Com a máscara pronta, encontre os endereços que podem ser usados e teste a comunicação entre duas salas.',
    reward: 'Enlace testado',
    actions: ['Calcule a capacidade', 'Localize a rede', 'Preencha os limites', 'Teste a rota'],
  },
  {
    id: 'projeto', title: 'Coloque a escola on-line', skill: 'Planejamento com VLSM',
    brief: 'O laboratório, a secretaria e a coordenação têm demandas diferentes. Distribua o bloco sem desperdiçar endereços.',
    reward: 'Rede entregue',
    actions: ['Dimensione o bloco', 'Alinhe as sub-redes', 'Distribua as faixas'],
  },
].map(mission => ({...mission, stages: slides.filter(stage => stage.chapter === mission.id)}))

const aliases = { inicio: 'mapa', sumario: 'mapa', bits: 'ipv4', blocos: 'capacidade', projeto: 'demanda', desafios: 'projeto-final' }

export function nextStage(completed) {
  return slides.find(stage => !completed.includes(stage.id))
}

export function canOpen(stageId, completed) {
  const index = slides.findIndex(stage => stage.id === stageId)
  return index >= 0 && (completed.includes(stageId) || stageId === nextStage(completed)?.id)
}

export function readRoute(hash, completed) {
  const route = Object.hasOwn(aliases, hash) ? aliases[hash] : hash
  if (route === 'simulador' || route.startsWith('simulador/')) return 'simulador'
  if (route === 'mapa' || route === 'laboratorio') return route
  if (canOpen(route, completed)) return route
  return 'mapa'
}

export function missionStatus(mission, completed) {
  const done = mission.stages.filter(stage => completed.includes(stage.id)).length
  return {
    done,
    total: mission.stages.length,
    unlocked: mission.stages.some(stage => canOpen(stage.id, completed)),
    complete: done === mission.stages.length,
  }
}
