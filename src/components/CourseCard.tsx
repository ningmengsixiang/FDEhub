import Link from 'next/link'
import type { PublishedCourseCard } from '@/server/public-courses'

const levelLabels = {
  beginner: '入门',
  intermediate: '进阶',
  advanced: '高级',
} as const

export function CourseCard({ course }: { course: PublishedCourseCard }) {
  return (
    <article className="content-card course-card">
      <div
        className="course-card-visual"
        style={course.coverImageUrl ? { backgroundImage: `linear-gradient(180deg,rgba(8,9,11,.08),rgba(8,9,11,.68)),url("${course.coverImageUrl}")` } : undefined}
        aria-hidden="true"
      >
        <span className="material-symbols-rounded">school</span>
        <span className="course-free-label">FREE · 免费</span>
      </div>
      <div className="course-card-copy">
        <p className="eyebrow">FDE ACADEMY · 免费课程</p>
        <h3><Link href={`/academy/courses/${course.id}`}>{course.title}</Link></h3>
        <p>{course.summary}</p>
        <div className="course-card-meta">
          <span>{levelLabels[course.level]}</span>
          <span>{course.durationMinutes > 0 ? `约 ${course.durationMinutes} 分钟` : '自主学习'}</span>
          <span>{course.instructorName}</span>
        </div>
        <Link className="link" href={`/academy/courses/${course.id}`}>开始学习 <span aria-hidden="true">↗</span></Link>
      </div>
    </article>
  )
}
