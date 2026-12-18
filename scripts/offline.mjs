import { readFile, writeFile } from 'node:fs/promises'

const dist = new URL('../dist/', import.meta.url)
const index = await readFile(new URL('index.html', dist), 'utf8')
const scripts = /<script type="module"[^>]*src="\/(assets\/[^"]+)"[^>]*><\/script>/
const script = index.match(scripts)?.[1]
if (!script || !index.includes('id="subnet-styles"')) throw new Error('Não encontrei os arquivos do build. Rode npm run build primeiro.')

const javascript = await readFile(new URL(script, dist), 'utf8')
const offline = index
  .replace(scripts, () => '<script type="module">' + javascript.replace(/<\/script/gi, '<\\/script') + '</script>')

await writeFile(new URL('Subnet-Lab.html', dist), offline)
console.log('Versão offline: dist/Subnet-Lab.html')
