import assert from 'node:assert/strict'
import { test } from 'node:test'
import { describeOctet, destinationIp, minimumPrefix, parseIp, subnet } from './subnet.js'

test('calcula o exemplo de quatro blocos e seus limites', () => {
  assert.deepEqual(subnet('192.168.0.77', 26), {
    size: 64, mask: '255.255.255.192', network: '192.168.0.64',
    broadcast: '192.168.0.127', firstHost: '192.168.0.65', lastHost: '192.168.0.126', usable: 62,
  })
  assert.equal(destinationIp('192.168.0.77', '192.168.0.130', 26), 'gateway')
  assert.equal(destinationIp('192.168.0.77', '192.168.0.126', 26), 'local')
})

test('suporta máscaras antes do quarto octeto e extremos do IPv4', () => {
  assert.equal(subnet('172.16.37.42', 20).mask, '255.255.240.0')
  assert.equal(subnet('172.16.37.42', 20).broadcast, '172.16.47.255')
  assert.equal(subnet('255.255.255.255', 0).size, 2 ** 32)
  assert.equal(subnet('0.0.0.0', 31).broadcast, null)
  assert.equal(subnet('0.0.0.1', 31).usable, 2)
  assert.equal(subnet('255.255.255.255', 32).firstHost, '255.255.255.255')
  assert.deepEqual(describeOctet(20), { index: 2, active: 4, value: 240 })
  assert.equal(describeOctet(32).value, 255)
})

test('valida endereços, prefixos e planos impossíveis', () => {
  for (const ip of ['1.2.3', '1.2.3.256', '1.2.3.1e1', '1.2.3.']) assert.equal(parseIp(ip), null)
  assert.equal(subnet('1.2.3.4', 33), null)
  assert.equal(minimumPrefix(24, 4, 50), 26)
  assert.equal(minimumPrefix(24, 6, 25), 27)
  assert.equal(minimumPrefix(24, 6, 50), null)
})
