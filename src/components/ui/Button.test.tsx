import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('defaults to type="button" so it never submits a form by accident', () => {
    render(<Button>Back</Button>)
    expect(screen.getByRole('button', { name: 'Back' })).toHaveAttribute('type', 'button')
  })

  it('keeps an explicit submit type', () => {
    render(<Button type="submit">Next</Button>)
    expect(screen.getByRole('button', { name: 'Next' })).toHaveAttribute('type', 'submit')
  })
})
