import { readFile, writeFile } from 'node:fs/promises'

const dist = new URL('../dist/', import.meta.url)
const indexPath = new URL('index.html', dist)
const html = await readFile(indexPath, 'utf8')
const stylesheet = /<link\b[^>]*rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/
const match = html.match(stylesheet)
if (!match) throw new Error('Folha de estilos não encontrada no build do Vite.')

const css = await readFile(new URL(match[1].slice(1), dist), 'utf8')
await writeFile(indexPath, html.replace(stylesheet, () => '<style id="subnet-styles">' + css.replace(/<\/style/gi, '<\\/style') + '</style>'))
