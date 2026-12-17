export function excerpt(text: string, max = 120): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= max) return flat
  return `${flat.slice(0, max - 1).trimEnd()}…`
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

export function giftFileName(recipientName: string): string {
  const slug = recipientName
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .slice(0, 40)
  return `thankful-for-${slug || 'someone'}.html`
}

export function giftUrl(path: string): string {
  if (typeof window === 'undefined') return path
  return `${window.location.origin}${path}`
}

export function whatsappShareUrl(url: string, recipientName: string): string {
  const name = recipientName.trim() || 'friend'
  const text = `I wrote you a little thank-you, ${name}. Tap the box to open it: ${url}`
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
