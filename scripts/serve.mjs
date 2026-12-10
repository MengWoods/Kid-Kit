import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve, sep, extname} from 'node:path'
const root = resolve('dist')
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.woff2':'font/woff2'}
const port = Number(process.env.PORT ?? 4173)
createServer(async (req, res) => {
  try {
    const path = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname))
    if (path !== root && !path.startsWith(root + sep)) { res.writeHead(403).end(); return }
    const file = path === root ? resolve(root, 'index.html') : path
    const bytes = await readFile(file)
    res.writeHead(200, {'Content-Type':types[extname(file)] ?? 'application/octet-stream','Cache-Control':'no-cache'}).end(bytes)
  } catch { res.writeHead(404).end('Not found') }
}).listen(port, '127.0.0.1', () => console.log('KidKit at http://127.0.0.1:' + port))
