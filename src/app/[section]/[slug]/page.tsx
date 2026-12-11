import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { LexicalRenderer } from '@/components/LexicalRenderer'
import { PrototypeResourceActions } from '@/components/PrototypeResourceActions'
import { MemberContentActions } from '@/components/MemberContentActions'
import type { MemberContentType } from '@/server/member-content-types'
import { CommunityEngagementPanel } from '@/components/CommunityEngagementPanel'
import { CommunityAuthorFollowButton } from '@/components/CommunityAuthorFollowButton'
import { SiteShell } from '@/components/SiteShell'
import { getPublicDetail, type PublicSection } from '@/server/public-detail'

type PageArgs = { params: Promise<{ section: string; slug: string }> }

export const dynamic = 'force-dynamic'

const sectionLabels: Record<PublicSection, string> = {
  academy: 'FDE 学院',
  engineering: '工程实践',
  delivery: '交付中心',
  resources: '资源中心',
  community: '社区',
}

const sectionRoutes: Record<PublicSection, string> = {
  academy: '/academy',
  engineering: '/engineering',
  delivery: '/delivery',
  resources: '/resources',
  community: '/community',
}

function safeExternalUrl(value: string | undefined): string | undefined {
  if (!value) return undefined
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : undefined
  } catch {
    return undefined
  }
}

async function loadPage(params: PageArgs['params']) {
  const { section, slug } = await params
  if (!Object.hasOwn(sectionLabels, section)) return null
  return {
    section: section as PublicSection,
    slug,
    item: await getPublicDetail(section as PublicSection, slug),
  }
}

export async function generateMetadata({ params }: PageArgs): Promise<Metadata> {
  const page = await loadPage(params)
  if (!page?.item) return { title: '内容不存在｜FDEhub' }
  return {
    title: page.item.title,
    description: page.item.summary || page.item.excerpt || 'FDEhub 工程知识与实践内容。',
  }
}

export default async function PublicDetailPage({ params }: PageArgs) {
  const page = await loadPage(params)
  if (!page?.item) notFound()

  const item = page.item
  const section = page.section
  const backHref = sectionRoutes[section]
  const contentTypeBySection: Record<PublicSection, MemberContentType> = {
    academy: 'content', engineering: 'playbooks', delivery: 'cases', resources: 'resources', community: 'community-posts',
  }
  const canSaveMemberContent = /^[1-9]\d{0,9}$/.test(String(item.id))
  const communityAuthor = item.author && typeof item.author === 'object'
    ? item.author as Record<string, unknown>
    : null
  const communityAuthorIDValue = communityAuthor?.id ?? item.author
  const communityAuthorID = /^[1-9]\d{0,9}$/.test(String(communityAuthorIDValue ?? ''))
    ? String(communityAuthorIDValue)
    : null
  const publishedDate = item.publishedAt
    ? new Date(item.publishedAt).toLocaleDateString('zh-CN')
    : undefined

  return (
    <SiteShell>
      <section className="page-hero"><div className="wrap">
        <div className="breadcrumbs"><Link href="/">首页</Link><span>/</span><Link href={backHref}>{sectionLabels[section]}</Link><span>/</span><span>内容详情</span></div>
        <p className="eyebrow">{item.prototypeEyebrow || sectionLabels[section].toUpperCase()}</p>
        <h1>{item.title}</h1>
        <p className="lead">{item.summary || item.excerpt}</p>
        <div className="article-meta">
          {item.prototypeMeta ? <span>{item.prototypeMeta}</span> : null}
          {!item.prototypeMeta && publishedDate ? <span>发布时间：{publishedDate}</span> : null}
          {!item.prototypeMeta && item.industry ? <span>所属行业：{item.industry}</span> : null}
          {!item.prototypeMeta ? <span>FDEhub 内容库</span> : null}
        </div>
        <div className="action-row">
          {canSaveMemberContent ? <MemberContentActions targetType={contentTypeBySection[section]} targetId={String(item.id)} returnTo={`/${section}/${page.slug}`} /> : null}
          {section === 'delivery' ? <span className="pill orange">{item.caseKind === 'simulated' ? '模拟案例' : '参考分析'}</span> : null}
          {section === 'resources' && item.prototypeSections?.length ? <PrototypeResourceActions title={item.title} summary={item.summary || ''} sections={item.prototypeSections} /> : null}
          {section === 'resources' && safeExternalUrl(item.sourceUrl) ? <a className="site-button" href={safeExternalUrl(item.sourceUrl)} target="_blank" rel="noopener noreferrer nofollow">官方来源 ↗</a> : null}
          {section === 'resources' && item.downloadable && item.licenseStatus === 'approved' && item.securityReviewedAt ? (
            <a className="site-button site-button-primary" href={`/api/v1/resources/${encodeURIComponent(item.slug || page.slug)}/download`}>下载资源 ↗</a>
          ) : null}
          {section === 'delivery' ? <Link className="site-button site-button-primary" href="/consulting">讨论类似业务场景 ↗</Link> : null}
          {section === 'engineering' ? <><Link className="site-button" href="/resources/agent-project-doc-template">相关模板与资源</Link><Link className="site-button site-button-primary" href="/consulting">讨论落地问题 ↗</Link></> : null}
        </div>
      </div></section>

      <section className="section"><div className="wrap content-layout">
        <article className="article">
          {section === 'delivery' && item.prototypeSections?.length ? (
            <div className="article-body">
              {item.prototypeSections.map((entry, index) => (
                <section key={entry.heading}>
                  <h2 id={"case-section-" + (index + 1)}>{String(index + 1).padStart(2, "0")} · {entry.heading}</h2>
                  {entry.body ? <p>{entry.body}</p> : null}
                  {entry.items?.length ? <ul>{entry.items.map((value) => <li key={value}>{value}</li>)}</ul> : null}
                </section>
              ))}
              <div className="callout"><strong>案例使用说明</strong>本案例为原型中的模拟或参考分析内容，用于展示 FDE 的问题分析与交付方法，不代表真实客户项目或真实经营数据。</div>
            </div>
          ) : section === 'delivery' ? (
            <div className="article-body">
              {item.industry ? <p><strong>所属行业：</strong>{item.industry}</p> : null}
              <h2 id="business-problem">业务问题</h2><LexicalRenderer data={item.problem} />
              <h2 id="solution">解决方案</h2><LexicalRenderer data={item.solution} />
              <h2 id="implementation">实施过程</h2><LexicalRenderer data={item.implementation} />
              {item.outcomes?.length ? (
                <>
                  <h2 id="outcomes">交付结果</h2>
                  <ul>{item.outcomes.map((outcome, index) => (
                    <li key={index}><strong>{String(outcome.metric || '指标')}：</strong>{String(outcome.value || '')}{outcome.method ? `（${String(outcome.method)}）` : ''}</li>
                  ))}</ul>
                </>
              ) : null}
              <div className="callout"><strong>案例使用说明</strong>
                {item.caseKind === 'simulated'
                  ? '本案例为模拟示例，用于展示 FDE 问题分析与交付方法，不代表真实客户项目或实际经营数据。'
                  : item.caseKind === 'reference_analysis'
                    ? '本案例为公开资料参考分析，相关结论应结合原始资料与实际业务场景验证。'
                    : '本案例已通过授权与脱敏流程，展示时仍应遵守授权范围。'}
              </div>
            </div>
          ) : section === 'engineering' && item.prototypeSections?.length ? (
            <div className="article-body">
              <div className="callout"><strong>核心原则</strong>{item.prototypePrinciple || "从业务任务、执行边界和可验证结果出发设计工程方案。"}</div>
              {item.prototypeSections.map((entry, index) => (
                <section key={entry.heading}>
                  <h2 id={"guide-section-" + (index + 1)}>{entry.heading}</h2>
                  {entry.body ? <p>{entry.body}</p> : null}
                  {entry.items?.length ? <ul className={index === 5 ? "checklist" : undefined}>{entry.items.map((value) => <li key={value}>{value}</li>)}</ul> : null}
                  {index === 2 ? <blockquote>Agent 可以负责理解和规划，但系统权限与关键业务约束必须由可验证的服务端逻辑执行。</blockquote> : null}
                </section>
              ))}
              <div className="action-row"><Link className="site-button" href="/resources/agent-project-doc-template">Agent 项目模板</Link><Link className="site-button site-button-primary" href="/consulting">探讨企业落地方案</Link></div>
            </div>
          ) : section === 'engineering' ? (
            <div className="article-body">
              {item.scope ? <p>{item.scope}</p> : null}
              {item.prerequisites?.length ? (
                <><h2 id="prerequisites">前置条件</h2><ul>{item.prerequisites.map((entry, index) => <li key={index}>{String(entry.item || '')}</li>)}</ul></>
              ) : null}
              {item.steps?.map((step, index) => (
                <section key={index}>
                  <h2 id={`step-${index + 1}`}>{index + 1}. {String(step.heading || '实施步骤')}</h2>
                  <LexicalRenderer data={step.body} />
                  {step.verification ? <p><strong>验证方式：</strong>{String(step.verification)}</p> : null}
                </section>
              ))}
              {item.risks?.length ? (
                <><h2 id="risks">风险与注意事项</h2><ul>{item.risks.map((risk, index) => <li key={index}>{String(risk.description || '')}</li>)}</ul></>
              ) : null}
              <div className="action-row"><Link className="site-button" href="/resources">查找相关模板与资源</Link><Link className="site-button site-button-primary" href="/consulting">讨论落地问题</Link></div>
            </div>
          ) : section === 'resources' && item.prototypeSections?.length ? (
            <div className="article-body">
              <h2 id="resource-summary">资源说明</h2><p>{item.summary}</p>
              {item.prototypeSections.map((entry) => (
                <section key={entry.heading}>
                  <h2>{entry.heading}</h2>
                  {entry.code ? <pre>{entry.body}</pre> : <p>{entry.body}</p>}
                </section>
              ))}
              <div className="callout"><strong>资源使用说明</strong>本页展示的是产品原型中的示例模板内容。正式下载前仍需完成来源、版本、许可证与安全检查。</div>
            </div>
          ) : section === 'resources' ? (
            <div className="article-body">
              <h2 id="resource-summary">资源说明</h2><p>{item.summary}</p>
              {item.licenseName ? <p><strong>许可证：</strong>{item.licenseName}</p> : null}
              {safeExternalUrl(item.sourceUrl) ? <p><a href={safeExternalUrl(item.sourceUrl)} target="_blank" rel="noopener noreferrer nofollow">打开官方来源 ↗</a></p> : null}
              {item.downloadable && item.licenseStatus === 'approved' && item.securityReviewedAt ? (
                <p><a className="site-button site-button-primary" href={`/api/v1/resources/${encodeURIComponent(item.slug || page.slug)}/download`}>下载资源</a></p>
              ) : <div className="callout"><strong>资源说明</strong>当前资源仅提供来源信息，下载文件尚未完成许可证和安全审核，暂未开放下载。</div>}
            </div>
          ) : (
            <div className="article-body"><LexicalRenderer data={item.body} /></div>
          )}
          {section === 'community' && communityAuthorID ? (
            <CommunityAuthorFollowButton
              memberId={communityAuthorID}
              returnTo={`/community/${encodeURIComponent(item.slug || page.slug)}`}
              initialDisplayName={typeof communityAuthor?.displayName === 'string' ? communityAuthor.displayName : undefined}
              initialJobTitle={typeof communityAuthor?.jobTitle === 'string' ? communityAuthor.jobTitle : undefined}
            />
          ) : null}
          {section === 'community' && /^[1-9]\d{0,9}$/.test(String(item.id)) ? (
            <CommunityEngagementPanel
              postId={String(item.id)}
              returnTo={`/community/${encodeURIComponent(item.slug || page.slug)}`}
            />
          ) : null}
          <div className="action-row detail-footer">
            <Link className="site-button" href={backHref}>← 返回{sectionLabels[section]}</Link>
            {section === 'engineering' ? <Link className="site-button site-button-primary" href="/community/submit">分享你的实践</Link> : null}
            {section === 'resources' ? <Link className="site-button site-button-primary" href="/community/submit">分享你的资源</Link> : null}
          </div>
        </article>

        <aside className="toc">
          <h3>{section === 'delivery' ? '案例信息' : section === 'engineering' ? '本篇目录' : section === 'resources' ? '资源信息' : '内容信息'}</h3>
          {section === 'delivery' ? <p className="hint">{item.prototypeMeta || ("案例类型：" + (item.caseKind === 'simulated' ? '模拟案例' : item.caseKind === 'reference_analysis' ? '参考资料分析' : '授权案例'))}</p> : null}
          {section === 'engineering' && item.prototypeSections?.length ? (
            <nav>{item.prototypeSections.map((entry, index) => <a href={"#guide-section-" + (index + 1)} key={entry.heading}>{entry.heading}</a>)}</nav>
          ) : section === 'engineering' ? (
            <nav>
              {item.prerequisites?.length ? <a href="#prerequisites">前置条件</a> : null}
              {item.steps?.map((step, index) => <a href={`#step-${index + 1}`} key={index}>{index + 1}. {String(step.heading || '实施步骤')}</a>)}
              {item.risks?.length ? <a href="#risks">风险与注意事项</a> : null}
            </nav>
          ) : null}
          {section === 'resources' ? (
            <div className="toc-meta">
              {item.prototypeMeta ? <p>{item.prototypeMeta}</p> : null}
              <p><strong>许可证：</strong>{item.licenseName || '未提供'}</p>
              <p><strong>下载状态：</strong>{item.downloadable && item.licenseStatus === 'approved' && item.securityReviewedAt ? '已开放下载' : '暂未开放'}</p>
            </div>
          ) : null}
          {publishedDate ? <p className="hint">发布时间：{publishedDate}</p> : null}
          <div className="divider" />
          <span className="pill orange">RELATED</span>
          <Link href="/academy">FDE 知识中心</Link>
          <Link href="/engineering">工程实践</Link>
          <Link href="/resources">工具资料</Link>
          <Link href="/dashboard">我的工作台</Link>
        </aside>
      </div></section>
    </SiteShell>
  )
}
