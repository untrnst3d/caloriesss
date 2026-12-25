import React, { useEffect, useRef, useState } from 'react'
import { Brand } from './UI'
import { Eye, EyeOff, ArrowRight } from 'lucide-react'
import { api } from './client.js'

export default function AuthGate({ children }) {
  const [show, setShow] = useState(false)
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)
  const [unavailable, setUnavailable] = useState(false)
  const [register, setRegister] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const generation = useRef(0)

  async function checkSession(showLoading = true) {
    const request = ++generation.current
    if (showLoading) setChecking(true)
    setUnavailable(false)
    try {
      const result = await api('/auth/me')
      if (request === generation.current) setUser(result.user)
    } catch (e) {
      if (request !== generation.current) return
      setUser(null)
      if (e.status !== 401) setUnavailable(true)
    } finally {
      if (request === generation.current) setChecking(false)
    }
  }

  function notifyTabs() {
    try {
      localStorage.setItem('nutriday-auth-change', String(Date.now()))
    } catch {}
  }

  useEffect(() => {
    checkSession()
    const expired = () => {
      generation.current++
      setUser(null)
      setChecking(false)
      setError('Сессия закончилась. Войди снова')
    }
    const changed = (event) => {
      if (event.key === 'nutriday-auth-change') checkSession()
    }
    window.addEventListener('nutriday-session-ended', expired)
    window.addEventListener('storage', changed)
    const focused = () => checkSession(false)
    window.addEventListener('focus', focused)
    return () => {
      generation.current++
      window.removeEventListener('nutriday-session-ended', expired)
      window.removeEventListener('storage', changed)
      window.removeEventListener('focus', focused)
    }
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    setError('')
    if (register && password !== confirmation) return setError('Пароли не совпадают')
    if (!password.trim()) return setError('Пароль не должен состоять из пробелов')
    setBusy(true)
    const request = ++generation.current
    try {
      const result = await api(register ? '/auth/register' : '/auth/login', 'POST', {
        username,
        password,
      })
      if (request !== generation.current) return
      setUser(result.user)
      setPassword('')
      setConfirmation('')
      notifyTabs()
    } catch (e) {
      if (request === generation.current) setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function logout(all = false) {
    if (busy) return
    setBusy(true)
    setError('')
    generation.current++
    try {
      await api(all ? '/auth/logout-all' : '/auth/logout', 'POST')
      generation.current++
      setUser(null)
      setRegister(false)
      setChecking(false)
      setPassword('')
      notifyTabs()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (checking)
    return (
      <main>
        <p role="status">Проверяем вход…</p>
      </main>
    )
  if (unavailable)
    return (
      <main>
        <section>
          <h1>NutriDay</h1>
          <p role="alert">Не удалось подключиться к серверу.</p>
          <button onClick={checkSession}>Повторить</button>
        </section>
      </main>
    )
  if (user)
    return (
      <>
        {children(user, logout)}
        {error && (
          <div className="toast" role="alert">
            {error}
          </div>
        )}
      </>
    )
  return (
    <main className="auth-page">
      <div className="cover" role="img" aria-label="Йогурт с ягодами и бананом" />
      <section>
        <Brand />
        <h1>{register ? 'Регистрация' : 'С возвращением'}</h1>
        <p>{register ? 'Создай свой дневник питания.' : 'Войди в свой дневник питания.'}</p>
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            <label>
              Логин
              <input
                autoComplete="username"
                required
                minLength="3"
                maxLength="32"
                autoCapitalize="none"
                pattern="[A-Za-z0-9_]+"
                value={username}
                placeholder="Твой логин"
                onChange={(e) => setUsername(e.target.value)}
              />
              {register && <small>3–32 символа, латиница, цифры и _</small>}
            </label>
            <label>
              Пароль
              <span className="pass">
                <input
                  type={show ? 'text' : 'password'}
                  required
                  minLength={register ? 15 : 8}
                  maxLength="128"
                  autoComplete={register ? 'new-password' : 'current-password'}
                  value={password}
                  placeholder={register ? 'От 15 символов' : 'Введи пароль'}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={show ? 'Скрыть пароль' : 'Показать пароль'}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </button>
              </span>
            </label>
            {register && (
              <label>
                Повтори пароль
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmation}
                  required
                  onChange={(e) => setConfirmation(e.target.value)}
                />
              </label>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="primary">
              {busy ? 'Подожди…' : register ? 'Создать аккаунт' : 'Войти'}
              <ArrowRight />
            </button>
          </fieldset>
        </form>
        <button
          className="link"
          disabled={busy}
          onClick={() => {
            setRegister(!register)
            setError('')
            setPassword('')
            setConfirmation('')
            setShow(false)
          }}
        >
          {register ? 'Уже есть аккаунт? Войти' : 'Создать аккаунт'}
        </button>
      </section>
    </main>
  )
}
