export const weights = [128, 64, 32, 16, 8, 4, 2, 1]

export function parseIp(value) {
  const parts = value.trim().split('.')
  if (parts.length !== 4 || parts.some(part => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return null
  return parts.reduce((total, part) => total * 256 + Number(part), 0)
}

export function formatIp(value) {
  return [24, 16, 8, 0].map(shift => Math.floor(value / 2 ** shift) % 256).join('.')
}

export function subnet(ip, prefix) {
  const address = parseIp(ip)
  if (address === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) return null

  const size = 2 ** (32 - prefix)
  const network = Math.floor(address / size) * size
  const last = network + size - 1
  const reservesNetworkAndBroadcast = prefix < 31

  return {
    size,
    mask: formatIp(2 ** 32 - size),
    network: formatIp(network),
    broadcast: reservesNetworkAndBroadcast ? formatIp(last) : null,
    firstHost: formatIp(network + Number(reservesNetworkAndBroadcast)),
    lastHost: formatIp(last - Number(reservesNetworkAndBroadcast)),
    usable: reservesNetworkAndBroadcast ? size - 2 : size,
  }
}

export function minimumPrefix(parentPrefix, networks, hosts) {
  if (!Number.isInteger(parentPrefix) || parentPrefix < 0 || parentPrefix > 30 ||
      !Number.isInteger(networks) || networks < 1 || !Number.isInteger(hosts) || hosts < 1) return null

  const borrowed = Math.ceil(Math.log2(networks))
  const prefix = parentPrefix + borrowed
  if (prefix > 30 || 2 ** (32 - prefix) - 2 < hosts) return null
  return prefix
}

export function describeOctet(prefix) {
  const index = Math.min(3, Math.floor(prefix / 8))
  const active = prefix - index * 8
  return {
    index,
    active,
    value: weights.slice(0, active).reduce((total, weight) => total + weight, 0),
  }
}

export function destinationIp(source, target, prefix) {
  const a = subnet(source, prefix)
  const b = subnet(target, prefix)
  return a && b ? (a.network === b.network ? 'local' : 'gateway') : null
}
