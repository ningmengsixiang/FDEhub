'use client'

import { useState } from 'react'

type Section = {
  heading: string
  body?: string
}

type Props = {
  title: string
  summary: string
  sections: Section[]
}

function markdown({ title, summary, sections }: Props) {
  return [
    '# ' + title,
    summary,
    ...sections.flatMap((section) => ['## ' + section.heading, section.body || '']),
  ].join('\n\n') + '\n'
}

export function PrototypeResourceActions(props: Props) {
  const [status, setStatus] = useState('')

  async function copySummary() {
    const value = props.title + '\n\n' + props.summary
    try {
      await navigator.clipboard.writeText(value)
      setStatus('资源摘要已复制。')
    } catch {
      const field = document.createElement('textarea')
      field.value = value
      field.setAttribute('readonly', '')
      field.style.position = 'absolute'
      field.style.left = '-10000px'
      document.body.append(field)
      field.select()
      const copied = document.execCommand('copy')
      field.remove()
      setStatus(copied ? '资源摘要已复制。' : '浏览器未授权复制，请手动选择页面内容。')
    }
  }

  function downloadMarkdown() {
    const blob = new Blob([markdown(props)], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = props.title.replace(/[^\p{L}\p{N}-]+/gu, '-') + '.md'
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus('示例 Markdown 文件已生成。')
  }

  return (
    <>
      <button className="outline-action" type="button" onClick={copySummary}>复制摘要</button>
      <button className="gold-action" type="button" onClick={downloadMarkdown}>下载示例 Markdown</button>
      <span className="sr-only" role="status" aria-live="polite">{status}</span>
    </>
  )
}
