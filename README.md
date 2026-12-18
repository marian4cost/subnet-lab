# Subnet Lab

Curso interativo em React sobre máscaras e sub-redes IPv4, com três lições, seis desafios e progresso salvo no navegador.

## Rodar localmente

Com Node.js 22.12+ ou 20.19+:

```sh
npm ci
npm run dev
```

`npm test` verifica os cálculos de IPv4. `npm run build` gera o site estático em `dist/`.

## Simulações

- Bits e máscaras converte prefixos, calcula a faixa utilizável e permite alternar os bits contíguos do octeto em destaque.
- Divisão FLSM distribui `192.168.0.0/24` em blocos iguais de acordo com as duas demandas.
- Caminho do pacote compara a origem com um destino para demonstrar a decisão entre comunicação direta e via gateway.

O curso usa o [método da Alura](https://www.aluracursos.com/blog/como-calcular-mascaras-de-subred-de-forma-simple).

## Versão offline

`npm run offline` gera `dist/Subnet-Lab.html`. Abra esse arquivo no navegador para usar o laboratório sem servidor. A persistência do progresso em arquivos locais depende das configurações do navegador.
