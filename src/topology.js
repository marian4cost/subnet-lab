import { defaultLab } from './networkSimulator.js'

export function topologyModel(lab) {
  const {rooms, stations, PCsPerRoom} = lab
  const column = index => 17 + 33 * (index % 3)
  const parts = [
    {id:'router', label:'Roteador', short:'Roteador', kind:'router', x:50, y:12},
    ...rooms.map((room, index) => ({
      id:'switch-' + (index + 1), label:'Switch ' + (index + 1), short:'Switch ' + (index + 1),
      kind:'switch', x:column(index), y:(PCsPerRoom === 1 ? 31 : 40) + 34 * Math.floor(index / 3),
    })),
    ...stations.map((station, index) => {
      const roomIndex = Math.floor(index / PCsPerRoom)
      return {
        id:station.id, label:station.name,
        short:PCsPerRoom === 1 ? 'PC ' + (index + 1) : ['LAB','SEC','COORD'][roomIndex] + ' ' + (index % 2 ? 'B' : 'A'),
        kind:'pc', x:column(roomIndex), y:PCsPerRoom === 1 ? 49 + 34 * Math.floor(roomIndex / 3) : index % 2 ? 86 : 66,
      }
    }),
  ]
  return {
    rooms, stations, parts, PCsPerRoom,
    partById:Object.fromEntries(parts.map(part => [part.id, part])),
    allowedPorts:new Set(rooms.map(room => room.id)),
  }
}

export const defaultTopology = topologyModel(defaultLab)
export const { parts, partById } = defaultTopology

export function emptyTopology() {
  return { positions: {}, cables: [] }
}

export function setPosition(topology, id, point, {partById} = defaultTopology) {
  if (!Object.hasOwn(partById, id)) return topology
  const part = partById[id]
  const x = Number.isFinite(point?.x) ? Math.max(12, Math.min(88, point.x)) : part.x
  const y = Number.isFinite(point?.y) ? Math.max(12, Math.min(88, point.y)) : part.y
  return { ...topology, positions: { ...topology.positions, [id]: { x, y } } }
}

const touches = (cable, id) => cable.a === id || cable.b === id
const otherEnd = (cable, id) => cable.a === id ? cable.b : cable.a
const failure = (title, hint) => ({ok: false, title, hint})

export function connectCable(topology, a, b, port, {partById, allowedPorts, PCsPerRoom} = defaultTopology) {
  if (!Object.hasOwn(topology.positions, a) || !Object.hasOwn(topology.positions, b) || a === b) {
    return failure('Selecione dois equipamentos no mapa.', 'Coloque os dois equipamentos na bancada e conecte extremidades diferentes.')
  }
  const first = partById[a]
  const second = partById[b]
  const bridge = [first, second].find(part => part.kind === 'switch')
  const device = bridge && (first === bridge ? second : first)
  if (!device || device.kind === 'switch') {
    return failure('Este cabo precisa passar por um switch.', 'Nesta topologia, conecte o roteador ao switch e cada PC ao switch da sua sala.')
  }
  if (topology.cables.some(cable => touches(cable, a) && touches(cable, b))) {
    return failure('Já existe um cabo entre esses equipamentos.', 'Remova o cabo na lista de conexões se quiser refazer a ligação.')
  }
  if (device.kind === 'router') {
    if (!allowedPorts.has(port)) return failure('Selecione uma porta LAN.', 'Escolha uma das três portas do roteador na ferramenta de cabos.')
    if (topology.cables.some(cable => touches(cable, 'router') && cable.port === port)) {
      return failure('Essa porta LAN já está ocupada.', 'Selecione outra porta no painel de cabos ou remova o cabo que está usando essa porta.')
    }
    if (topology.cables.some(cable => touches(cable, bridge.id) && cable.port)) {
      return failure('Esse switch já tem ligação com o roteador.', 'Cada switch usa uma única ligação com o roteador nesta bancada.')
    }
  } else {
    if (topology.cables.some(cable => touches(cable, device.id))) {
      return failure('O PC já tem um cabo.', 'Cada computador tem uma interface Ethernet. Remova a ligação antiga antes de trocar de switch.')
    }
    if (topology.cables.filter(cable => touches(cable, bridge.id) && !cable.port).length >= PCsPerRoom) {
      return failure('O switch atingiu o limite de PCs deste cenário.', 'Reserve um switch por setor e siga a quantidade de PCs indicada na bancada.')
    }
  }
  const cable = { id: [a,b].sort().join('~'), a, b, port: device.kind === 'router' ? port : null }
  return { ok: true, topology: { ...topology, cables: [...topology.cables, cable] } }
}

export function restoreTopology(data, model = defaultTopology) {
  let topology = emptyTopology()
  for (const part of model.parts) {
    if (data?.positions?.[part.id]) topology = setPosition(topology, part.id, data.positions[part.id], model)
  }
  for (const cable of Array.isArray(data?.cables) ? data.cables.slice(0, model.parts.length - 1) : []) {
    const result = connectCable(topology, cable?.a, cable?.b, cable?.port, model)
    if (result.ok) topology = result.topology
  }
  return topology
}

export function cablePath(topology, station) {
  if (!Object.hasOwn(topology.positions, station.id)) {
    return failure(station.name + ' ainda não está no mapa.', 'Adicione esse computador pela bandeja de equipamentos.')
  }
  const cable = topology.cables.find(edge => touches(edge, station.id))
  if (!cable) return failure(station.name + ' está sem cabo.', 'Use a ferramenta Cabo para ligar este PC a um switch.')
  const bridge = otherEnd(cable, station.id)
  const uplink = topology.cables.find(edge => touches(edge, bridge) && edge.port)
  if (uplink && uplink.port !== station.room) {
    return failure(station.name + ' está ligado à porta LAN de outra sala.', 'Ligue o switch à porta do roteador identificada com o nome desta sala. Confira a lista de cabos.')
  }
  return { ok: true, bridge, cable: cable.id, uplink: uplink?.id }
}

function missingUplink(station) {
  return failure('O switch de ' + station.name.split(' · ')[0] + ' está sem ligação com o roteador.', 'Arraste o roteador para o mapa e ligue o switch à porta LAN dessa sala.')
}

export function pingWiring(topology, sourceId, targetId, {stations} = defaultTopology) {
  const source = stations.find(item => item.id === sourceId)
  const target = stations.find(item => item.id === targetId)
  if (!source || !target || source === target) return null
  const a = cablePath(topology, source)
  const b = cablePath(topology, target)
  if (!a.ok) return a
  if (!b.ok) return b
  if (a.bridge === b.bridge && source.room === target.room) {
    return { ok: true, cables: [a.cable, b.cable] }
  }
  if (a.bridge !== b.bridge && source.room === target.room) {
    return failure('Os computadores da mesma sala estão em switches diferentes.', 'Conecte os dois PCs da sala ao mesmo switch para que compartilhem a LAN.')
  }
  if (!a.uplink) return missingUplink(source)
  if (!b.uplink) return missingUplink(target)
  return { ok: true, cables: [a.cable, a.uplink, b.uplink, b.cable] }
}

export function gradeWiring(topology, model = defaultTopology) {
  for (const room of model.rooms) {
    const [first, second] = model.stations.filter(station => station.room === room.id)
    const path = second ? pingWiring(topology, first.id, second.id, model) : cablePath(topology, first)
    if (!path.ok) return path
    if (!cablePath(topology, first).uplink) return missingUplink(first)
  }
  return { ok: true }
}
