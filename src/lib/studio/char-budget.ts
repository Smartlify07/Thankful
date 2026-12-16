export type CharBudget = {
  visible: boolean
  count: number
  max: number
  remaining: number
  over: boolean
}

/**
 * Soft character budget for the paper sheet.
 * A maxLength of 0 (or less) means "no limit".
 * The counter stays hidden until the note passes `threshold` of the limit.
 */
export function getCharBudget(
  length: number,
  maxLength: number,
  threshold = 0.85,
): CharBudget {
  const count = Math.max(0, Math.floor(length))
  if (maxLength <= 0) {
    return { visible: false, count, max: 0, remaining: 0, over: false }
  }
  const max = Math.max(1, Math.floor(maxLength))
  const remaining = Math.max(0, max - count)
  const over = count > max
  return {
    visible: count > max * threshold,
    count,
    max,
    remaining,
    over,
  }
}

export function formatCharBudget(budget: CharBudget): string {
  if (budget.max <= 0) return ''
  if (budget.over) {
    const extra = budget.count - budget.max
    return `Over by ${extra} ${extra === 1 ? 'character' : 'characters'}`
  }
  if (budget.remaining === 0) return 'No characters left'
  return `${budget.remaining} ${budget.remaining === 1 ? 'character' : 'characters'} left`
}
