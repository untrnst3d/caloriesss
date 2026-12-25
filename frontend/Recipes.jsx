import React, { useState } from 'react'
import { PhotoPicker } from './PhotoPicker'
import { Plus, Trash2, ArrowLeft } from 'lucide-react'
import { RecipeCard, SearchBox, ProductList, Macros } from './UI'
import { normalize, sum, demo } from './utils'

export function Recipes({ recipes, open, mark, create }) {
  const [filter, setFilter] = useState('Все')
  const [search, setSearch] = useState('')
  const filters = {
    Все: () => true,
    Мои: (r) => r.mine,
    Избранное: (r) => r.saved,
    Сообщество: (r) => r.shared && r.photo == null,
  }
  const matching = recipes
    .filter(filters[filter])
    .filter((r) =>
      [r.title, ...r.ingredients.map((i) => i.name)].some((t) =>
        normalize(t).includes(normalize(search)),
      ),
    )
  return (
    <>
      <div className="line heading">
        <h1>Рецепты</h1>
        <button className="primary" onClick={create}>
          <Plus />
          Создать
        </button>
      </div>
      <SearchBox value={search} set={setSearch} placeholder="Блюдо или ингредиент" />
      <div className="filters">
        {Object.keys(filters).map((f) => (
          <button
            key={f}
            className={'chip ' + (f === filter ? 'active' : '')}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="cards">
        {matching.map((r) => (
          <RecipeCard key={r.id} recipe={r} open={open} mark={mark} />
        ))}
      </div>
      {!matching.length && (
        <section>
          {search
            ? 'Попробуй другое название или ингредиент.'
            : filter === 'Избранное'
              ? 'Нажми на закладку на фото, чтобы сохранить рецепт.'
              : filter === 'Мои'
                ? 'Создай свой первый рецепт.'
                : 'Пока никто не поделился рецептом.'}
        </section>
      )}
    </>
  )
}

export function Editor({ recipe, products, save }) {
  const [items, setItems] = useState(recipe?.ingredients || [])
  const [servings, setServings] = useState(recipe?.servings || 1)
  const [picking, setPicking] = useState(false)
  const [title, setTitle] = useState(recipe?.title || '')
  const [minutes, setMinutes] = useState(recipe?.minutes || 15)
  const [steps, setSteps] = useState(recipe?.steps || '')
  const [shared, setShared] = useState(recipe?.shared || false)
  const [image, setImage] = useState(undefined)
  const [busy, setBusy] = useState(false)
  const src = image === undefined ? recipe?.photo_url : image ? 'data:image/jpeg;base64,' + image : null
  if (picking)
    return (
      <>
        <button className="link" onClick={() => setPicking(false)}>
          <ArrowLeft />
          Назад
        </button>
        <ProductList
          products={products}
          choose={(p) => {
            setItems([...items, { ...p, product_id: p.id, grams: 100 }])
            setPicking(false)
          }}
        />
      </>
    )
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save({
          image,
          title: title.trim(),
          steps: steps.trim(),
          minutes: +minutes,
          servings: +servings,
          shared,
          ingredients: items.map((i) => ({ product_id: i.product_id, grams: +i.grams })),
        })
      }}
    >
      <PhotoPicker src={src} change={setImage} busy={busy} setBusy={setBusy} />
      <label>
        Название блюда
        <input
          value={title}
          required
          minLength={2}
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Например, домашние сырники"
        />
      </label>
      <div className="pair">
        <label>
          Порций
          <input
            type="number"
            min="1"
            max="50"
            required
            value={servings}
            onChange={(e) => setServings(e.target.value)}
          />
        </label>
        <label>
          Время, мин
          <input
            type="number"
            min="1"
            max="1440"
            required
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </label>
      </div>
      <h3>Ингредиенты</h3>
      {items.map((i, n) => (
        <div className="line ingredient" key={n}>
          <span className="grow">{i.name}</span>
          <input
            aria-label={'Граммы · ' + i.name}
            type="number"
            min=".1"
            max="5000"
            step="any"
            required
            value={i.grams}
            onChange={(e) =>
              setItems(items.map((item, k) => (k === n ? { ...item, grams: e.target.value } : item)))
            }
          />
          г
          <button
            className="icon"
            type="button"
            aria-label="Убрать ингредиент"
            onClick={() => setItems(items.filter((_, k) => k !== n))}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="chip"
        disabled={busy || items.length >= 50}
        onClick={() => setPicking(true)}
      >
        <Plus />
        Добавить ингредиент
      </button>
      {items.length > 0 && (
        <>
          <h3>На одну порцию</h3>
          <Macros values={sum(items, 1 / Math.max(1, +servings))} />
        </>
      )}
      <label>
        Приготовление
        <textarea
          required
          value={steps}
          maxLength={4000}
          placeholder="Опиши шаги приготовления"
          onChange={(e) => setSteps(e.target.value)}
        />
      </label>
      <label className="check">
        <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
        {demo
          ? 'Показать в разделе «Сообщество» в демо'
          : 'Поделиться рецептом, составом и фото со всеми пользователями'}
      </label>
      <button
        className="primary"
        disabled={busy || !items.length || title.trim().length < 2 || !steps.trim()}
      >
        Сохранить рецепт
      </button>
    </form>
  )
}
