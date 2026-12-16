import { expect, test } from '@playwright/test'
import { Buffer } from 'node:buffer'

test('member logs in, filters tasks, and completes an assigned task', async ({ page }) => {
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
      await route.fulfill({ json: completed ? [] : [{ id: 17, title: 'Review release', description: 'Check the release', requiredSkills: 'QA', priority: 3, status: 'ACTIVE', dueDate: '2026-12-19', estimatedHours: 2 }] })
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
  await expect(page.getByText(/Due Dec 19/)).toBeVisible()
  await page.getByRole('button', { name: /mark as complete/i }).click()
  await expect(page.getByText('All caught up!')).toBeVisible()
})

test('team lead can inspect, create, search, and safely delete a task', async ({ page }) => {
  const payload = Buffer.from(JSON.stringify({ sub: 'lead@example.test', role: 'TEAM_LEAD' })).toString('base64url')
  const token = `header.${payload}.signature`
  const tasks = [{
    id: 31, title: 'Quarterly review', description: 'Review service outcomes', requiredSkills: 'Operations',
    priority: 4, status: 'ACTIVE', dueDate: '2026-12-22', estimatedHours: 3, assignedUser: null,
  }]

  await page.route('http://localhost:8080/**', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname === '/auth/login') {
      await route.fulfill({ status: 200, contentType: 'text/plain', body: token })
    } else if (url.pathname === '/api/users/me') {
      await route.fulfill({ json: { username: 'lead@example.test', fullName: 'Test Lead', role: 'TEAM_LEAD' } })
    } else if (url.pathname === '/api/tasks/stats') {
      await route.fulfill({ json: { active: tasks.length, completed: 0, overdue: 0, total: tasks.length, completionRate: 0 } })
    } else if (url.pathname === '/api/tasks/activities') {
      await route.fulfill({ json: [] })
    } else if (url.pathname === '/api/tasks' && request.method() === 'GET') {
      await route.fulfill({ json: tasks })
    } else if (url.pathname === '/api/tasks' && request.method() === 'POST') {
      const created = { ...request.postDataJSON(), id: 32, status: 'ACTIVE', assignedUser: null }
      tasks.push(created)
      await route.fulfill({ status: 201, json: created })
    } else if (url.pathname === '/api/tasks/32' && request.method() === 'DELETE') {
      const index = tasks.findIndex(task => task.id === 32)
      if (index >= 0) tasks.splice(index, 1)
      await route.fulfill({ status: 204, body: '' })
    } else if (url.pathname === '/api/tasks/31/history') {
      await route.fulfill({ json: [] })
    } else {
      await route.fulfill({ status: 404, json: { message: 'Not mocked' } })
    }
  })

  await page.goto('/login')
  await page.getByPlaceholder('operator_id').fill('lead@example.test')
  await page.getByPlaceholder('••••••••').fill('test-password')
  await page.getByRole('button', { name: /continue/i }).click()
  await expect(page.getByRole('heading', { name: 'Task Management' })).toBeVisible()
  await page.getByRole('button', { name: 'Details' }).click()
  await expect(page.getByText('REQUIRED SKILLS')).toBeVisible()
  await expect(page.getByText('Operations', { exact: true })).toBeVisible()

  await page.getByLabel('Task Name').fill('Prepare launch checklist')
  await page.getByLabel('Automation Stack (Required)').fill('QA, Documentation')
  await page.getByRole('button', { name: /save task/i }).click()
  await expect(page.getByText('Prepare launch checklist')).toBeVisible()

  await page.getByRole('searchbox', { name: 'Search tasks' }).fill('launch checklist')
  await expect(page.getByText('Quarterly review')).toHaveCount(0)
  await expect(page.getByText('Prepare launch checklist')).toBeVisible()

  await page.getByRole('button', { name: 'Delete task Prepare launch checklist' }).click()
  const confirmation = page.getByRole('alertdialog', { name: 'Confirm deletion of Prepare launch checklist' })
  await expect(confirmation).toBeVisible()
  await confirmation.getByRole('button', { name: 'Delete task' }).click()
  await expect(page.getByText('Prepare launch checklist')).toHaveCount(0)
})

test('visitor can explore the isolated read-only demo', async ({ page }) => {
  await page.goto('/demo')
  await expect(page.getByText('INTERACTIVE SAMPLE WORKSPACE')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Team operations, at a glance.' })).toBeVisible()
  await expect(page.getByText('Prepare quarterly service review')).toBeVisible()
  await page.getByRole('searchbox', { name: 'Search example tasks' }).fill('does not exist')
  await expect(page.getByText('No sample tasks match')).toBeVisible()
  await expect(page.getByText('READ ONLY')).toBeVisible()
})
