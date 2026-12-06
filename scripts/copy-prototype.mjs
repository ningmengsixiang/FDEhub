import { cp, mkdir, readdir, stat } from 'node:fs/promises'
import path from 'node:path'

const source = path.resolve(process.cwd(), 'prototype')
const destination = path.resolve(process.cwd(), 'public/prototype')
const allowedExtensions = new Set([
  '.html',
  '.css',
  '.js',
  '.svg',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.woff',
  '.woff2',
])

async function copyPublicFiles(from, to) {
  await mkdir(to, { recursive: true })
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const sourcePath = path.join(from, entry.name)
    const destinationPath = path.join(to, entry.name)
    if (entry.isDirectory()) {
      await copyPublicFiles(sourcePath, destinationPath)
    } else if (entry.isFile() && allowedExtensions.has(path.extname(entry.name).toLowerCase())) {
      await cp(sourcePath, destinationPath)
    }
  }
}

const sourceStats = await stat(source)
if (!sourceStats.isDirectory()) {
  throw new Error('Prototype source directory does not exist.')
}

await copyPublicFiles(source, destination)
console.log('FDEhub prototype copied to public/prototype.')
