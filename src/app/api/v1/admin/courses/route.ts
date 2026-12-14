import { NextRequest, NextResponse } from 'next/server'
import { canAuthorContent } from '@/access/rbac'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const payload = await getPayloadClient()
    const auth = await payload.auth({ headers: request.headers, canSetHeaders: false })
    if (!canAuthorContent(auth.user)) return NextResponse.json({ error: { message: '没有课程创建权限。' } }, { status: 403 })
    const body = await request.json() as Record<string, unknown>
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const slug = typeof body.slug === 'string' ? body.slug.trim() : ''
    const summary = typeof body.summary === 'string' ? body.summary.trim() : ''
    if (!title || !slug || !summary) return NextResponse.json({ error: { message: '课程名称、课程标识和课程简介为必填项。' } }, { status: 422 })
    const course = await payload.create({
      collection: 'courses',
      user: auth.user,
      overrideAccess: false,
      data: { title, slug, summary, level: 'beginner', priceType: 'free', status: 'draft' },
    })
    return NextResponse.json({ data: { id: course.id } }, { status: 201 })
  } catch (error) {
    const message = error instanceof Error ? error.message : '创建课程失败，请稍后重试。'
    return NextResponse.json({ error: { message } }, { status: 400 })
  }
}
