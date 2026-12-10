import { notFound } from 'next/navigation'
import { CourseLearningClient } from '@/components/CourseLearningClient'
import { SiteShell } from '@/components/SiteShell'

type PageArgs = { params: Promise<{ courseId: string }> }

export const dynamic = 'force-dynamic'

export default async function CourseLearningPage({ params }: PageArgs) {
  const { courseId: rawId } = await params
  const courseId = Number(rawId)
  if (!Number.isSafeInteger(courseId) || courseId < 1) notFound()

  return (
    <SiteShell>
      <CourseLearningClient courseId={courseId} />
    </SiteShell>
  )
}
