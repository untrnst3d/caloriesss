import { MealTime } from './MealTime'
import { now } from './utils'
import React, { useEffect, useRef, useState } from 'react'
import { Sprout, X, Search, ChefHat, Plus, Clock3, Bookmark, ChevronRight } from 'lucide-react'
import { fmt, fields, labels, meals, findProducts, sum, dateLabel } from './utils'
import { api } from './client'

export function Brand() {
  return (
    <div className="brand">
      <Sprout />
      NutriDay
    </div>
  )
}
export function Sheet({ title, close, children }) {
  const dialog = useRef(null)
  useEffect(() => {
    const d = dialog.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="sheet">
        <div className="line">
          <h2>{title}</h2>
          <button className="icon" aria-label="Закрыть" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function SearchBox({ value, set, placeholder }) {
  return (
    <div className="search">
      <Search />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        type="search"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  )
}
export function Macros({ values }) {
  return (
    <div className="macros">
      {fields.map((k, i) => (
        <div key={k}>
          <small>{labels[i]}</small>
          <b>{fmt(values[k])}</b>
        </div>
      ))}
    </div>
  )
}
export function ProductList({ products, choose, compact = false }) {
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(30)
  const list = findProducts(products, search)
  return (
    <>
      <SearchBox
        value={search}
        set={(v) => {
          setSearch(v)
          setLimit(30)
        }}
        placeholder="Найти продукт"
      />
      <div className={compact ? 'scroll' : ''}>
        {list.slice(0, limit).map((p) => (
          <button type="button" className="item" key={p.id} onClick={() => choose(p)}>
            <span className="grow">
              <b>{p.name}</b>
              <small>
                Б {fmt(p.protein)} · Ж {fmt(p.fat)} · У {fmt(p.carbs)}
              </small>
            </span>
            <span>
              {fmt(p.kcal)} <small>ккал / 100 г</small>
            </span>
            <ChevronRight />
          </button>
        ))}
        {!list.length && <p>Ничего не найдено. Попробуй другое название.</p>}
        {limit < list.length && (
          <button type="button" className="link" onClick={() => setLimit(limit + 30)}>
            Показать ещё
          </button>
        )}
      </div>
    </>
  )
}
export function NewProduct({ save }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const d = Object.fromEntries(new FormData(e.target))
        fields.forEach((k) => (d[k] = Number(d[k])))
        save(d)
      }}
    >
      <label>
        Название
        <input name="name" required maxLength={80} pattern=".*\S.*" />
      </label>
      <h3>На 100 г продукта</h3>
      <div className="pair">
        {fields.map((k, i) => (
          <label key={k}>
            {labels[i]}
            {i ? ', г' : ''}
            <input name={k} type="number" step="any" min="0" max={i ? 100 : 1000} required />
          </label>
        ))}
      </div>
      <button className="primary">Сохранить продукт</button>
    </form>
  )
}
export function Portion({ product, recipe, meal, day, save, run }) {
  const [quantity, setQuantity] = useState(recipe ? 1 : 100)
  const [portions, setPortions] = useState([])
  const [portion, setPortion] = useState('')
  const [portionName, setName] = useState('')
  const [failure, setFailure] = useState('')
  useEffect(() => {
    if (product)
      api('/portions?product_id=' + product.id)
        .then(setPortions)
        .catch((e) => setFailure(e.message))
  }, [product])
  const values = recipe
    ? sum(recipe.ingredients, +quantity / recipe.servings)
    : sum([{ ...product, grams: +quantity }])
  return (
    <>
      {recipe && (
        <>
          <Artwork recipe={recipe} />
          <h3>Ингредиенты · {recipe.servings} порц.</h3>
          {recipe.ingredients.map((i, n) => (
            <div className="line ingredient" key={n}>
              {i.name}
              <b>{fmt(i.grams)} г</b>
            </div>
          ))}
          <h3>Приготовление · {recipe.minutes} мин</h3>
          <p className="steps">{recipe.steps}</p>
        </>
      )}
      {failure && <p role="alert">{failure}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save({
            day,
            meal: e.target.elements.meal.value,
            meal_time: e.target.elements.meal_time.value || null,
            ...(recipe
              ? { amount: +quantity }
              : {
                  product_id: product.id,
                  grams: +quantity,
                  portion_name: portions.find((p) => p.id === +portion)?.name || '',
                }),
          })
        }}
      >
        <div className="pair">
          <label>
            {dateLabel(day)}
            <select name="meal" defaultValue={meal}>
              {meals.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            {recipe ? 'Порций' : 'Вес, г'}
            <input
              type="number"
              min=".1"
              max={recipe ? 10 : 5000}
              step="any"
              required
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value)
                setPortion('')
              }}
            />
          </label>
        </div>
        <MealTime today={day === now()} />
        {product && (
          <details>
            <summary>Мои порции</summary>
            {portions.map((p) => (
              <button
                key={p.id}
                type="button"
                className={p.id === +portion ? 'active chip' : 'chip'}
                onClick={() => {
                  setPortion(p.id)
                  setQuantity(p.grams)
                }}
              >
                {p.name} · {p.grams} г
              </button>
            ))}
            <div className="line">
              <input
                aria-label="Название порции"
                placeholder="Например, чашка"
                value={portionName}
                maxLength="50"
                onChange={(e) => setName(e.target.value)}
              />
              <button
                type="button"
                className="chip"
                disabled={!portionName.trim() || +quantity <= 0}
                onClick={() =>
                  run(async () => {
                    const p = await api('/portions', 'POST', {
                      product_id: product.id,
                      grams: +quantity,
                      name: portionName,
                    })
                    setPortions([...portions, p])
                    setPortion(p.id)
                    setName('')
                  })
                }
              >
                Сохранить {quantity} г
              </button>
            </div>
          </details>
        )}
        <Macros values={values} />
        <button className="primary">
          <Plus />В дневник
        </button>
      </form>
    </>
  )
}
export function Artwork({ recipe }) {
  return recipe.photo_url ? (
    <img className="food" loading="lazy" alt={recipe.title} src={recipe.photo_url} />
  ) : recipe.photo != null ? (
    <img className="food" alt={recipe.title} src={'/food-' + recipe.photo + '.webp'} />
  ) : (
    <div className="food drawn">
      <ChefHat size={50} />
    </div>
  )
}
export function RecipeCard({ recipe: r, open, mark }) {
  return (
    <article className="recipe">
      <button className="cardbody" onClick={() => open(r)}>
        <Artwork recipe={r} />
        <div>
          <b>{r.title}</b>
          <small>
            <Clock3 />
            {r.minutes} мин <span>·</span> {Math.round(sum(r.ingredients).kcal / r.servings)} ккал /
            порц.
          </small>
        </div>
      </button>
      <button
        className="bookmark"
        aria-label={r.saved ? 'Убрать из избранного' : 'В избранное'}
        aria-pressed={r.saved}
        onClick={() => mark(r)}
      >
        <Bookmark fill={r.saved ? 'currentColor' : 'none'} />
      </button>
    </article>
  )
}
