import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const port = Number(process.env.PORT || 3001)
const host = process.env.HOST || '127.0.0.1'

app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))

const frontendDirectory = path.join(__dirname, '..', 'dist')
if (fs.existsSync(frontendDirectory)) {
  app.use(express.static(frontendDirectory))
  app.get('*', (request, response, next) => {
    if (request.path.startsWith('/api/')) return next()
    response.sendFile(path.join(frontendDirectory, 'index.html'))
  })
}

export function startServer(options = {}) {
  const serverHost = options.host ?? host
  const serverPort = options.port ?? port

  const server = app.listen(serverPort, serverHost, () => {
    const address = server.address()
    console.log(`Touren Manager listening on http://${serverHost}:${typeof address === 'object' && address ? address.port : serverPort}`)
  })

  return server
}

const isMainModule = process.argv[1]
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url

if (isMainModule) {
  startServer()
}
