import { formatIp, parseIp, subnet } from './subnet.js'

export const rooms = [
  { id: 'lab', name: 'Laboratório', demand: 90 },
  { id: 'secretaria', name: 'Secretaria', demand: 40 },
  { id: 'coordenacao', name: 'Coordenação', demand: 12 },
]

export function createLab(rooms, block, prefix, method = 'vlsm', PCsPerRoom = 2) {
  const stations = rooms.flatMap(room => ['A', 'B'].slice(0, PCsPerRoom).map(letter => ({
    id: room.id + '-' + letter.toLowerCase(), name: room.name + ' · PC ' + letter, room: room.id,
  })))
  return { rooms, stations, block, prefix, method, PCsPerRoom }
}

export const defaultLab = createLab(rooms, '192.168.40.0', 24)
export const { stations } = defaultLab

export const challenges = [
  { id: 'reparo', title: 'Encontre as falhas', detail: 'A escola está cabeada, mas três estações ficaram com parâmetros incorretos. Use os pings para encontrar e corrigir as falhas.' },
  { id: 'montagem', title: 'Monte do zero', detail: 'Monte os três enlaces com roteador, switches e PCs. Depois, divida 192.168.40.0/24 com VLSM e valide a escola. As demandas já incluem o gateway.' },
]

const portFields = ['ip', 'mask']
const hostFields = [...portFields, 'gateway']

const reference = [
  { ip: '192.168.40.1', mask: '/25', a: '192.168.40.10', b: '192.168.40.100' },
  { ip: '192.168.40.129', mask: '/26', a: '192.168.40.140', b: '192.168.40.150' },
  { ip: '192.168.40.193', mask: '/28', a: '192.168.40.200', b: '192.168.40.201' },
]

export function initialNetwork(challengeId, lab = defaultLab) {
  const {rooms, stations} = lab
  const repair = challengeId === 'reparo'
  const ports = Object.fromEntries(rooms.map(({id}, i) => [id, {
    ip: repair ? reference[i].ip : '', mask: repair ? reference[i].mask : '',
  }]))
  const hosts = Object.fromEntries(stations.map(({id, room}) => {
    const sample = reference[rooms.findIndex(item => item.id === room)]
    return [id, {
      ip: repair ? (id.endsWith('-a') ? sample.a : sample.b) : '',
      mask: repair ? sample.mask : '',
      gateway: repair ? sample.ip : '',
    }]
  }))
  if (repair) {
    hosts['lab-b'].mask = '/26'
    hosts['secretaria-a'].gateway = '192.168.40.130'
    hosts['coordenacao-a'].ip = '192.168.40.207'
  }
  return { ports, hosts }
}

export function restoreNetwork(challengeId, data, lab = defaultLab) {
  const initial = initialNetwork(challengeId, lab)
  for (const group of ['ports', 'hosts']) {
    for (const [id, item] of Object.entries(initial[group])) {
      for (const key of Object.keys(item)) {
        const candidate = data?.[group]?.[id]?.[key]
        if (typeof candidate === 'string') item[key] = candidate.slice(0, 32)
      }
    }
  }
  return initial
}

export function parseMask(mask) {
  const value = mask.trim()
  if (/^\/?\d{1,2}$/.test(value)) {
    const prefix = Number(value.replace('/', ''))
    return prefix <= 32 ? prefix : null
  }
  const decimal = parseIp(value)
  if (decimal === null) return null
  const zeros = Math.log2(2 ** 32 - decimal)
  return Number.isInteger(zeros) ? 32 - zeros : null
}

function contains(block, address) {
  const start = parseIp(block.network)
  return address >= start && address < start + block.size
}

function issue(title, hint, target) {
  return { ok: false, title, hint, target }
}

function endpoint(config, fields, target, name) {
  if (!config.ip.trim() || !config.mask.trim()) {
    return issue(name + ' ainda não tem IP e máscara.', 'Abra o dispositivo e preencha o endereço IPv4 e a máscara ou o CIDR.', target)
  }
  const ip = parseIp(config.ip)
  if (ip === null) return issue(name + ' tem um IPv4 inválido.', 'Use quatro números inteiros de 0 a 255, separados por pontos.', target)
  const prefix = parseMask(config.mask)
  if (prefix === null || prefix > 30) {
    return issue(name + ' tem uma máscara inválida para estas LANs.', 'Use um CIDR entre /0 e /30 ou uma máscara decimal. Os bits 1 da máscara precisam formar uma sequência contínua à esquerda.', target)
  }
  const block = subnet(config.ip, prefix)
  if (ip === parseIp(block.network) || ip === parseIp(block.broadcast)) {
    return issue(name + ' usa um endereço reservado.', formatIp(ip) + (ip === parseIp(block.network) ? ' identifica a rede. ' : ' é o broadcast. ') + 'Calcule os dois extremos da faixa e escolha um endereço entre eles.', target)
  }
  return { ok: true, ip, prefix, block, gateway: fields.includes('gateway') ? parseIp(config.gateway) : null, target, name }
}

export function readStation(network, station) {
  return endpoint(network.hosts[station.id], hostFields, station.id, station.name)
}

export function readPort(network, room) {
  return endpoint(network.ports[room.id], portFields, 'porta-' + room.id, 'A porta de ' + room.name)
}

function onLinkDuplicates(configuration, station, current, stations) {
  const hasPC = stations.some(other => other.room === station.room && other.id !== station.id && parseIp(configuration.hosts[other.id].ip) === current.ip)
  const hasRouter = parseIp(configuration.ports[station.room].ip) === current.ip
  return hasPC || hasRouter
    ? issue('Há um IP duplicado em ' + current.name + '.', 'Dê a cada PC e à porta do roteador um endereço diferente dentro da mesma faixa útil.', current.target)
    : null
}

function routedIssue(host, port) {
  if (!port.ok) return port
  if (host.gateway !== port.ip) {
    return issue('Gateway incorreto em ' + host.name + '.', 'O gateway deve ser o IP da porta do roteador ligada a esta sala, no mesmo bloco do PC.', host.target)
  }
  if (!contains(host.block, port.ip) || !contains(port.block, host.ip)) {
    return issue('O PC e a porta do roteador ficaram em blocos diferentes.', 'Compare os IPs e as duas máscaras. O PC e seu gateway precisam conseguir se alcançar pelo enlace local.', host.target)
  }
  return null
}

function overlappingPorts(ports) {
  for (let left = 0; left < ports.length; left++) {
    for (let right = left + 1; right < ports.length; right++) {
      const a = ports[left]
      const b = ports[right]
      if (a.ok && b.ok && (contains(a.block, parseIp(b.block.network)) || contains(b.block, parseIp(a.block.network)))) {
        return issue('As sub-redes de duas portas se sobrepõem.', 'Confira o primeiro e o último endereço de ' + a.block.network + '/' + a.prefix + ' e de ' + b.block.network + '/' + b.prefix + '. Reserve faixas separadas para cada sala.', b.target)
      }
    }
  }
  return null
}

export function ping(network, sourceId, targetId, lab = defaultLab) {
  const {rooms, stations} = lab
  const source = stations.find(item => item.id === sourceId)
  const target = stations.find(item => item.id === targetId)
  if (!source || !target || source === target) return issue('Escolha dois computadores diferentes.', 'Você pode testar dois PCs na mesma sala ou em salas distintas.')
  const a = readStation(network, source)
  const b = readStation(network, target)
  if (!a.ok) return a
  if (!b.ok) return b
  const duplicates = onLinkDuplicates(network, source, a, stations) ?? onLinkDuplicates(network, target, b, stations)
  if (duplicates) return duplicates

  const aSeesLocal = contains(a.block, b.ip)
  const bSeesLocal = contains(b.block, a.ip)
  if (source.room === target.room) {
    if (aSeesLocal && bSeesLocal) return { ok: true, mode: 'local', title: 'Ping recebido pelo enlace local.', detail: 'Os dois PCs reconhecem um ao outro como vizinhos. A resposta não passa pelo roteador.' }
    return issue('Um dos PCs não reconhece o outro como vizinho.', 'Calcule o endereço de rede com a máscara de cada PC. Nesta sala, os dois precisam estar no mesmo bloco da porta do roteador.', aSeesLocal ? b.target : a.target)
  }
  if (aSeesLocal || bSeesLocal) {
    return issue('Um PC tentou procurar localmente um endereço de outra sala.', 'Revise a máscara. Um bloco grande demais pode fazer o PC tentar encontrar o destino no enlace local em vez de encaminhá-lo ao gateway.', aSeesLocal ? a.target : b.target)
  }
  const ports = rooms.map(room => readPort(network, room))
  const overlap = overlappingPorts(ports)
  if (overlap) return overlap
  const problem = routedIssue(a, ports[rooms.findIndex(room => room.id === source.room)])
    ?? routedIssue(b, ports[rooms.findIndex(room => room.id === target.room)])
  return problem ?? { ok: true, mode: 'router', title: 'Ping recebido via roteador.', detail: 'A origem envia ao seu gateway. O roteador encaminha pela porta da sala de destino, e a resposta volta pelo caminho inverso.' }
}

export function gradeNetwork(network, lab = defaultLab) {
  const {rooms, stations, method} = lab
  const parent = subnet(lab.block, lab.prefix)
  const largest = Math.max(...rooms.map(room => room.demand))
  const ports = rooms.map(room => readPort(network, room))
  const invalidPort = ports.find(port => !port.ok)
  if (invalidPort) return invalidPort
  const overlap = overlappingPorts(ports)
  if (overlap) return overlap

  for (let i = 0; i < rooms.length; i++) {
    const room = rooms[i]
    const port = ports[i]
    const minHosts = method === 'flsm' ? largest : room.demand
    const desired = 32 - Math.ceil(Math.log2(minHosts + 2))
    if (!contains(parent, parseIp(port.block.network)) || !contains(parent, parseIp(port.block.broadcast))) {
      return issue('A porta de ' + room.name + ' está fora do bloco da escola.', 'Confira se a rede e o broadcast ficam dentro do bloco ' + lab.block + '/' + lab.prefix + '.', port.target)
    }
    if (port.prefix !== desired) {
      return issue('Revise o tamanho do bloco de ' + room.name + '.', method === 'flsm' ? 'Todos os setores usam a mesma máscara. Comece pelo setor com maior demanda e encontre o mínimo de bits de host que atende a ele.' : 'Comece pela demanda deste setor. Teste o menor h com 2ʰ − 2 suficiente e calcule o prefixo como 32 − h.', port.target)
    }
    for (const station of stations.filter(entry => entry.room === room.id)) {
      const host = readStation(network, station)
      if (!host.ok) return host
      if (host.prefix !== port.prefix || !contains(port.block, host.ip)) {
        return issue('IP ou máscara diferente da rede de ' + room.name + '.', 'Compare a máscara do PC com a da porta. Calcule com a máscara os limites do bloco antes de escolher o IP.', host.target)
      }
      const problem = onLinkDuplicates(network, station, host, stations) ?? routedIssue(host, port)
      if (problem) return problem
    }
  }
  return { ok: true, title: 'Topologia validada.', detail: method === 'flsm' ? 'As LANs usam blocos de mesmo tamanho, adequados à maior demanda, sem sobreposição.' : 'As LANs usam os menores blocos adequados às suas demandas, sem sobreposição.' }
}
