export const lessons = [
  {
    id: 'bits', title: 'Do binário à máscara', short: 'Bits e prefixos', color: 'mint', xp: 100,
    description: 'Entenda os pesos dos bits e transforme um prefixo como /26 em uma máscara decimal.',
    steps: [
      ['Leia o prefixo', 'Um endereço IPv4 tem 32 bits, em quatro octetos. O /26 informa que os 26 primeiros bits da máscara são 1. Os seis últimos são 0.'],
      ['Conte os octetos completos', 'Cada grupo de oito bits 1 soma 255. Em /26, os três primeiros octetos são completos e ainda restam dois bits 1 no quarto octeto.'],
      ['Some só os pesos ligados', 'Os pesos de um octeto da esquerda para a direita são 128, 64, 32, 16, 8, 4, 2 e 1. Em 11000000, a soma é 128 + 64 = 192. A máscara é 255.255.255.192.'],
    ],
    question: {text: 'Qual é a máscara de um /27?', choices: ['255.255.255.192', '255.255.255.224', '255.255.255.240'], correct: 1, explanation: 'São 24 bits em três octetos completos e três no quarto. 128 + 64 + 32 = 224.'},
  },
  {
    id: 'blocos', title: 'Rede, hosts e broadcast', short: 'Blocos e endereços', color: 'violet', xp: 100,
    description: 'Encontre o bloco de um IP e identifique os endereços que você pode atribuir.',
    steps: [
      ['Encontre o tamanho do bloco', 'Em /26 sobram seis bits de host. Dois elevado a seis dá 64 endereços por bloco. Em uma LAN convencional, 62 deles podem ser atribuídos.'],
      ['Encontre os limites', 'Em 192.168.0.0/24 dividido em /26, os blocos começam em .0, .64, .128 e .192. O endereço .77 pertence ao bloco que começa em .64.'],
      ['Identifique cada endereço', 'A rede é 192.168.0.64. O broadcast é rede + hosts úteis + 1, ou .127. Os hosts vão de .65 a .126. O .130 cai no bloco seguinte.'],
    ],
    question: {text: 'Qual é o broadcast de 192.168.0.77/26?', choices: ['192.168.0.63', '192.168.0.126', '192.168.0.127'], correct: 2, explanation: 'O bloco começa em .64 e tem 64 endereços. O último é .64 + 63 = .127.'},
  },
  {
    id: 'projeto', title: 'Planeje suas sub-redes', short: 'Planejamento FLSM', color: 'amber', xp: 150,
    description: 'Empreste bits e escolha uma máscara que atenda tanto às redes quanto aos hosts.',
    steps: [
      ['Comece pela quantidade de redes', 'Divida 192.168.0.0/24 em quatro redes iguais para setores de 50 interfaces. Dois bits emprestados geram 2² = 4 sub-redes.'],
      ['Verifique a quantidade de hosts', 'O novo prefixo é /26 e sobram seis bits de host. São 2⁶ − 2 = 62 endereços úteis. Conte o gateway na demanda se ele precisar de um endereço no bloco.'],
      ['Teste se o plano cabe', 'Para seis redes, seriam necessários três bits emprestados. Cada /27 teria 30 endereços úteis. Se todas precisassem de 50, esse /24 seria insuficiente.'],
    ],
    question: {text: 'Qual prefixo divide um /24 em pelo menos seis redes iguais de 25 hosts?', choices: ['/26', '/27', '/28'], correct: 1, explanation: '/27 produz oito sub-redes. Cinco bits de host dão 2⁵ − 2 = 30 endereços úteis por bloco.'},
  },
]

export const practiceQuestions = [
  {id: 'p1', text: 'Qual é a máscara de 172.16.37.42/20?', choices: ['255.255.224.0', '255.255.240.0', '255.255.248.0'], correct: 1, explanation: 'O terceiro octeto tem quatro bits 1. 128 + 64 + 32 + 16 = 240.'},
  {id: 'p2', text: 'Qual é a rede de 192.168.30.158/27?', choices: ['192.168.30.96', '192.168.30.128', '192.168.30.160'], correct: 1, explanation: 'O bloco tem 32 endereços. O octeto 158 fica de 128 a 159.'},
  {id: 'p3', text: 'Quantos endereços úteis existem em uma LAN /28?', choices: ['14', '16', '30'], correct: 0, explanation: 'Sobram quatro bits de host. 2⁴ = 16 endereços totais, menos rede e broadcast.'},
  {id: 'p4', text: 'Partindo de um /24, qual é o menor prefixo numérico que cria oito LANs iguais?', choices: ['/25', '/26', '/27'], correct: 2, explanation: 'Empreste três bits: 2³ = 8. Some esses três bits ao prefixo 24.'},
  {id: 'p5', text: 'Com a máscara /26, .77 e .130 de 192.168.0.0/24 estão em qual situação?', choices: ['São vizinhos no mesmo bloco', 'Estão em blocos diferentes', 'Ambos são endereços de broadcast'], correct: 1, explanation: '.77 está no bloco .64–.127 e .130 no bloco .128–.191.'},
  {id: 'p6', text: 'Qual é o broadcast de 10.0.0.206/28?', choices: ['10.0.0.207', '10.0.0.208', '10.0.0.223'], correct: 0, explanation: 'O bloco de 16 endereços começa em .192 e termina em .207.'},
]
