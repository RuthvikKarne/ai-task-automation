import { expect, test } from '@playwright/test'
import { Buffer } from 'node:buffer'

test('member logs in and completes an assigned task', async ({ page }) => {
  let completed = false
  const payload = Buffer.from(JSON.stringify({ sub: 'member@example.test', role: 'TEAM_MEMBER' })).toString('base64url')
  const token = `header.${payload}.signature`

  await page.route('http://localhost:8080/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname === '/auth/login') {
      await route.fulfill({ status: 200, contentType: 'text/plain', body: token })
    } else if (url.pathname === '/api/users/me') {
      await route.fulfill({ json: { username: 'member@example.test', fullName: 'Test Member' } })
    } else if (url.pathname === '/api/tasks' && request.method() === 'GET') {
      await route.fulfill({ json: completed ? [] : [{ id: 17, title: 'Review release', description: 'Check the release', requiredSkills: 'QA', priority: 3, status: 'ACTIVE' }] })
    } else if (url.pathname === '/api/tasks/17/completion') {
      completed = true
      await route.fulfill({ status: 200, json: { id: 17, status: 'COMPLETED' } })
    } else {
      await route.fulfill({ status: 404, json: { message: 'Not mocked' } })
    }
  })

  await page.goto('/login')
  await page.getByPlaceholder('operator_id').fill('member@example.test')
  await page.getByPlaceholder('••••••••').fill('test-password')
  await page.getByRole('button', { name: /continue/i }).click()
  await expect(page.getByRole('heading', { name: 'Active Responsibilities' })).toBeVisible()
  await expect(page.getByText('Review release')).toBeVisible()
  await page.getByRole('button', { name: /mark as complete/i }).click()
  await expect(page.getByText('All caught up!')).toBeVisible()
})
