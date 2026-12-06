export function EmptyState({
  title = '内容正在准备中',
  description = '编辑团队正在整理经过验证的 FDE 工程内容，稍后再来看看。',
}: {
  title?: string
  description?: string
}) {
  return (
    <div className="empty-state">
      <span className="empty-state-mark">F</span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  )
}
