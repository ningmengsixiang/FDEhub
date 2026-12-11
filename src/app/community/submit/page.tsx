import Link from 'next/link'
import { CommunityPostForm } from '@/components/CommunityPostForm'
import { SiteShell } from '@/components/SiteShell'

export const metadata = { title: '社区投稿｜FDEhub' }

type PageProps = { searchParams?: Promise<{ edit?: string }> }

export default async function CommunitySubmitPage({ searchParams }: PageProps) {
  const query = await searchParams
  const editId = typeof query?.edit === 'string' && /^[1-9]\d{0,9}$/.test(query.edit)
    ? query.edit
    : undefined

  return (
    <SiteShell>
      <section className="page-hero"><div className="wrap">
        <div className="breadcrumbs"><Link href="/">首页</Link><span>/</span><Link href="/community">社区</Link><span>/</span><span>{editId ? '修改投稿' : '发布内容'}</span></div>
        <p className="eyebrow">COMMUNITY CONTRIBUTION</p>
        <h1>{editId ? <>根据审核意见，<br />完善你的实践分享。</> : <>把你的经验，<br />变成别人可以复用的解决方案。</>}</h1>
        <p className="lead">{editId
          ? '请根据审核意见修改内容。重新提交后会再次进入审核流程，审核通过后才会在社区公开展示。'
          : '分享工程经验、现场问题、案例复盘或工具资源。提交后会进入审核流程，通过审核后才会在社区公开展示。'}</p>
      </div></section>
      <section className="section"><div className="wrap form-layout community-submit-layout">
        <div>
          <p className="eyebrow">PUBLISHING GUIDELINES</p>
          <h2>让内容更容易被理解和复用。</h2>
          <article className="content-card compact"><h3>讲清楚场景</h3><p>说明面向谁、解决什么问题、有哪些约束。</p></article>
          <article className="content-card compact"><h3>提供可验证信息</h3><p>尽量给出过程、判断依据、测试方式和边界条件。</p></article>
          <article className="content-card compact"><h3>保护敏感信息</h3><p>请勿提交客户机密、个人隐私、密钥、内部地址或未经授权的数据。</p></article>
          <p className="hint">投稿需要登录且完成邮箱验证的会员账号。</p>
          <Link className="link" href="/community">← 返回社区</Link>
        </div>
        <div className="content-card form-card">
          <p className="eyebrow">{editId ? 'REVISE CONTRIBUTION' : 'NEW CONTRIBUTION'}</p>
          <h2>{editId ? '修改投稿' : '发布内容'}</h2>
          <CommunityPostForm editId={editId} />
        </div>
      </div></section>
    </SiteShell>
  )
}
