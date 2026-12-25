import data from './example.json'
import { now, sum, fields } from './utils'
let id = 10000
let products = data.products
let recipes = data.recipes
let portions = []
let entries = []
let activities = [{ id: id++, name: 'Прогулка', kcal: 165, day: now() }]
let profile = { sex: 'female', height: 168, weight: 62, age: 26, activity: 'light', goal: 'maintain' }
function getProfile() {
  const { sex, height, weight, age, activity, goal } = profile
  const rest = 10 * weight + 6.25 * height - 5 * age + (sex === 'male' ? 5 : -161)
  const maintenance = rest * { low: 1.2, light: 1.375, moderate: 1.55, high: 1.725 }[activity]
  const target = maintenance * { lose: 0.9, maintain: 1, gain: 1.1 }[goal]
  const minimum = sex === 'male' ? 1500 : 1200
  return {
    profile,
    calculation: {
      resting_kcal: Math.round(rest),
      maintenance_kcal: Math.round(maintenance),
      target_kcal: Math.round(Math.max(target, minimum)),
      minimum_applied: target < minimum,
    },
  }
}
function logRecipe(r, { amount, day, meal, meal_time }) {
  const scale = amount / r.servings
  entries.push({
    id: id++,
    day,
    meal,
    meal_time,
    product_name: r.title,
    grams: r.ingredients.reduce((s, i) => s + i.grams, 0) * scale,
    portion_name: amount + ' порц.',
    ...sum(r.ingredients, scale),
  })
}
logRecipe(recipes[0], { day: now(), meal: 'Завтрак', meal_time: '08:15', amount: 1 })
logRecipe(recipes[1], { day: now(), meal: 'Обед', meal_time: '13:10', amount: 1 })
entries.push({
  id: id++,
  day: now(),
  meal: 'Перекус',
  meal_time: '16:30',
  product_name: 'Яблоко',
  grams: 150,
  kcal: 78,
  protein: 0.45,
  fat: 0.3,
  carbs: 21,
})
export async function example(path, method, payload) {
  const [route, query] = path.split('?')
  const [, type, key, action] = route.split('/')
  const params = new URLSearchParams(query)
  const day = params.get('day')
  const item = key ? +key : null
  const lookup = (pid) => products.find((p) => p.id === pid)
  if (type === 'account') return {}
  if (type === 'profile') {
    if (payload) profile = payload
    return getProfile()
  }
  if (type === 'products') {
    if (!payload) return [...products]
    const product = { ...payload, id: id++, is_builtin: 0 }
    products = [product, ...products]
    return product
  }
  if (type === 'portions') {
    if (payload) {
      const portion = { ...payload, id: id++ }
      portions.push(portion)
      return portion
    }
    return portions.filter((p) => p.product_id === +params.get('product_id'))
  }
  if (type === 'diary') {
    if (action === 'time') {
      entries = entries.map((e) => (e.id === item ? { ...e, meal_time: payload.meal_time } : e))
      return { ok: true }
    }
    if (method === 'DELETE') entries = entries.filter((e) => e.id !== item)
    if (payload) {
      const p = lookup(payload.product_id)
      entries.push({
        ...payload,
        id: id++,
        product_name: p.name,
        ...sum([{ ...p, grams: payload.grams }]),
      })
    }
    const rows = entries.filter((e) => e.day === day)
    return {
      entries: rows,
      total: Object.fromEntries(fields.map((k) => [k, rows.reduce((s, e) => s + e[k], 0)])),
    }
  }
  if (type === 'activities') {
    if (method === 'DELETE') activities = activities.filter((e) => e.id !== item)
    if (payload) activities.push({ ...payload, id: id++ })
    const rows = activities.filter((e) => e.day === day)
    return { entries: rows, total: rows.reduce((s, e) => s + e.kcal, 0) }
  }
  if (type === 'recipes') {
    const r = recipes.find((r) => r.id === item)
    if (action === 'diary') logRecipe(r, payload)
    else if (action === 'bookmark')
      recipes = recipes.map((x) => (x === r ? { ...x, saved: params.get('saved') === 'true' } : x))
    else if (method === 'DELETE') recipes = recipes.filter((x) => x !== r)
    else if (payload) {
      const record = {
        ...payload,
        id: item || id++,
        mine: true,
        saved: r?.saved || false,
        photo: null,
        photo_url:
          payload.image === undefined
            ? r?.photo_url
            : payload.image
              ? 'data:image/jpeg;base64,' + payload.image
              : null,
        ingredients: payload.ingredients.map((i) => ({ ...lookup(i.product_id), ...i })),
      }
      recipes = [record, ...recipes.filter((x) => x !== r)]
      return record
    }
    return [...recipes]
  }
  throw Error('Эта функция доступна в полной версии')
}
