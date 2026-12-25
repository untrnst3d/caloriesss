import React, { useState } from 'react'
import { Camera, X } from 'lucide-react'

async function readPhoto(file) {
  if (file.size > 25 * 1024 * 1024) throw Error('Выбери фото до 25 МБ.')
  const url = URL.createObjectURL(file)
  try {
    const source = new Image()
    source.src = url
    await source.decode()
    const scale = Math.min(1, 1280 / Math.max(source.naturalWidth, source.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(source.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(source.naturalHeight * scale))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
    const result = canvas.toDataURL('image/jpeg', 0.86).split(',')[1]
    if (!result || result.length > 3000000) throw Error()
    return result
  } catch {
    throw Error('Не удалось открыть фото. Попробуй JPG, PNG или WebP.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function PhotoPicker({ src, change, busy, setBusy }) {
  const [error, setError] = useState('')
  async function choose(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      change(await readPhoto(file))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div>
      <div className={'photo-picker ' + (src ? 'filled' : '')}>
        {src && <img src={src} alt="Предпросмотр блюда" />}
        <label>
          <Camera />
          {busy ? 'Подготовка фото…' : src ? 'Заменить фото' : 'Добавить фото блюда'}
          <input
            aria-label="Фото блюда"
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={choose}
          />
        </label>
        {src && (
          <button
            type="button"
            className="icon"
            aria-label="Удалить фото блюда"
            disabled={busy}
            onClick={() => {
              change(null)
              setError('')
            }}
          >
            <X />
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
