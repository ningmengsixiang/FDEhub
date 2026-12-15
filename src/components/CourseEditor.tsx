'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Section = { id?: number | string; title: string; description?: string; sortOrder: number; status: 'draft' | 'published' }
type Lesson = { id?: number | string; sectionIndex: number; title: string; lessonType: 'video' | 'article' | 'external'; videoUrl?: string; externalUrl?: string; articleText?: string; durationMinutes?: number; sortOrder: number; status: 'draft' | 'published' }
type Course = { id: number | string; title: string; slug: string; summary: string; level?: string; instructorName?: string; durationMinutes?: number | null; status?: string; coverImageId?: number | string | null; coverImageUrl?: string; coverImageScanStatus?: string; coverImageIsPublic?: boolean }

export function CourseEditor({ initialCourse, initialSections, initialLessons }: { initialCourse: Course; initialSections: Section[]; initialLessons: Lesson[] }) {
  const router = useRouter()
  const [course, setCourse] = useState({ title: initialCourse.title, slug: initialCourse.slug, summary: initialCourse.summary, level: initialCourse.level || 'beginner', instructorName: initialCourse.instructorName || '', durationMinutes: Number(initialCourse.durationMinutes || 0), coverImageId: initialCourse.coverImageId ? String(initialCourse.coverImageId) : '', coverImageUrl: initialCourse.coverImageUrl || '', coverImageScanStatus: initialCourse.coverImageScanStatus || '', coverImageIsPublic: Boolean(initialCourse.coverImageIsPublic), status: initialCourse.status === 'published' ? 'published' as const : 'draft' as const })
  const [sections, setSections] = useState<Section[]>(initialSections.map((item) => ({ ...item, status: item.status === 'published' ? 'published' as const : 'draft' as const })))
  const [lessons, setLessons] = useState<Lesson[]>(initialLessons.map((item) => ({ ...item, sectionIndex: Math.max(0, item.sectionIndex), lessonType: item.lessonType || 'article', articleText: item.articleText || '', status: item.status === 'published' ? 'published' as const : 'draft' as const })))
  const [busy, setBusy] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [coverBusy, setCoverBusy] = useState(false)
  const [deletedSectionIds, setDeletedSectionIds] = useState<number[]>([])
  const [deletedLessonIds, setDeletedLessonIds] = useState<number[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= sections.length) return
    setSections((items) => { const next = [...items]; [next[index], next[target]] = [next[target], next[index]]; return next.map((item, i) => ({ ...item, sortOrder: i + 1 })) })
    setLessons((items) => items.map((item) => ({ ...item, sectionIndex: item.sectionIndex === index ? target : item.sectionIndex === target ? index : item.sectionIndex })))
  }
  function removeSection(index: number) {
    const removed = sections[index]
    const removedLessons = lessons.filter((lesson) => lesson.sectionIndex === index)
    setDeletedSectionIds((ids) => removed?.id ? [...new Set([...ids, Number(removed.id)])] : ids)
    setDeletedLessonIds((ids) => [...new Set([...ids, ...removedLessons.flatMap((lesson) => lesson.id ? [Number(lesson.id)] : [])])])
    setSections((items) => items.filter((_, i) => i !== index).map((item, i) => ({ ...item, sortOrder: i + 1 })))
    setLessons((items) => items.filter((lesson) => lesson.sectionIndex !== index).map((lesson) => ({ ...lesson, sectionIndex: lesson.sectionIndex > index ? lesson.sectionIndex - 1 : lesson.sectionIndex })))
  }
  function removeLesson(index: number) {
    const removed = lessons[index]
    setDeletedLessonIds((ids) => removed?.id ? [...new Set([...ids, Number(removed.id)])] : ids)
    setLessons((items) => items.filter((_, i) => i !== index).map((item, i) => ({ ...item, sortOrder: i + 1 })))
  }
  function updateSection(index: number, patch: Partial<Section>) { setSections((items) => items.map((item, i) => i === index ? { ...item, ...patch } : item)) }
  function updateLesson(index: number, patch: Partial<Lesson>) { setLessons((items) => items.map((item, i) => i === index ? { ...item, ...patch } : item)) }
  async function uploadCover(file: File | null) {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) {
      setError('封面仅支持 JPG、PNG、WebP 或 AVIF 图片。')
      return
    }
    setCoverBusy(true); setError(''); setMessage('')
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('_payload', JSON.stringify({ altText: course.title + '课程封面' }))
      const response = await fetch('/api/media', { method: 'POST', credentials: 'same-origin', body: form })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.errors?.[0]?.message || result?.message || '封面上传失败。')
      const media = result.doc || result.data?.doc || result.data || result
      if (!media.id) throw new Error('上传成功，但服务器未返回媒体编号。')
      setCourse((value) => ({ ...value, coverImageId: String(media.id), coverImageUrl: media.url || '', coverImageScanStatus: media.scanStatus || 'pending', coverImageIsPublic: Boolean(media.isPublic) }))
      setMessage('封面已上传。安全扫描和公开权限通过后，才能随课程公开发布。')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '封面上传失败，请稍后重试。')
    } finally { setCoverBusy(false) }
  }
  async function save(status: 'draft' | 'published') {
    setBusy(true); setError(''); setMessage('')
    try {
      const response = await fetch('/api/v1/admin/courses/' + initialCourse.id, { method: 'PATCH', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ course: { ...course, status }, sections, lessons, deletedSectionIds, deletedLessonIds }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.message || '保存课程失败。')
      setCourse((value) => ({ ...value, status }))
      setSections((items) => items.map((item) => ({ ...item, status })))
      setLessons((items) => items.map((item) => ({ ...item, status })))
      setMessage(status === 'published' ? '课程已发布，公开课程目录将展示该课程。' : '课程草稿已保存。')
      router.refresh()
    } catch (reason) { setError(reason instanceof Error ? reason.message : '保存失败，请稍后重试。') }
    finally { setBusy(false) }
  }
  return <main className="course-editor">
    <header className="course-editor-header"><div><p className="eyebrow">FDEHUB · ACADEMY CONTENT STUDIO</p><h1>课程内容编辑器</h1><p>管理课程信息、章节目录与课时内容。课程状态：{initialCourse.status === 'published' ? '已发布' : '草稿'}</p></div><div className="course-editor-header-actions"><button type="button" onClick={() => setShowPreview((value) => !value)}>{showPreview ? '关闭学员预览' : '学员视角预览'}</button><Link href="/learning-ops">返回运营中心 ↗</Link></div></header>
    <section className="course-editor-panel"><div className="course-editor-section-title"><div><span>01 / COURSE</span><h2>课程基本信息</h2></div><span className="course-editor-free">免费课程</span></div>
            <div className="course-editor-cover">
        <div className="course-editor-cover-preview">{course.coverImageUrl ? <img src={course.coverImageUrl} alt="课程封面预览" /> : <span className="material-symbols-rounded">image</span>}</div>
        <div className="course-editor-cover-fields"><label>课程封面上传<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={coverBusy} onChange={(event) => void uploadCover(event.target.files?.[0] || null)} /></label>
          <p>{coverBusy ? '正在上传封面…' : course.coverImageId ? '已关联封面 · ' + (course.coverImageScanStatus === 'clean' && course.coverImageIsPublic ? '已通过安全检查并公开' : '等待管理员完成安全审核与公开设置') : '建议使用 16:9 图片，支持 JPG、PNG、WebP、AVIF。'}</p>
          {course.coverImageId ? <button type="button" disabled={busy || coverBusy} onClick={() => setCourse((value) => ({ ...value, coverImageId: '', coverImageUrl: '', coverImageScanStatus: '', coverImageIsPublic: false }))}>移除封面关联</button> : null}
        </div>
      </div>
      <div className="course-editor-grid"><label>课程名称<input value={course.title} onChange={(e) => setCourse({ ...course, title: e.target.value })} /></label><label>课程标识<input value={course.slug} onChange={(e) => setCourse({ ...course, slug: e.target.value })} /></label><label>课程难度<select value={course.level} onChange={(e) => setCourse({ ...course, level: e.target.value })}><option value="beginner">入门</option><option value="intermediate">进阶</option><option value="advanced">高级</option></select></label><label>讲师<input value={course.instructorName} onChange={(e) => setCourse({ ...course, instructorName: e.target.value })} /></label><label>预计学习时长（分钟）<input type="number" min="0" value={course.durationMinutes} onChange={(e) => setCourse({ ...course, durationMinutes: Number(e.target.value) })} /></label><label className="course-editor-full">课程简介<textarea rows={3} value={course.summary} onChange={(e) => setCourse({ ...course, summary: e.target.value })} /></label></div>
    </section>
    {showPreview ? <section className="course-editor-preview" aria-label="学员视角课程预览">
      <div className="course-editor-preview-top"><span className="cyber-label">STUDENT PREVIEW · LIVE DRAFT</span><span>预览包含尚未保存的修改</span></div>
      <p className="eyebrow">FDE ACADEMY · COURSE</p><h2>{course.title || '未命名课程'}</h2><p className="course-editor-preview-summary">{course.summary || '尚未填写课程简介。'}</p>
      <div className="course-editor-preview-meta"><span>{course.level === 'beginner' ? '入门' : course.level === 'intermediate' ? '进阶' : '高级'}</span><span>{course.instructorName || 'FDEhub 学院'}</span><span>{course.durationMinutes || '—'} 分钟</span><span>免费</span></div>
      <div className="course-editor-preview-syllabus"><h3>课程大纲</h3>
        {sections.length ? sections.map((section, sectionIndex) => <article key={section.id || 'preview-section-' + sectionIndex}>
          <h4><span>{String(sectionIndex + 1).padStart(2, '0')}</span>{section.title || '未命名章节'}</h4>
          {section.description ? <p>{section.description}</p> : null}
          <ol>{lessons.filter((lesson) => lesson.sectionIndex === sectionIndex).map((lesson, lessonIndex) => <li key={lesson.id || 'preview-lesson-' + lessonIndex}>
            <strong>{lesson.title || '未命名课时'}</strong><span>{lesson.lessonType === 'video' ? '视频课时' : lesson.lessonType === 'external' ? '外部课程' : '图文课时'}{lesson.durationMinutes ? ' · ' + lesson.durationMinutes + ' 分钟' : ''}</span>
            {lesson.lessonType === 'article' && lesson.articleText ? <p>{lesson.articleText.slice(0, 320)}{lesson.articleText.length > 320 ? '…' : ''}</p> : null}
            {lesson.lessonType === 'video' ? <small>{lesson.videoUrl ? '已配置视频地址' : '尚未配置视频地址'}</small> : null}
            {lesson.lessonType === 'external' ? <small>{lesson.externalUrl ? '已配置外部课程地址' : '尚未配置外部课程地址'}</small> : null}
          </li>)}</ol>
        </article>) : <p>尚未添加课程章节。</p>}
      </div>
    </section> : null}
    <section className="course-editor-panel"><div className="course-editor-section-title"><div><span>02 / CURRICULUM</span><h2>章节目录</h2></div><button type="button" onClick={() => setSections((items) => [...items, { title: '', description: '', sortOrder: items.length + 1, status: 'draft' }])}>＋ 添加章节</button></div>
      {sections.map((section, index) => <div className="course-editor-item" key={section.id || 'section-' + index}><div className="course-editor-item-head"><strong>章节 {index + 1}</strong><div><button type="button" disabled={index === 0} onClick={() => moveSection(index, -1)}>上移</button><button type="button" disabled={index === sections.length - 1} onClick={() => moveSection(index, 1)}>下移</button><button type="button" onClick={() => removeSection(index)}>移除章节</button></div></div><label>章节名称<input value={section.title} onChange={(e) => updateSection(index, { title: e.target.value })} placeholder="输入章节名称" /></label><label>章节说明<textarea rows={2} value={section.description || ''} onChange={(e) => updateSection(index, { description: e.target.value })} /></label></div>)}
      {!sections.length ? <p className="course-editor-empty">尚未添加章节，请先建立课程目录。</p> : null}
    </section>
    <section className="course-editor-panel"><div className="course-editor-section-title"><div><span>03 / LESSONS</span><h2>课时内容</h2></div><button type="button" disabled={!sections.length} onClick={() => setLessons((items) => [...items, { sectionIndex: 0, title: '', lessonType: 'video', sortOrder: items.length + 1, status: 'draft' }])}>＋ 添加课时</button></div>
      {lessons.map((lesson, index) => <div className="course-editor-item" key={lesson.id || 'lesson-' + index}><div className="course-editor-item-head"><strong>课时 {index + 1}</strong><div><span>{lesson.id ? '已保存课时' : '新课时'}</span><button type="button" onClick={() => removeLesson(index)}>移除课时</button></div></div><div className="course-editor-grid"><label>课时名称<input value={lesson.title} onChange={(e) => updateLesson(index, { title: e.target.value })} /></label><label>所属章节<select value={lesson.sectionIndex} onChange={(e) => updateLesson(index, { sectionIndex: Number(e.target.value) })}>{sections.map((section, i) => <option key={section.id || i} value={i}>{section.title || '未命名章节 ' + (i + 1)}</option>)}</select></label><label>内容形式<select value={lesson.lessonType} onChange={(e) => updateLesson(index, { lessonType: e.target.value as Lesson['lessonType'] })}><option value="video">视频</option><option value="article">图文</option><option value="external">外部课程链接</option></select></label><label>时长（分钟）<input type="number" min="0" value={lesson.durationMinutes || 0} onChange={(e) => updateLesson(index, { durationMinutes: Number(e.target.value) })} /></label>
      {lesson.lessonType === 'video' ? <label className="course-editor-full">视频地址<input type="url" value={lesson.videoUrl || ''} onChange={(e) => updateLesson(index, { videoUrl: e.target.value })} placeholder="https://.../lesson.mp4" /></label> : null}
      {lesson.lessonType === 'external' ? <label className="course-editor-full">外部课程地址<input type="url" value={lesson.externalUrl || ''} onChange={(e) => updateLesson(index, { externalUrl: e.target.value })} placeholder="https://..." /></label> : null}
      {lesson.lessonType === 'article' ? <label className="course-editor-full">图文正文（支持纯文本分段）<textarea rows={7} value={lesson.articleText || ''} onChange={(e) => updateLesson(index, { articleText: e.target.value })} placeholder="输入图文课程正文，段落之间空一行。" /></label> : null}</div></div>)}
      {!lessons.length ? <p className="course-editor-empty">尚未添加课时。课程发布至少需要一个已发布课时。</p> : null}
    </section>
    <section className="course-editor-actions"><div><strong>发布前检查</strong><p>发布时系统会校验章节、课时、内容格式与角色权限。删除操作仅审核角色可执行；已有学习记录的课时不可直接删除。所有课程均为免费。</p></div><div>{error ? <p className="course-editor-error" role="alert">{error}</p> : null}{message ? <p className="course-editor-success" role="status">{message}</p> : null}<button type="button" disabled={busy} onClick={() => void save('draft')}>{busy ? '正在保存…' : '保存草稿'}</button><button type="button" className="learning-ops-primary" disabled={busy} onClick={() => void save('published')}>{busy ? '正在处理…' : '保存并发布'}</button></div></section>
  </main>
}
