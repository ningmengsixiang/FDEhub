import { expect, test } from '@playwright/test'

test('production landing page responds and exposes the FDEhub identity', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/FDEhub/)
  await expect(page.getByRole('heading', { name: /Build\. Deploy\./ })).toBeVisible()
  await expect(page.getByRole('link', { name: /开始探索/ })).toHaveAttribute('href', '/academy')
})

test('health endpoint returns a healthy service response', async ({ request }) => {
  const response = await request.get('/api/v1/health')
  expect(response.ok()).toBeTruthy()
  await expect(response.json()).resolves.toMatchObject({
    status: 'ok',
    service: 'fdehub-web',
  })
})
