export const demo = import.meta.env.MODE === 'presentation'
export const meals = ['Завтрак', 'Обед', 'Ужин', 'Перекус']
export const fields = ['kcal', 'protein', 'fat', 'carbs']
export const labels = ['Ккал', 'Белки', 'Жиры', 'Углеводы']
export const fmt = (n) => Number(n).toLocaleString('ru-RU', { maximumFractionDigits: 1 })
export const dayKey = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((x) => String(x).padStart(2, '0'))
    .join('-')
export const now = () => dayKey(new Date())
export const dateOf = (day) => new Date(day + 'T12:00:00')
export function shift(day, n) {
  const d = dateOf(day)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}
export const dateLabel = (day) =>
  dateOf(day).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
export function sum(items, scale = 1) {
  return Object.fromEntries(
    fields.map((key) => [
      key,
      items.reduce((acc, i) => acc + (i[key] * (i.grams || 0)) / 100, 0) * scale,
    ]),
  )
}
export function normalize(text) {
  return text.toLowerCase().replaceAll('ё', 'е').trim()
}
export function findProducts(list, search) {
  const q = normalize(search)
  const words = q.split(/\s+/)
  return list
    .filter((p) => words.every((w) => normalize(p.name).includes(w)))
    .sort((a, b) => {
      const rank = (p) => (normalize(p.name) === q ? 0 : normalize(p.name).startsWith(q) ? 1 : 2)
      return rank(a) - rank(b) || a.id - b.id
    })
}
