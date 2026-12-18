export const chapters = [
  { id: 'bits', title: 'Bits e máscaras' },
  { id: 'blocos', title: 'Limites da sub-rede' },
  { id: 'projeto', title: 'Planejamento com VLSM' },
]

export const slides = [
  {
    id: 'ipv4', chapter: 'bits', title: 'O que o prefixo separa?',
    lead: 'Um endereço IPv4 tem 32 bits, organizados em quatro octetos. O número depois da barra indica quantos bits iniciais pertencem ao prefixo de rede.',
    example: { type: 'octets', values: ['192', '168', '30', '0'], caption: 'Em /24, os três primeiros octetos formam o prefixo. Sobram 8 bits para endereços dentro do bloco.' },
    exercise: { question: 'Em um /24, quantos bits sobram para a parte de host?', type: 'number', expected: 8, hint: 'Subtraia 24 do total de bits do IPv4.', success: '32 − 24 = 8. Esses oito bits ficam no quarto octeto.' },
  },
  {
    id: 'pesos', chapter: 'bits', title: 'Cada bit tem um peso',
    lead: 'Em um octeto, os pesos descem de 128 até 1. Para converter uma sequência binária em decimal, some apenas os pesos nas posições que têm 1.',
    example: { type: 'bits', active: 2, caption: 'Em 11000000, os dois primeiros bits valem 128 e 64. A soma é 192.' },
    exercise: { question: 'Monte 11100000. Quais pesos entram na soma?', type: 'bits', expected: 3, hint: 'Ative os três pesos da esquerda. Os demais continuam com 0.', success: '128 + 64 + 32 = 224. Esse octeto aparece na máscara /27.' },
  },
  {
    id: 'mascara', chapter: 'bits', title: 'Do CIDR à máscara decimal',
    lead: 'Escreva os bits 1 da máscara da esquerda para a direita. Cada octeto completo soma 255. No primeiro octeto incompleto, some os pesos dos bits que ainda faltam.',
    example: { type: 'formula', label: 'Máscara de /27', rows: [['27 bits de prefixo', '24 + 3'], ['3 pesos no quarto octeto', '128 + 64 + 32'], ['Máscara decimal', '255.255.255.224']], caption: 'Os octetos que vêm depois da parte ativa da máscara são preenchidos com zeros.' },
    exercise: { question: 'Qual é a máscara decimal de um /28?', type: 'ip', expected: '255.255.255.240', hint: 'Já há 24 bits nos três primeiros octetos. Some os quatro primeiros pesos no último.', success: '128 + 64 + 32 + 16 = 240. A máscara fica 255.255.255.240.' },
  },
  {
    id: 'outro-octeto', chapter: 'bits', title: 'Quando a máscara muda no terceiro octeto',
    lead: 'O cálculo vale em qualquer octeto. Em /20, dois octetos completos usam 16 bits. Os quatro bits seguintes entram no terceiro octeto.',
    example: { type: 'formula', label: 'Máscara de /20', rows: [['Octetos completos', '255.255'], ['Terceiro octeto', '11110000 = 240'], ['Máscara decimal', '255.255.240.0']], caption: 'Ao completar os bits do prefixo, zere o restante da máscara.' },
    exercise: { question: 'Qual é a máscara decimal de um /19?', type: 'ip', expected: '255.255.224.0', hint: 'O /19 usa dois octetos completos e mais três bits no terceiro.', success: 'Os três pesos somam 224 no terceiro octeto. O quarto fica zerado.' },
  },
  {
    id: 'capacidade', chapter: 'blocos', title: 'Endereços totais e hosts úteis',
    lead: 'Se sobram h bits, o bloco tem 2ʰ endereços. Nas LANs deste curso, o primeiro fica reservado para a rede e o último para broadcast.',
    example: { type: 'formula', label: 'Capacidade de /26', rows: [['Bits de host', '32 − 26 = 6'], ['Total de endereços', '2⁶ = 64'], ['Hosts úteis', '64 − 2 = 62']], caption: 'O salto entre redes usa 64, que é o tamanho do bloco. A capacidade de hosts é 62.' },
    exercise: { question: 'Quantos hosts úteis cabem em uma LAN /27?', type: 'number', expected: 30, hint: 'Sobram 5 bits de host. Calcule a potência de dois e reserve os dois extremos.', success: '2⁵ − 2 = 30 hosts úteis em um bloco de 32 endereços.' },
  },
  {
    id: 'endereco-rede', chapter: 'blocos', title: 'Encontre o endereço de rede',
    lead: 'Dentro de um /24, marque os blocos no último octeto. O início do bloco que contém o IP é o endereço da rede. Em binário, isso equivale a aplicar AND entre IP e máscara.',
    example: { type: 'blocks', prefix: 26, sample: 77, caption: '192.168.30.77 está entre .64 e .127. A rede é 192.168.30.64. Selecione um bloco para ver seu intervalo.' },
    exercise: { question: 'Qual é a rede de 192.168.30.158/26?', type: 'ip', expected: '192.168.30.128', hint: 'Os blocos têm 64 endereços. Ache o início mais próximo que não ultrapassa 158.', success: '158 fica no intervalo de 128 a 191. A rede é 192.168.30.128.' },
  },
  {
    id: 'broadcast', chapter: 'blocos', title: 'Do endereço de rede ao broadcast',
    lead: 'Depois de achar a rede, some o tamanho do bloco e subtraia 1. O resultado é o broadcast. A faixa utilizável vai de rede + 1 até broadcast − 1.',
    example: { type: 'formula', label: 'Bloco 192.168.30.64/27', rows: [['Tamanho do bloco', '32'], ['Broadcast', '.64 + 32 − 1 = .95'], ['Hosts utilizáveis', '.65 a .94']], caption: 'O próximo bloco começa em .96, imediatamente após o broadcast .95.' },
    exercise: { question: 'Complete os limites da sub-rede 192.168.30.96/28.', type: 'fields', fields: [{ label: 'Primeiro host', expected: '192.168.30.97' }, { label: 'Último host', expected: '192.168.30.110' }, { label: 'Broadcast', expected: '192.168.30.111' }], hint: 'O bloco tem 16 endereços. Ache primeiro o broadcast: 96 + 16 − 1.', success: 'O bloco vai de .96 a .111. A faixa útil começa em .97 e termina em .110.' },
  },
  {
    id: 'gateway', chapter: 'blocos', title: 'O destino está na mesma sub-rede?',
    lead: 'Compare o prefixo de rede da origem com o do destino usando a máscara da origem. Quando os dois caem no mesmo bloco, o host pode usar o enlace local. Quando caem em blocos diferentes, pode usar o gateway se essa for a rota disponível.',
    example: { type: 'route', caption: 'Origem 192.168.30.77/26. Alterne o destino entre .126 e .130 e execute a simulação.' },
    exercise: { question: 'Com origem .77/26, o destino .95 está no mesmo bloco?', type: 'choice', choices: ['Sim, ambos caem no bloco .64–.127.', 'Não, .95 é de outra sub-rede.', 'Não, .95 é o broadcast do bloco /26.'], expected: 0, hint: 'Use /26 nesta comparação. O bloco começa em .64 e tem 64 endereços.', success: '.95 e .77 estão dentro do mesmo intervalo .64–.127. O broadcast desse /26 é .127.' },
  },
  {
    id: 'demanda', chapter: 'projeto', title: 'Escolha o menor bloco que atende',
    lead: 'No VLSM, cada setor tem sua própria máscara. Parta da demanda de hosts e teste blocos até que 2ʰ − 2 seja maior ou igual a ela. O CIDR é 32 − h.',
    example: { type: 'formula', label: 'Um setor com 28 hosts', rows: [['4 bits de host', '2⁴ − 2 = 14 · insuficiente'], ['5 bits de host', '2⁵ − 2 = 30 · suficiente'], ['Menor bloco que atende', '32 − 5 = /27']], caption: 'Capacidade igual à demanda já serve, considerando todos os endereços de interface necessários.' },
    exercise: { question: 'Quantos bits de host são necessários, no mínimo, para 55 dispositivos?', type: 'number', expected: 6, hint: 'Cinco bits dão 30 hosts úteis. Teste um bit a mais.', success: 'Seis bits dão 62 hosts úteis. O novo prefixo é 32 − 6 = /26.' },
  },
  {
    id: 'alocacao', chapter: 'projeto', title: 'Alinhe os blocos do VLSM',
    lead: 'Organize as demandas da maior para a menor. Aloque em uma fronteira válida do próprio bloco. Nesta divisão de um /24, o último octeto do início precisa ser múltiplo do tamanho do bloco.',
    example: { type: 'allocation', caption: 'Avance uma alocação por vez. O tamanho do bloco atual determina o próximo início disponível.' },
    exercise: { question: 'Qual endereço de rede inicia a Sala dos Professores, logo após o bloco .64/27?', type: 'ip', expected: '192.168.30.96', hint: 'O /27 ocupa 32 endereços. Some 32 ao início .64.', success: 'O /27 termina em .95. O .96 é múltiplo de 16 e serve como início do /28.' },
  },
  {
    id: 'projeto-final', chapter: 'projeto', title: 'Resolva um plano de rede',
    lead: 'Uma escola tem 192.168.40.0/24 para três setores de 90, 40 e 12 hosts. Escolha o CIDR pelo menor bloco que atende e aloque cada setor a partir do primeiro início válido.',
    example: { type: 'formula', label: 'Roteiro para montar o plano', rows: [['01', 'Teste 2ʰ − 2 para cada demanda.'], ['02', 'Calcule o prefixo com 32 − h.'], ['03', 'Avance pelo tamanho total de cada bloco.']], caption: 'Preencha cada setor no formato de endereço de rede com prefixo, como 192.168.40.0/24.' },
    exercise: { question: 'Qual rede e CIDR você atribui a cada setor?', type: 'fields', fields: [{ label: 'Setor de 90 hosts', expected: '192.168.40.0/25' }, { label: 'Setor de 40 hosts', expected: '192.168.40.128/26' }, { label: 'Setor de 12 hosts', expected: '192.168.40.192/28' }], hint: 'O primeiro bloco precisa de 128 endereços. Para os seguintes, teste blocos de 64 e de 16.', success: 'Os três blocos ocupam .0–.127, .128–.191 e .192–.207. Sobram os endereços de .208 a .255.' },
  },
]
