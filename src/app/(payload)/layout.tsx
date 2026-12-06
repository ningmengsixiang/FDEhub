import '@payloadcms/next/css'
import type { ServerFunctionClient } from 'payload'
import config from '@payload-config'
import {
  handleServerFunctions,
  RootLayout,
  generatePayloadMetadata,
  generatePayloadViewport,
} from '@payloadcms/next/layouts'
import { importMap } from './admin/importMap.js'

type Args = {
  children: React.ReactNode
}

export const generateMetadata = generatePayloadMetadata(config)
export const generateViewport = generatePayloadViewport

const serverFunction: ServerFunctionClient = async function (args) {
  'use server'
  return handleServerFunctions({
    ...args,
    config,
    importMap,
  })
}

export default function PayloadLayout({ children }: Args) {
  return (
    <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>
      {children}
    </RootLayout>
  )
}
