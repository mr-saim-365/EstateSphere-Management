export function pkr(n, { compact = true } = {}) {
  if (n == null) return ''
  if (compact && n >= 1e7) return `PKR ${trim(n / 1e7)} crore`
  if (compact && n >= 1e5) return `PKR ${trim(n / 1e5)} lakh`
  return `PKR ${Math.round(n).toLocaleString('en-PK')}`
}
const trim = (v) => (Math.round(v * 100) / 100).toString()

export const priceLabel = (l) => (l.purpose === 'rent' ? `${pkr(l.price, { compact: false })} / month` : pkr(l.price))

export function ago(ts) {
  const s = Math.max(0, (Date.now() - new Date(ts).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  const d = Math.floor(s / 86400)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

export const fmtDate = (ts, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(ts).toLocaleDateString('en-GB', opts)
export const fmtTime = (ts) => new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
export const fmtDateTime = (ts) => `${fmtDate(ts, { weekday: 'short', day: 'numeric', month: 'short' })}, ${fmtTime(ts)}`

export function duration(sec) {
  if (sec == null) return '—'
  if (sec < 60) return `${Math.round(sec)} s`
  const m = Math.floor(sec / 60)
  return `${m} min ${Math.round(sec % 60)} s`
}

export const uid = (p = 'id') => `${p}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`
