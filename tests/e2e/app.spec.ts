import { expect, test } from '@playwright/test'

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
