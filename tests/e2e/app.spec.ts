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
    ['/academy/courses', '系统学习'],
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

test('mobile navigation opens and mapped pages do not overflow horizontally', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/community')
  await expect(page.locator('body')).toHaveAttribute('data-app-ready', 'true')
  const menuButton = page.getByRole('button', { name: '展开导航' })
  await expect(menuButton).toBeVisible()
  await menuButton.click()
  await expect(page.locator('.mobile-nav')).toHaveClass(/open/)
  await page.getByRole('link', { name: '工程实践' }).last().click()
  await expect(page).toHaveURL(/\/engineering$/)
  for (const route of ['/', '/academy', '/academy/courses', '/community', '/dashboard']) {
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


test('all mapped production pages remain responsive at desktop, tablet, and mobile widths', async ({ page }) => {
  const routes = [
    '/',
    '/about',
    '/academy',
    '/academy/courses',
    '/engineering',
    '/engineering/agent-production',
    '/engineering/rag-evaluation',
    '/delivery',
    '/delivery/enterprise-knowledge-agent',
    '/resources',
    '/resources/fde-discovery-checklist',
    '/community',
    '/community/submit',
    '/consulting',
    '/login',
    '/register',
    '/dashboard',
  ]
  const viewports = [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 },
  ]

  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    for (const route of routes) {
      await page.goto(route)
      await expect(page.locator('.cyber-header')).toBeVisible()
      await expect(page.locator('.cyber-footer')).toBeVisible()
      const dimensions = await page.evaluate(() => ({
        client: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
      }))
      expect(
        dimensions.scroll,
        `horizontal overflow on ${route} at ${viewport.width}px`,
      ).toBeLessThanOrEqual(dimensions.client + 1)
    }
  }
})

test('header logo follows the selected theme while the dark footer keeps its night logo', async ({ page }) => {
  await page.goto('/academy')
  const dayLogo = page.locator('.cyber-header .logo-day')
  const nightLogo = page.locator('.cyber-header .logo-night')
  const footerNightLogo = page.locator('.cyber-footer .logo-night')

  const isVisible = (locator: typeof dayLogo) =>
    locator.evaluate((element) => getComputedStyle(element).display !== 'none')
  const hasLoadedNightBrand = () => footerNightLogo.evaluate((element) => {
    const image = element as HTMLImageElement
    return image.getAttribute('src')?.includes('fdehub-logo-night.svg') === true && image.complete && image.naturalWidth > 0
  })

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect.poll(() => isVisible(dayLogo)).toBe(false)
  await expect.poll(() => isVisible(nightLogo)).toBe(true)
  await expect.poll(() => hasLoadedNightBrand()).toBe(true)

  await page.getByRole('button', { name: '切换日间或夜间主题' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect.poll(() => isVisible(dayLogo)).toBe(true)
  await expect.poll(() => isVisible(nightLogo)).toBe(false)
  await expect.poll(() => isVisible(footerNightLogo)).toBe(true)
})
