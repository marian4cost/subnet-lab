import { createLab, parseMask, readPort } from './networkSimulator.js'
import { parseIp } from './subnet.js'

export const exercises = [
  {id: '1', title: 'Rede da empresa', block: '192.168.10.0', prefix: 24, rooms: [
    {id:'lab', name:'Lab. de Informática', demand:55}, {id:'secretaria', name:'Secretaria', demand:28},
    {id:'professores', name:'Sala dos Professores', demand:14}, {id:'direcao', name:'Direção', demand:5},
  ]},
  {id: '2', title: 'Rede da universidade', block: '192.168.30.0', prefix: 24, rooms: [
    {id:'lab', name:'Laboratório de Informática', demand:60}, {id:'secretaria', name:'Secretaria Acadêmica', demand:30},
    {id:'professores', name:'Sala dos Professores', demand:14}, {id:'coordenacao', name:'Coordenação', demand:6},
  ]},
  {id: '3', title: 'Rede da instituição de saúde', block: '10.10.0.0', prefix: 16, rooms: [
    {id:'atendimento', name:'Atendimento', demand:100}, {id:'administracao', name:'Administração', demand:50},
    {id:'analises', name:'Laboratório de Análises', demand:25}, {id:'recepcao', name:'Recepção', demand:12},
    {id:'farmacia', name:'Farmácia', demand:6}, {id:'gerencia', name:'Gerência', demand:2},
  ]},
]

export const reportFields = [
  {key:'network', name:'Endereço de rede', hint:'Aplique a máscara ao IP da interface ou encontre o início do bloco que contém esse IP.'},
  {key:'prefix', name:'CIDR', hint:'Conte os bits de rede na máscara. Registre esse total depois da barra.'},
  {key:'mask', name:'Máscara', hint:'Em cada octeto, some os pesos das posições com bit 1. Registre os quatro valores em decimal.'},
  {key:'firstHost', name:'1º host', hint:'Comece no endereço de rede e avance um endereço.'},
  {key:'lastHost', name:'Último host', hint:'Encontre o broadcast e volte um endereço.'},
  {key:'broadcast', name:'Broadcast', hint:'Some o total de endereços do bloco ao endereço de rede e volte um endereço.'},
]

export const methods = ['vlsm', 'flsm']
export const exerciseLabs = Object.fromEntries(exercises.flatMap(exercise => methods.map(method => [
  exercise.id + '/' + method,
  createLab(exercise.rooms, exercise.block, exercise.prefix, method, 1),
])))

export function gradeReport(network, lab, answers) {
  for (const room of lab.rooms) {
    const port = readPort(network, room)
    if (!port.ok) return port
    for (const field of reportFields) {
      const typed = answers[room.id]?.[field.key]?.trim() ?? ''
      const expected = field.key === 'prefix' ? port.prefix : port.block[field.key]
      const correct = field.key === 'prefix'
        ? /^\/?\d{1,2}$/.test(typed) && parseMask(typed) === expected
        : parseIp(typed) !== null && parseIp(typed) === parseIp(expected)
      if (!correct) {
        return {ok:false, room:room.id, field:field.key, title:room.name + ' · revise ' + field.name.toLowerCase(), hint:field.hint}
      }
    }
  }
  return {ok:true}
}

export function reportRows(network, lab) {
  return lab.rooms.map(room => {
    const {block, prefix} = readPort(network, room)
    return [room.name, ...reportFields.map(field => field.key === 'prefix' ? '/' + prefix : block[field.key])]
  })
}
