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
      <div className="content-card-top">
        <span className="content-eyebrow">{item.eyebrow}</span>
        {item.meta ? <span className="content-meta">{item.meta}</span> : null}
      </div>
      <h2><Link href={item.href}>{item.title}</Link></h2>
      <p>{item.summary}</p>
      {item.tags?.length ? (
        <div className="content-tags">
          {item.tags.map((tag) => <span key={tag}>{tag}</span>)}
        </div>
      ) : null}
      <Link className="content-card-link" href={item.href}>查看详情 <span aria-hidden="true">↗</span></Link>
    </article>
  )
}
