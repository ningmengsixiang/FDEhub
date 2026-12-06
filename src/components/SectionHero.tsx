export function SectionHero({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <section className="section-hero site-shell">
      <p className="site-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="site-lead">{description}</p>
    </section>
  )
}
