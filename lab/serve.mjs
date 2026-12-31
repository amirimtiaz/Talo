import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
const routes = {
  '/': 'text/html',
  '/lab.css': 'text/css',
  '/lab.js': 'text/javascript',
  '/talo.svg': 'image/svg+xml',
  '/licenses.txt': 'text/plain',
}
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  const chunk = /^\/chunks\/[a-zA-Z0-9_-]+\.js$/.test(path)
  if (!Object.hasOwn(routes, path) && !chunk) {
    res.writeHead(404)
    res.end()
    return
  }
  try {
    const data = await readFile('dist' + (path === '/' ? '/index.html' : path))
    res.writeHead(200, {
      'Content-Type': (chunk ? 'text/javascript' : routes[path]) + '; charset=utf-8',
    })
    res.end(data)
  } catch {
    res.writeHead(500)
    res.end('Run npm run build first.')
  }
}).listen(5173, '127.0.0.1', () => console.log('http://127.0.0.1:5173'))
