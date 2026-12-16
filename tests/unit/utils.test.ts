import { describe, expect, it } from 'vitest'
import { cn } from '@/lib/utils'

describe('cn', () => {
  it('merges conflicting tailwind utilities, keeping the last one', () => {
    expect(cn('p-2 text-sm', 'p-4')).toBe('text-sm p-4')
  })

  it('drops falsy values', () => {
    const hidden = false as boolean
    expect(cn('flex', hidden && 'hidden', undefined, 'gap-2')).toBe('flex gap-2')
  })
})
