# Subnet Lab

Bancada interativa em React para estudar máscaras e sub-redes IPv4, estruturada como a configuração da rede de uma escola.

- **Programe o roteador** · converta prefixos e máscaras pelo peso dos bits.
- **Ligue as salas de aula** · calcule limites, identifique endereços e teste a rota.
- **Coloque a escola on-line** · dimensione blocos VLSM e conecte faixas aos setores.

Cada explicação prepara uma ação. Respostas corretas liberam a próxima ação, e o mapa atualiza o estado da rede a cada missão entregue. As missões concluídas podem ser revisadas. O progresso fica salvo no navegador. O laboratório de prática livre está sempre disponível.

## Rodar localmente

Com Node.js 22.12+ ou 20.19+:

```sh
npm ci
npm run dev
```

`npm test` verifica os cálculos IPv4 e o desbloqueio das missões. `npm run build` gera o site estático em `dist/`. Para abrir sem servidor, rode `npm run offline` e abra `dist/Subnet-Lab.html` no navegador.

O cálculo de máscaras segue a [explicação da Alura](https://www.aluracursos.com/blog/como-calcular-mascaras-de-subred-de-forma-simple).

## Simulador de rede

Abra **Simulador** ou clique num dispositivo no mapa da escola. A bancada tem três portas de roteador e seis PCs. Edite IP, máscara e gateway, aplique a configuração e teste um ping entre dois PCs.

- **Encontre as falhas** apresenta três erros iniciais de endereçamento para diagnosticar pelas dicas do ping.
- **Monte do zero** deixa as configurações em branco para praticar VLSM. Valide a topologia inteira ao fim.

O modelo é local e didático. As três LANs são cabeadas e o único roteador encaminha entre redes diretamente conectadas. Cada cenário salva sua própria configuração no navegador.

Em **Monte do zero**, arraste o roteador, os switches e os PCs para a bancada. No celular, use o clique na bandeja para adicionar. Use **Ligar cabos**, escolha uma porta LAN e selecione as duas pontas de cada cabo. A bancada cobra a ligação roteador–switch–PC e verifica o cabeamento antes dos pings e da validação IPv4. É possível mover um dispositivo focado com as setas e remover ligações na lista de cabos.

## Lista guiada da disciplina

No **Simulador**, abra **Lista guiada · FLSM e VLSM**. As três questões reproduzem blocos, setores e demandas da *Lista de Exercícios - Planejamento de Rede*. O modo **VLSM da lista** gera a ficha de entrega com rede, CIDR, máscara, primeiro host, último host e broadcast. O treino **FLSM** usa os mesmos dados, com blocos iguais e progresso separado.

Confira o cabeamento para liberar a configuração. Depois, valide a configuração e envie um ping entre setores para abrir a ficha. As dicas indicam qual regra aplicar. O CSV fica disponível após a ficha correta.
