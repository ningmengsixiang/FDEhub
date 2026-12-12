import { expect, test } from '@playwright/test'

test('production homepage preserves the complete prototype composition', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/FDEhub/)
  await expect(page.getByRole('heading', { name: /Build\. Deploy\./ })).toBeVisible()
  await expect(page.locator('.cyber-header')).toBeVisible()
  await expect(page.locator('.cyber-footer')).toBeVisible()
  await expect(page.locator('.center-grid .center-card')).toHaveCount(6)
  await expect(page.locator('.featured-cards .feature-card')).toHaveCount(4)
  await expect(page.getByRole('heading', { name: '最新动态' })).toBeVisible()
  await expect(page.locator('.workspace-title')).toContainText('我的工作台')
  await expect(page.locator('.delivery-steps .delivery-step')).toHaveCount(4)
  await expect(page.getByRole('heading', { name: '成为更强的 FDE 工程师' })).toBeVisible()
})

test('mapped production pages keep their page hero and shared shell', async ({ page }) => {
  const routes = [
    ['/about', '连接技术与业务'],
    ['/academy', '知识中心'],
    ['/engineering', '工程实践'],
    ['/delivery', '实战案例'],
    ['/resources', '工具资料'],
    ['/community', '让经验流动'],
    ['/consulting', '把复杂问题带来'],
    ['/community/submit', '把你的经验'],
    ['/login', '欢迎回来'],
    ['/register', '加入 FDEhub'],
    ['/dashboard', '把学习与实践'],
  ] as const

  for (const [route, heading] of routes) {
    await page.goto(route)
    await expect(page.locator('.cyber-header')).toBeVisible()
    await expect(page.locator('.page-hero h1').first()).toContainText(heading)
    await expect(page.locator('.cyber-footer')).toBeVisible()
  }
})

test('day and night themes can be switched on production pages', async ({ page }) => {
  await page.goto('/academy')
  await expect(page.locator('body')).toHaveAttribute('data-app-ready', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: '切换日间或夜间主题' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('primary navigation exposes four product areas and a working tools submenu', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/community')

  const navigation = page.getByRole('navigation', { name: '主导航' })
  await expect(navigation.getByRole('link')).toHaveCount(3)
  await expect(navigation.getByRole('link', { name: '首页', exact: true })).toBeVisible()
  await expect(navigation.getByRole('link', { name: '社区', exact: true })).toBeVisible()
  await expect(navigation.getByRole('link', { name: '我的', exact: true })).toBeVisible()

  const toolsMenu = navigation.locator('details.nav-dropdown')
  await expect(toolsMenu.locator('summary')).toHaveText('工具')
  await expect(toolsMenu.getByRole('link')).toHaveCount(0)
  await toolsMenu.locator('summary').click()
  await expect(toolsMenu.getByRole('link', { name: 'FDE 学院' })).toBeVisible()
  await expect(toolsMenu.getByRole('link', { name: '工程实践' })).toBeVisible()
  await expect(toolsMenu.getByRole('link', { name: '交付中心' })).toBeVisible()
  await expect(toolsMenu.getByRole('link', { name: '资源中心' })).toBeVisible()
})

test('mobile navigation opens and mapped pages do not overflow horizontally', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/community')
  await expect(page.locator('body')).toHaveAttribute('data-app-ready', 'true')
  const menuButton = page.getByRole('button', { name: '展开导航' })
  await expect(menuButton).toBeVisible()
  await menuButton.click()
  await expect(page.locator('.mobile-nav')).toHaveClass(/open/)
  const mobileNavigation = page.getByRole('navigation', { name: '移动端导航' })
  await expect(mobileNavigation.getByRole('link')).toHaveCount(3)
  const toolsMenu = mobileNavigation.locator('details.mobile-nav-tools')
  await expect(toolsMenu.locator('summary')).toHaveText('工具')
  await toolsMenu.locator('summary').click()
  await expect(toolsMenu.getByRole('link', { name: '工程实践' })).toBeVisible()
  await toolsMenu.getByRole('link', { name: '工程实践' }).click()
  await expect(page).toHaveURL(/\/engineering$/)
  for (const route of ['/', '/academy', '/community', '/dashboard']) {
    await page.goto(route)
    const widths = await page.evaluate(() => ({
      client: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
    }))
    expect(widths.scroll).toBeLessThanOrEqual(widths.client + 1)
  }
})

test('a search with no matches displays an empty state rather than demo cards', async ({ page }) => {
  await page.goto('/academy?q=__fdehub_no_matching_content__')
  await expect(page.locator('.empty-state')).toContainText('没有找到符合条件的内容')
  await expect(page.locator('.grid.three .content-card')).toHaveCount(0)
})


test('prototype sample detail routes retain their article structure and actions', async ({ page }) => {
  await page.goto('/engineering/agent-production')
  await expect(page.getByRole('heading', { name: '企业级 AI Agent 部署实战指南' })).toBeVisible()
  await expect(page.locator('.article-body h2')).toHaveCount(7)
  await expect(page.locator('.toc nav a')).toHaveCount(7)

  await page.goto('/engineering/rag-evaluation')
  await expect(page.getByRole('heading', { name: '企业 RAG 系统评估与上线' })).toBeVisible()

  await page.goto('/delivery/enterprise-knowledge-agent')
  await expect(page.getByRole('heading', { name: '企业内部知识问答 Agent' })).toBeVisible()
  await expect(page.getByText('模拟案例', { exact: true })).toBeVisible()
  await expect(page.locator('.article-body h2')).toHaveCount(6)

  await page.goto('/resources/fde-discovery-checklist')
  await expect(page.locator('body')).toHaveAttribute('data-app-ready', 'true')
  await expect(page.getByRole('heading', { name: 'FDE 项目发现清单' })).toBeVisible()
  await expect(page.getByRole('button', { name: '复制摘要' })).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '下载示例 Markdown' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/\.md$/)
})

test('health endpoint returns a healthy service response', async ({ request }) => {
  const response = await request.get('/api/v1/health')
  expect(response.ok()).toBeTruthy()
  await expect(response.json()).resolves.toMatchObject({
    status: 'ok',
    service: 'fdehub-web',
  })
})


test('member password recovery pages protect reset tokens from referrer leakage', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('link', { name: '忘记密码？' })).toBeVisible()

  await page.goto('/forgot-password')
  await expect(page.getByRole('heading', { name: '发送重置邮件' })).toBeVisible()
  await expect(page.getByLabel('注册邮箱')).toBeVisible()

  await page.goto('/reset-password')
  await expect(page.getByText('重置链接缺少有效令牌，请重新申请密码重置邮件。')).toBeVisible()
  await expect(page.getByRole('textbox', { name: '新密码', exact: true })).toHaveCount(0)

  await page.goto('/reset-password?token=e2e-one-time-reset-token-with-sufficient-length')
  await expect(page.getByRole('heading', { name: '重置会员密码' })).toBeVisible()
  await expect(page.locator('meta[name="referrer"]')).toHaveAttribute('content', 'no-referrer')
  await expect(page.getByRole('textbox', { name: '新密码', exact: true })).toBeVisible()
  await expect(page).toHaveURL(/reset-password$/)
  await expect(page).not.toHaveURL(/token=/)
})
