import { MealTime } from './MealTime'
import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  ShoppingBasket,
  ChefHat,
  Settings2,
  Plus,
  UserRound,
  Trash2,
  Pencil,
} from 'lucide-react'
import '@fontsource-variable/onest'
import './style.css'
import AuthGate from './Auth'
import { api } from './client'
import { demo, now, dateLabel } from './utils'
import { Brand, Sheet, ProductList, Portion, NewProduct } from './UI'
import { Diary } from './Diary'
import { Recipes, Editor } from './Recipes'
import { Profile, Settings } from './Settings'

const tabs = ['Дневник', 'Продукты', 'Рецепты', 'Настройки']
const titles = {
  time: 'Время приёма пищи',
  profile: 'Моя анкета',
  activity: 'Добавить активность',
  create: 'Новый продукт',
  edit: 'Новый рецепт',
  confirm: 'Удалить рецепт?',
  pick: 'Добавить еду',
}
function App({ user, logout }) {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light')
  const [tab, setTab] = useState(0)
  const [day, setDay] = useState(now)
  const [daily, setDaily] = useState(null)
  const [products, setProducts] = useState([])
  const [recipes, setRecipes] = useState([])
  const [profile, setProfile] = useState(null)
  const [modal, setModal] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [retry, setRetry] = useState(0)
  const sequence = useRef(0)
  const working = useRef(false)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name=theme-color]').content = theme === 'dark' ? '#111a17' : '#f6f7f2'
    try {
      localStorage.setItem('nutriday-theme', theme)
    } catch {}
  }, [theme])
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2600)
    return () => clearTimeout(timer)
  }, [message])
  useEffect(() => {
    let active = true
    Promise.all([api('/profile'), api('/products'), api('/recipes')])
      .then(([p, items, rs]) => {
        if (active) {
          setProfile(p)
          setProducts(items.sort((a, b) => a.id - b.id))
          setRecipes(rs)
        }
      })
      .catch((e) => {
        if (active) setError(e.message)
      })
    return () => {
      active = false
    }
  }, [retry])
  async function loadDay(value) {
    const seq = ++sequence.current
    const [diary, activities] = await Promise.all([
      api('/diary?day=' + value),
      api('/activities?day=' + value),
    ])
    if (seq === sequence.current) setDaily({ day: value, diary, activities })
  }
  useEffect(() => {
    setDaily(null)
    loadDay(day).catch((e) => setError(e.message))
    return () => {
      sequence.current++
    }
  }, [day, retry])
  function open(type, params = {}) {
    setError('')
    setModal({ type, ...params })
  }
  function close() {
    setModal(null)
    setError('')
  }
  function go(i) {
    close()
    setTab(i)
    window.scrollTo(0, 0)
  }
  async function run(action) {
    if (working.current) return
    working.current = true
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(e.message)
    } finally {
      working.current = false
      setBusy(false)
    }
  }
  function changeDay(value) {
    setError('')
    setDay(value)
  }
  function writeDay(path, payload) {
    run(async () => {
      await api(path, payload ? 'POST' : 'DELETE', payload)
      go(0)
      setMessage(payload ? 'Добавлено в дневник' : 'Запись удалена')
      await loadDay(day)
    })
  }
  function view(recipe, meal = 'Завтрак') {
    open('recipe', { recipe, meal })
  }
  function mark(r) {
    run(async () => {
      const saved = !r.saved
      await api('/recipes/' + r.id + '/bookmark?saved=' + saved, 'PUT')
      setRecipes((rs) => rs.map((x) => (x.id === r.id ? { ...x, saved } : x)))
    })
  }
  const { type, meal = 'Завтрак', recipe, product } = modal || {}
  function saveRecipe(data) {
    run(async () => {
      const result = await api(
        recipe ? '/recipes/' + recipe.id : '/recipes',
        recipe ? 'PUT' : 'POST',
        data,
      )
      go(2)
      const updated = await api('/recipes')
      setRecipes(updated)
      const saved = updated.find((r) => r.id === result.id)
      if (saved) view(saved, meal)
    })
  }
  return (
    <main aria-busy={busy}>
      <header className="line">
        <Brand />
        <div className="line">
          {demo && <span className="demo">Демо</span>}
          <button
            className="avatar"
            aria-label="Моя анкета"
            disabled={!profile || daily?.day !== day}
            onClick={() => open('profile')}
          >
            <UserRound />
            {user.username}
          </button>
        </div>
      </header>
      {error && !modal && (
        <div role="alert" className="line">
          {error}
          <button
            className="link"
            onClick={() => {
              setError('')
              setRetry((n) => n + 1)
            }}
          >
            Обновить
          </button>
        </div>
      )}
      {!profile || !daily || daily.day !== day ? (
        !error && <p role="status">Загружаем дневник…</p>
      ) : (
        <>
          {tab === 0 && (
            <Diary
              {...daily}
              profile={profile}
              changeDay={changeDay}
              go={go}
              open={open}
              recipes={recipes}
              view={view}
              mark={mark}
              remove={(kind, id) => writeDay('/' + kind + '/' + id)}
            />
          )}
          {tab === 1 && (
            <>
              <div className="line heading">
                <h1>Продукты</h1>
                <button className="primary" onClick={() => open('create')}>
                  <Plus />
                  Свой продукт
                </button>
              </div>
              <section>
                <div className="line">
                  <h2>Каталог</h2>
                  <small>{products.length.toLocaleString('ru-RU')} позиций</small>
                </div>
                <ProductList products={products} choose={(p) => open('product', { product: p })} />
              </section>
            </>
          )}
          {tab === 2 && (
            <Recipes recipes={recipes} open={view} mark={mark} create={() => open('edit')} />
          )}
          {tab === 3 && <Settings {...{ theme, setTheme, user, logout, run, open }} />}
          <nav aria-label="Разделы">
            {tabs.map((name, i) => {
              const Icon = [BookOpen, ShoppingBasket, ChefHat, Settings2][i]
              return (
                <button key={name} aria-current={tab === i ? 'page' : undefined} onClick={() => go(i)}>
                  <Icon />
                  {name}
                </button>
              )
            })}
          </nav>
          {modal && (
            <Sheet
              key={type}
              title={
                type === 'edit' && recipe
                  ? 'Изменить рецепт'
                  : titles[type] || product?.name || recipe?.title
              }
              close={() => {
                if (!working.current) close()
              }}
            >
              <fieldset disabled={busy}>
                {type === 'time' && (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault()
                      const meal_time = event.target.elements.meal_time.value || null
                      run(async () => {
                        await api('/diary/' + modal.entry.id + '/time', 'PATCH', { meal_time })
                        close()
                        await loadDay(day)
                        setMessage(meal_time ? 'Время сохранено' : 'Время убрано')
                      })
                    }}
                  >
                    <h3>{modal.entry.product_name}</h3>
                    <small>
                      {modal.entry.meal} · {dateLabel(day)}
                    </small>
                    <MealTime initial={modal.entry.meal_time || ''} today={day === now()} />
                    <button className="primary">Сохранить</button>
                  </form>
                )}
                {type === 'profile' && (
                  <Profile
                    data={profile}
                    save={(p) =>
                      run(async () => {
                        const saved = await api('/profile', 'PUT', p)
                        setProfile(saved)
                        close()
                        setMessage('Цель на день · ' + saved.calculation.target_kcal + ' ккал')
                      })
                    }
                  />
                )}
                {type === 'activity' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const { name, kcal } = Object.fromEntries(new FormData(e.target))
                      writeDay('/activities', { day, name, kcal: +kcal })
                    }}
                  >
                    <label>
                      Занятие · {dateLabel(day)}
                      <input name="name" required maxLength={80} placeholder="Прогулка" />
                    </label>
                    <label>
                      Расход, ккал
                      <input name="kcal" type="number" step="any" min=".1" max="10000" required />
                    </label>
                    <button className="primary">Добавить</button>
                  </form>
                )}
                {type === 'pick' && (
                  <>
                    <div className="line">
                      <h3>
                        {meal} · {dateLabel(day)}
                      </h3>
                      <button className="link" onClick={() => open('create', { meal })}>
                        <Plus />
                        Свой продукт
                      </button>
                    </div>
                    <details>
                      <summary>Выбрать рецепт</summary>
                      {recipes.map((r) => (
                        <button key={r.id} className="item" onClick={() => view(r, meal)}>
                          {r.title}
                        </button>
                      ))}
                    </details>
                    <ProductList
                      compact
                      products={products}
                      choose={(p) => open('product', { product: p, meal })}
                    />
                  </>
                )}
                {type === 'create' && (
                  <NewProduct
                    save={(data) =>
                      run(async () => {
                        const p = await api('/products', 'POST', data)
                        setProducts([p, ...products])
                        open('product', { product: p, meal })
                      })
                    }
                  />
                )}
                {type === 'edit' && <Editor recipe={recipe} products={products} save={saveRecipe} />}
                {(type === 'product' || type === 'recipe') && (
                  <>
                    {recipe?.mine && (
                      <div className="line">
                        <button className="link" onClick={() => open('edit', { recipe, meal })}>
                          <Pencil />
                          Изменить
                        </button>
                        <button
                          className="link danger"
                          onClick={() => open('confirm', { recipe, meal })}
                        >
                          <Trash2 />
                          Удалить
                        </button>
                      </div>
                    )}
                    <Portion
                      {...{ product, recipe, meal, day, run }}
                      save={(data) =>
                        writeDay(recipe ? '/recipes/' + recipe.id + '/diary' : '/diary', data)
                      }
                    />
                  </>
                )}
                {type === 'confirm' && (
                  <>
                    <p>«{recipe.title}» исчезнет из книги рецептов. Записи в дневнике сохранятся.</p>
                    <div className="pair">
                      <button className="chip" onClick={() => view(recipe, meal)}>
                        Отмена
                      </button>
                      <button
                        className="primary"
                        onClick={() =>
                          run(async () => {
                            await api('/recipes/' + recipe.id, 'DELETE')
                            setRecipes(recipes.filter((r) => r.id !== recipe.id))
                            close()
                          })
                        }
                      >
                        Удалить
                      </button>
                    </div>
                  </>
                )}
              </fieldset>
              {error && <p role="alert">{error}</p>}
            </Sheet>
          )}
        </>
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </main>
  )
}
try {
  document.documentElement.dataset.theme =
    localStorage.getItem('nutriday-theme') === 'dark' ? 'dark' : 'light'
} catch {}
createRoot(document.getElementById('root')).render(
  demo ? (
    <App user={{ username: 'Саша' }} />
  ) : (
    <AuthGate>{(user, logout) => <App key={user.id} user={user} logout={logout} />}</AuthGate>
  ),
)
