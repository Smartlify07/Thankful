import { describe, expect, it } from 'vitest'
import { formatCharBudget, getCharBudget } from '@/lib/studio/char-budget'

describe('getCharBudget', () => {
  it('stays hidden until the note passes 85% of the limit', () => {
    expect(getCharBudget(1700, 2000).visible).toBe(false)
    const near = getCharBudget(1701, 2000)
    expect(near.visible).toBe(true)
    expect(near.remaining).toBe(299)
    expect(near.over).toBe(false)
  })

  it('treats a non-positive limit as unlimited', () => {
    const budget = getCharBudget(5000, 0)
    expect(budget).toEqual({
      visible: false,
      count: 5000,
      max: 0,
      remaining: 0,
      over: false,
    })
    expect(formatCharBudget(budget)).toBe('')
  })

  it('reports overflow and clamps remaining at zero', () => {
    const over = getCharBudget(2003, 2000)
    expect(over.over).toBe(true)
    expect(over.remaining).toBe(0)
    expect(formatCharBudget(over)).toBe('Over by 3 characters')
  })

  it('floors fractional or negative lengths safely', () => {
    expect(getCharBudget(-4, 100).count).toBe(0)
    expect(getCharBudget(1999, 2000).count).toBe(1999)
  })
})

describe('formatCharBudget', () => {
  it('uses singular copy for one remaining character', () => {
    expect(formatCharBudget(getCharBudget(1999, 2000))).toBe(
      '1 character left',
    )
  })

  it('names the limit being reached', () => {
    expect(formatCharBudget(getCharBudget(2000, 2000))).toBe(
      'No characters left',
    )
    expect(formatCharBudget(getCharBudget(2001, 2000))).toBe(
      'Over by 1 character',
    )
  })
})
