import React from 'react'
import { Moon, Sun, LogOut, KeyRound, UserRound, ShieldCheck } from 'lucide-react'
import { api } from './client'
import ProfilePhoto from './ProfilePhoto'
import { demo } from './utils'

export function Settings({ theme, setTheme, user, logout, run, open }) {
  return (
    <>
      <h1 className="heading">Настройки</h1>
      <div className="settings">
        <section>
          <h2>Оформление</h2>
          <div className="pair">
            {['light', 'dark'].map((t, i) => (
              <button
                key={t}
                aria-pressed={t === theme}
                className={'chip ' + (theme === t ? 'active' : '')}
                onClick={() => setTheme(t)}
              >
                {i ? <Moon /> : <Sun />}
                {i ? 'Тёмная' : 'Светлая'}
              </button>
            ))}
          </div>
        </section>
        <section>
          <div className="line">
            <h2>
              <UserRound />
              {user.username}
            </h2>
            <button className="link" onClick={() => open('profile')}>
              Анкета
            </button>
          </div>
          {demo ? (
            <p>
              Демонстрационный профиль. После перезагрузки вернутся примеры записей. Тема сохраняется на
              этом устройстве.
            </p>
          ) : (
            <ProfilePhoto />
          )}
        </section>
        {!demo && (
          <section>
            <h2>
              <ShieldCheck />
              Безопасность
            </h2>
            <details>
              <summary>
                <KeyRound />
                Сменить пароль
              </summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const { current, next, repeat } = Object.fromEntries(new FormData(e.target))
                  run(async () => {
                    if (next !== repeat) throw Error('Пароли не совпадают')
                    await api('/auth/password', 'POST', { current, new: next })
                    await logout()
                  })
                }}
              >
                <label>
                  Текущий пароль
                  <input name="current" type="password" autoComplete="current-password" required />
                </label>
                <label>
                  Новый пароль, от 15 символов
                  <input
                    name="next"
                    type="password"
                    autoComplete="new-password"
                    minLength={15}
                    maxLength={128}
                    required
                  />
                </label>
                <label>
                  Повтори пароль
                  <input name="repeat" type="password" autoComplete="new-password" required />
                </label>
                <small>После смены пароля войди заново на всех устройствах.</small>
                <button className="primary">Изменить пароль</button>
              </form>
            </details>
            <div className="line">
              <button className="link" onClick={() => logout()}>
                <LogOut />
                Выйти
              </button>
              <button className="link" onClick={() => logout(true)}>
                Выйти везде
              </button>
            </div>
          </section>
        )}
      </div>
    </>
  )
}

export function Profile({ data, save }) {
  const c = data.calculation
  const p = data.profile || { sex: 'female', activity: 'low', goal: 'maintain' }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const value = Object.fromEntries(new FormData(e.target))
        for (const k of ['age', 'height', 'weight']) value[k] = +value[k]
        save(value)
      }}
    >
      <div className="pair">
        <label>
          Пол
          <select name="sex" defaultValue={p.sex}>
            <option value="female">Женский</option>
            <option value="male">Мужской</option>
          </select>
        </label>
        <label>
          Возраст, лет
          <input
            name="age"
            type="number"
            min={19}
            max={78}
            defaultValue={p.age}
            placeholder="19–78"
            required
          />
        </label>
        <label>
          Рост, см
          <input
            name="height"
            type="number"
            min={120}
            max={230}
            step=".1"
            defaultValue={p.height}
            required
          />
        </label>
        <label>
          Вес, кг
          <input
            name="weight"
            type="number"
            min={35}
            max={250}
            step=".1"
            defaultValue={p.weight}
            required
          />
        </label>
      </div>
      <label>
        Активность
        <select name="activity" defaultValue={p.activity}>
          <option value="low">Низкая</option>
          <option value="light">Лёгкая</option>
          <option value="moderate">Средняя</option>
          <option value="high">Высокая</option>
        </select>
      </label>
      <label>
        Цель
        <select name="goal" defaultValue={p.goal}>
          <option value="lose">Снизить вес</option>
          <option value="maintain">Поддерживать вес</option>
          <option value="gain">Набрать вес</option>
        </select>
      </label>
      {c && (
        <div>
          <h3>По сохранённой анкете</h3>
          <p>
            Базовый обмен — {c.resting_kcal} ккал. Для поддержания веса — {c.maintenance_kcal} ккал.
            Ориентир на день — {c.target_kcal} ккал.
          </p>
          {c.minimum_applied && <small>Применён нижний предел расчёта.</small>}
        </div>
      )}
      <button className="primary">Сохранить и пересчитать</button>
    </form>
  )
}
