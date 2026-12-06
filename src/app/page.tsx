import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="app-shell">
      <header className="app-header">
        <Link className="brand" href="/">
          <span className="brand-mark">F</span>
          <span>FDEhub</span>
        </Link>
        <nav className="nav" aria-label="Main navigation">
          <Link href="/prototype/index.html">Design prototype</Link>
          <Link href="/admin">Admin CMS</Link>
        </nav>
        <Link className="btn" href="/admin">管理后台</Link>
      </header>
      <section className="hero">
        <p className="eyebrow">FORWARD DEPLOYED ENGINEER HUB</p>
        <h1>Build. Deploy. <span style={{ color: '#FF9500' }}>Deliver.</span></h1>
        <p className="lead">
          FDEhub 正在从可交互产品原型进入生产应用基础建设阶段。面向前沿部署工程师，
          连接业务发现、方案设计、工程交付与持续运营。
        </p>
        <div className="actions">
          <a className="btn primary" href="https://github.com/ningmengsixiang/FDEhub/tree/main/prototype" target="_blank" rel="noreferrer">查看交互原型</a>
          <Link className="btn" href="/admin">进入内容管理</Link>
        </div>
      </section>
      <section>
        <p className="eyebrow">PRODUCTION FOUNDATION</p>
        <h2>当前工程基线</h2>
        <p className="lead">
          Next.js App Router + Payload CMS + PostgreSQL。内容、社区、资源与咨询模块采用模块化单体，
          由服务端权限和数据访问策略控制公开范围。
        </p>
        <p className="note">
          当前仓库已经建立工程骨架；首次启动前需要安装依赖、配置数据库并完成数据库迁移。
          对象存储与事务邮件需要在相应环境变量配置后启用。
        </p>
      </section>
      <footer className="app-footer">© 2026 FDEhub · Production foundation</footer>
    </main>
  )
}
