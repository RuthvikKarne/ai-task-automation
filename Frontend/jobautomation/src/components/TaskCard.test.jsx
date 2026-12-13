import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import TaskCard from './TaskCard'

describe('TaskCard manager feedback', () => {
  it('submits a rejection reason for a displayed eligible candidate', async () => {
    const onReject = vi.fn().mockResolvedValue(undefined)
    render(<TaskCard
      task={{ id: 8, title: 'Add endpoint', status: 'ACTIVE', priority: 3, estimatedHours: 4 }}
      onDelete={vi.fn()} onRecommend={vi.fn()} onAssign={vi.fn()} onReject={onReject} onHistory={vi.fn()}
      recommendations={{ rankingMode: 'deterministic-exact-skill', maxActiveTasksPerEmployee: 5,
        recommendations: [{ userId: 12, username: 'riley', skillMatchScore: 100, activeTaskCount: 1,
          activeEffortHours: 4, availableEffortHours: 40, reasons: [] }], excluded: [] }}
    />)

    fireEvent.click(screen.getByRole('button', { name: 'Reject suggestion' }))
    fireEvent.change(screen.getByLabelText('Reason for rejecting riley'), { target: { value: 'Capacity changed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save feedback' }))

    await waitFor(() => expect(onReject).toHaveBeenCalledWith(12, 'Capacity changed'))
  })
})
