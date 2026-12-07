import Link from 'next/link'

export type ContentCardItem = {
  href: string
  eyebrow: string
  title: string
  summary: string
  meta?: string
  tags?: string[]
}

export function ContentCard({ item }: { item: ContentCardItem }) {
  return (
    <article className="content-card">
      <p className="eyebrow">{item.eyebrow}</p>
      <h3><Link href={item.href}>{item.title}</Link></h3>
      <p>{item.summary}</p>
      {item.meta ? <span className="pill">{item.meta}</span> : null}
      {item.tags?.length ? (
        <div className="content-tags">
          {item.tags.map((tag) => <span key={tag}>{tag}</span>)}
        </div>
      ) : null}
      <Link className="link" href={item.href}>查看详情 <span aria-hidden="true">↗</span></Link>
    </article>
  )
}
