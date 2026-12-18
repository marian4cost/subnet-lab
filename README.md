# Subnet Lab

Aula interativa em React sobre máscaras e sub-redes IPv4. São 11 etapas com uma explicação breve, um exemplo e um exercício imediatamente após o conceito.

## Rodar localmente

Com Node.js 22.12+ ou 20.19+:

```sh
npm ci
npm run dev
```

`npm test` verifica os cálculos IPv4. `npm run build` gera o site estático em `dist/`. Para abrir sem servidor, rode `npm run offline` e abra `dist/Subnet-Lab.html` no navegador.

## Estrutura da aula

- **Bits e máscaras** converte binário, prefixos e máscaras decimais.
- **Limites da sub-rede** calcula a capacidade, a rede, o broadcast e a faixa de hosts.
- **Planejamento com VLSM** escolhe e alinha blocos, com um exercício de alocação completo.
- **Laboratório** mantém a prática livre de máscaras, FLSM e encaminhamento.

O progresso é guardado por exercício neste navegador. Use o sumário ou o seletor de etapas para revisar um conceito.

## Referências de design e ensino

- [Curso de Arduino da Mariana](https://arduino-programming-course.mage.dev.br/cursos/arduino/estudar/) · Tela clara, título grande do slide, seletor de etapas acima, navegação embaixo e painel técnico escuro para o exemplo.
- [H5P Course Presentation](https://h5p.org/presentation) · Exercício inserido na apresentação.
- [OpenDSA, Virginia Tech](https://opendsax.cs.vt.edu/home/about) · Simulações que o estudante controla, como revelar a alocação de um bloco por vez.
- [Runestone Academy](https://runestone.academy/ns/books/published/pretextguide/topic-interactive-exercises.html) · Dicas e devolutiva imediata para respostas de formatos diferentes.
- [Alura](https://www.aluracursos.com/blog/como-calcular-mascaras-de-subred-de-forma-simple) · Método de conversão da máscara por pesos binários e cálculo do tamanho do bloco.
