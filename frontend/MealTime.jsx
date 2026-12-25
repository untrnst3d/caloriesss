import React, { useState } from 'react'
import { Clock3 } from 'lucide-react'

function localTime() {
  const date = new Date()
  return [date.getHours(), date.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':')
}

export function MealTime({ initial, today }) {
  const [value, setValue] = useState(() => initial ?? (today ? localTime() : ''))
  return (
    <div className="meal-clock">
      <label>
        <span>
          <Clock3 />
          Время приёма пищи
        </span>
        <input
          type="time"
          step="60"
          name="meal_time"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      {value ? (
        <button type="button" className="link" onClick={() => setValue('')}>
          Без времени
        </button>
      ) : (
        today && (
          <button type="button" className="link" onClick={() => setValue(localTime())}>
            Сейчас
          </button>
        )
      )}
    </div>
  )
}
