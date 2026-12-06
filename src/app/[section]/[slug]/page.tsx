import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { LexicalRenderer } from '@/components/LexicalRenderer'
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
  return (
    <SiteShell>
      <article className="content-detail">
        <header className="content-detail-head">
          <p className="site-eyebrow">{sectionLabels[section]}</p>
          <h1>{item.title}</h1>
          <p className="site-lead">{item.summary || item.excerpt}</p>
          {item.publishedAt ? (
            <p className="content-meta">{new Date(item.publishedAt).toLocaleDateString('zh-CN')}</p>
          ) : null}
        </header>

        {section === 'delivery' ? (
          <div className="content-detail-body">
            {item.industry ? <p><strong>行业：</strong>{item.industry}</p> : null}
            <h2>业务问题</h2><LexicalRenderer data={item.problem} />
            <h2>解决方案</h2><LexicalRenderer data={item.solution} />
            <h2>实施过程</h2><LexicalRenderer data={item.implementation} />
            {item.outcomes?.length ? (
              <>
                <h2>交付结果</h2>
                <ul>{item.outcomes.map((outcome, index) => (
                  <li key={index}>
                    <strong>{String(outcome.metric || '指标')}：</strong>
                    {String(outcome.value || '')}
                    {outcome.method ? `（${String(outcome.method)}）` : ''}
                  </li>
                ))}</ul>
              </>
            ) : null}
            <p className="note">案例类型：{item.caseKind === 'simulated' ? '模拟案例' : item.caseKind === 'reference_analysis' ? '公开资料分析' : '已授权案例'}</p>
          </div>
        ) : section === 'engineering' ? (
          <div className="content-detail-body">
            {item.scope ? <p>{item.scope}</p> : null}
            {item.prerequisites?.length ? (
              <>
                <h2>前置条件</h2>
                <ul>{item.prerequisites.map((entry, index) => <li key={index}>{String(entry.item || '')}</li>)}</ul>
              </>
            ) : null}
            {item.steps?.map((step, index) => (
              <section key={index}>
                <h2>{index + 1}. {String(step.heading || '实施步骤')}</h2>
                <LexicalRenderer data={step.body} />
                {step.verification ? <p><strong>验证：</strong>{String(step.verification)}</p> : null}
              </section>
            ))}
            {item.risks?.length ? (
              <>
                <h2>风险与注意事项</h2>
                <ul>{item.risks.map((risk, index) => <li key={index}>{String(risk.description || '')}</li>)}</ul>
              </>
            ) : null}
          </div>
        ) : section === 'resources' ? (
          <div className="content-detail-body">
            <p>{item.summary}</p>
            {item.licenseName ? <p><strong>许可证：</strong>{item.licenseName}</p> : null}
            {safeExternalUrl(item.sourceUrl) ? <p><a href={safeExternalUrl(item.sourceUrl)} target="_blank" rel="noopener noreferrer nofollow">打开官方来源 ↗</a></p> : null}
            {item.downloadable && item.licenseStatus === 'approved' && item.securityReviewedAt ? (
              <p><a className="site-button site-button-primary" href={`/api/v1/resources/${encodeURIComponent(item.slug || page.slug)}/download`}>下载资源</a></p>
            ) : <p className="note">当前资源仅提供来源链接，下载文件尚未完成审核或未开放下载。</p>}
          </div>
        ) : (
          <div className="content-detail-body">
            <LexicalRenderer data={item.body} />
          </div>
        )}

        <footer className="detail-footer">
          <Link href={`/${section}`}>← 返回{sectionLabels[section]}</Link>
        </footer>
      </article>
    </SiteShell>
  )
}
