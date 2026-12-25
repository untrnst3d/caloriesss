import React, { useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ChevronDown,
  Footprints,
  Plus,
  Trash2,
  ArrowUpRight,
  Flame,
} from 'lucide-react'
import { getDayProgress } from './dailyGoal'
import { RecipeCard } from './UI'
import { meals, now, fmt, shift, dateOf, dateLabel, fields, labels } from './utils'

function Summary({ total, target, edit }) {
  const progress = getDayProgress(target, total.kcal)
  const fraction = [4 * total.protein, 9 * total.fat, 4 * total.carbs]
  const energy = fraction.reduce((s, n) => s + n, 0) || 1
  return (
    <section className="summary">
      <div className="line">
        <div>
          <small>
            <Flame />
            Энергия за день
          </small>
          <strong>
            {Math.round(total.kcal).toLocaleString('ru-RU')} <span>ккал</span>
          </strong>
          <button onClick={edit}>
            {progress ? 'Цель ' + target.toLocaleString('ru-RU') + ' ккал' : 'Задать цель'}
            <ArrowUpRight />
          </button>
        </div>
        <div className="ring" style={{ '--progress': (progress?.percent || 0) + '%' }}>
          <div>
            <b>{progress ? Math.round(Math.abs(progress.remaining)) : '—'}</b>
            <small>{progress?.remaining < 0 ? 'сверх цели' : 'осталось'}</small>
          </div>
        </div>
      </div>
      <div className="nutrients">
        {fraction.map((v, i) => (
          <div key={i}>
            <small>{labels[i + 1]}</small>
            <b>{fmt(total[fields[i + 1]])} г</b>
            <div className="track">
              <div style={{ width: (100 * v) / energy + '%' }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
export function Diary({
  day,
  changeDay,
  diary,
  activities,
  profile,
  open,
  remove,
  recipes,
  view,
  mark,
  go,
}) {
  const [expanded, setExpanded] = useState(null)
  const featured = recipes.filter((r) => r.photo != null)
  const recipe = featured[dateOf(day).getDate() % featured.length]
  return (
    <>
      <div className="line heading">
        <h1>Дневник</h1>
        <div className="date">
          <button aria-label="Предыдущий день" onClick={() => changeDay(shift(day, -1))}>
            <ChevronLeft />
          </button>
          <label>
            <CalendarDays />
            {day === now() ? 'Сегодня' : dateLabel(day)}
            <input
              type="date"
              aria-label="Выбрать дату"
              value={day}
              onChange={(e) => e.target.value && changeDay(e.target.value)}
            />
          </label>
          <button aria-label="Следующий день" onClick={() => changeDay(shift(day, 1))}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="diary">
        <Summary
          total={diary.total}
          target={profile.calculation?.target_kcal}
          edit={() => open('profile')}
        />
        <div className="meal-stack">
          <section className="meals">
            <div className="line">
              <h2>Приёмы пищи</h2>
              <small>{dateLabel(day)}</small>
            </div>
            {meals.map((m) => {
              const rows = diary.entries
                .filter((e) => e.meal === m)
                .sort((a, b) => (a.meal_time || '99').localeCompare(b.meal_time || '99'))
              const times = [...new Set(rows.map((e) => e.meal_time).filter(Boolean))]
              const time = times.length > 1 ? times[0] + '–' + times.at(-1) : times[0]
              const total = Math.round(rows.reduce((s, e) => s + e.kcal, 0))
              const isOpen = expanded === m && rows.length > 0
              const add = () => open('pick', { meal: m })
              return (
                <div key={m} className="meal">
                  <div className="meal-head">
                    <button
                      className="meal-toggle"
                      aria-expanded={rows.length ? isOpen : undefined}
                      onClick={() => (rows.length ? setExpanded(isOpen ? null : m) : add())}
                    >
                      <span className="grow">
                        <span className="meal-title">
                          <b>{m}</b>
                          {time && <time>{time}</time>}
                        </span>
                        {!isOpen && rows.length > 0 && (
                          <small>{rows.map((e) => e.product_name).join(', ')}</small>
                        )}
                      </span>
                      {rows.length > 0 && (
                        <>
                          <span className="meal-total">{total} ккал</span>
                          <ChevronDown />
                        </>
                      )}
                    </button>
                    <button className="add" aria-label={'Добавить · ' + m} onClick={add}>
                      <Plus />
                    </button>
                  </div>
                  {isOpen && (
                    <div className="meal-content">
                      {rows.map((e) => (
                        <div className="entry line" key={e.id}>
                          <div className="grow">
                            {e.product_name}
                            <small>
                              {e.portion_name?.endsWith(' порц.')
                                ? e.portion_name
                                : [e.portion_name, fmt(e.grams) + ' г'].filter(Boolean).join(' · ')}{' '}
                              · {fmt(e.kcal)} ккал
                            </small>
                          </div>
                          <button
                            className="time-edit"
                            aria-label={'Изменить время · ' + e.product_name}
                            onClick={() => open('time', { entry: e })}
                          >
                            <Clock3 />
                            {e.meal_time || 'Время'}
                          </button>
                          <button
                            className="icon"
                            aria-label={'Удалить ' + e.product_name}
                            onClick={() => remove('diary', e.id)}
                          >
                            <Trash2 />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </section>
          <section className="activity">
            <button className="line" onClick={() => open('activity')}>
              <span className="tile">
                <Footprints />
              </span>
              <span className="grow">
                <b>Активность</b>
                <small>
                  {activities.total
                    ? fmt(activities.total) + ' ккал · отдельно от цели'
                    : 'Добавить тренировку'}
                </small>
              </span>
              <span className="add">
                <Plus />
              </span>
            </button>
            {activities.entries.map((a) => (
              <div key={a.id} className="entry line">
                <span className="grow">{a.name}</span>
                {fmt(a.kcal)} ккал
                <button
                  className="icon"
                  aria-label={'Удалить ' + a.name}
                  onClick={() => remove('activities', a.id)}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
          </section>
        </div>
        {recipe && (
          <div className="idea">
            <div className="line">
              <h2>Идея дня</h2>
              <button className="link" onClick={() => go(2)}>
                Все рецепты
                <ChevronRight />
              </button>
            </div>
            <RecipeCard recipe={recipe} open={view} mark={mark} />
          </div>
        )}
      </div>
    </>
  )
}
