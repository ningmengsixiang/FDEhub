import path from 'node:path'
import { withPayload } from '@payloadcms/next/withPayload'

const payloadConfigPath = path.resolve(process.cwd(), 'payload.config.ts')

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  webpack(config) {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@payload-config': payloadConfigPath,
    }
    return config
  },
}

export default withPayload(nextConfig)
