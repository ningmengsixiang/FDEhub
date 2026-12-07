import { cp, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { spawn } from 'node:child_process'

const root = process.cwd()
const standaloneDir = path.join(root, '.next', 'standalone')
const staticSource = path.join(root, '.next', 'static')
const publicSource = path.join(root, 'public')

await mkdir(path.join(standaloneDir, '.next'), { recursive: true })
await cp(staticSource, path.join(standaloneDir, '.next', 'static'), {
  recursive: true,
  force: true,
})
await cp(publicSource, path.join(standaloneDir, 'public'), {
  recursive: true,
  force: true,
})

const server = spawn(process.execPath, ['server.js'], {
  cwd: standaloneDir,
  env: process.env,
  stdio: 'inherit',
})

server.on('error', (error) => {
  console.error('Failed to start the FDEhub standalone server:', error)
  process.exitCode = 1
})

server.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal)
    return
  }
  process.exitCode = code ?? 1
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (!server.killed) server.kill(signal)
  })
}
