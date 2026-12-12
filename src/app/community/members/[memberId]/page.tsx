import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CommunityAuthorFollowButton } from '@/components/CommunityAuthorFollowButton'
import { SiteShell } from '@/components/SiteShell'
import { getPayloadClient } from '@/server/get-payload'

export const dynamic = 'force-dynamic'

type PageProps = { params: Promise<{ memberId: string }> }

const focusLabels: Record<string, string> = {
  agent: 'AI Agent 工程',
  integration: '企业系统集成',
  rag: 'RAG 与数据工程',
  production: '生产工程',
  career: 'FDE 职业发展',
}

async function loadMemberProfile(rawID: string) {
  if (!/^[1-9]\d{0,9}$/.test(rawID)) return null
  const memberID = Number(rawID)
  if (!Number.isSafeInteger(memberID)) return null

  const payload = await getPayloadClient()
  const [members, posts] = await Promise.all([
    payload.find({
      collection: 'members',
      where: { and: [{ id: { equals: memberID } }, { status: { equals: 'active' } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'community-posts',
      where: { and: [{ author: { equals: memberID } }, { status: { equals: 'published' } }] },
      page: 1,
      limit: 20,
      sort: '-publishedAt',
      depth: 0,
      overrideAccess: true,
    }),
  ])

  const member = members.docs[0]
  if (!member) return null

  return {
    member: {
      id: member.id,
      displayName: member.displayName,
      jobTitle: member.jobTitle || '',
      bio: member.bio || '',
      focusAreas: Array.isArray(member.focusAreas) ? member.focusAreas : [],
      createdAt: member.createdAt,
    },
    posts: posts.docs.map((post) => ({
      id: post.id,
      slug: post.slug,
      postType: post.postType,
      title: post.title,
      topic: post.topic,
      summary: post.summary,
      publishedAt: post.publishedAt,
    })),
    totalPosts: posts.totalDocs,
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { memberId } = await params
  const profile = await loadMemberProfile(memberId)
  if (!profile) return { title: '会员主页不存在｜FDEhub' }
  return {
    title: `${profile.member.displayName} 的主页｜FDEhub`,
    description: profile.member.bio || `${profile.member.displayName} 的 FDEhub 专业主页与公开工程实践。`,
  }
}

export default async function CommunityMemberPage({ params }: PageProps) {
  const { memberId } = await params
  const profile = await loadMemberProfile(memberId)
  if (!profile) notFound()

  const member = profile.member

  return (
    <SiteShell>
      <section className="page-hero member-public-hero">
        <div className="wrap">
          <div className="breadcrumbs"><Link href="/">首页</Link><span>/</span><Link href="/community">社区</Link><span>/</span><span>会员主页</span></div>
          <div className="member-public-heading">
            <div className="member-public-avatar">{(member.displayName || 'F').slice(0, 1).toUpperCase()}</div>
            <div className="member-public-identity">
              <p className="eyebrow">FDEHUB MEMBER PROFILE</p>
              <h1>{member.displayName}</h1>
              {member.jobTitle ? <p className="lead">{member.jobTitle}</p> : null}
            </div>
          </div>
          {member.bio ? <p className="member-public-bio">{member.bio}</p> : null}
          {member.focusAreas.length ? (
            <div className="member-public-focus">
              {member.focusAreas.map((item) => <span className="pill" key={item}>{focusLabels[item] || item}</span>)}
            </div>
          ) : null}
          <CommunityAuthorFollowButton
            memberId={String(member.id)}
            returnTo={`/community/members/${member.id}`}
            initialDisplayName={member.displayName}
            initialJobTitle={member.jobTitle}
          />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="member-public-content-heading">
            <div><span className="cyber-label">PUBLIC CONTRIBUTIONS</span><h2>公开工程实践</h2><p>只展示已通过审核并公开发布的内容。</p></div>
            <span className="member-public-post-count">{profile.totalPosts} 篇内容</span>
          </div>
          {profile.posts.length ? (
            <div className="community-feed member-public-posts">
              {profile.posts.map((post) => (
                <article className="community-post-card" key={post.id}>
                  <div className="community-post-meta"><span className="pill orange">{post.topic || post.postType}</span><time>{post.publishedAt ? new Date(post.publishedAt).toLocaleDateString('zh-CN') : ''}</time></div>
                  <h3><Link href={`/community/${encodeURIComponent(post.slug || String(post.id))}`}>{post.title}</Link></h3>
                  <p>{post.summary}</p>
                  <Link className="detail-link link" href={`/community/${encodeURIComponent(post.slug || String(post.id))}`}>阅读内容 ↗</Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state member-public-empty">这位会员还没有公开发布的社区内容。</div>
          )}
          <div className="action-row"><Link className="site-button" href="/community">← 返回社区</Link></div>
        </div>
      </section>
    </SiteShell>
  )
}
