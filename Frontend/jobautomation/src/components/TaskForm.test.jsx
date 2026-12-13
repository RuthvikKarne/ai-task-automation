import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import TaskForm from './TaskForm'
import { createTask } from '../api/api'

vi.mock('../api/api', () => ({ createTask: vi.fn() }))
afterEach(cleanup)

describe('TaskForm', () => {
  it('submits converted task values and refreshes the list', async () => {
    const onTaskCreated = vi.fn()
    createTask.mockResolvedValue({ id: 11 })
    render(<TaskForm onTaskCreated={onTaskCreated} />)

    fireEvent.change(screen.getByPlaceholderText('e.g. Weekly Server Migration'), { target: { value: 'Build API' } })
    fireEvent.change(screen.getByPlaceholderText('e.g. Java, PostgreSQL'), { target: { value: 'Java, Spring' } })
    fireEvent.change(screen.getByLabelText('Priority'), { target: { value: 'High' } })
    fireEvent.change(screen.getByLabelText('Estimated Effort (hours)'), { target: { value: '8' } })
    fireEvent.click(screen.getByRole('button', { name: /save task/i }))

    await waitFor(() => expect(createTask).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Build API', requiredSkills: 'Java, Spring', priority: 5, estimatedHours: 8,
    })))
    expect(onTaskCreated).toHaveBeenCalledOnce()
  })

  it('shows API errors and keeps the entered task for correction', async () => {
    createTask.mockRejectedValue(new Error('Task service unavailable'))
    render(<TaskForm onTaskCreated={vi.fn()} />)
    const title = screen.getByPlaceholderText('e.g. Weekly Server Migration')
    fireEvent.change(title, { target: { value: 'Keep this task' } })
    fireEvent.change(screen.getByPlaceholderText('e.g. Java, PostgreSQL'), { target: { value: 'Java' } })
    fireEvent.click(screen.getByRole('button', { name: /save task/i }))

    expect(await screen.findByText('Task service unavailable')).toBeTruthy()
    expect(title.value).toBe('Keep this task')
  })
})
