import { addDays, todayKey } from './date.js'

const DEMO_DAYS = [
  {
    text: 'Сдала первый прототип в Figma — приняли почти без правок.',
    difference: 'Впервые показала работу незнакомой группе.',
    mood: 'good',
  },
  {
    text: 'Полдня чинила сетку в макете, вечером просто гуляла по набережной.',
    difference: 'Разобралась с auto layout — раньше обходила его стороной.',
    mood: 'ok',
  },
  {
    text: 'Встреча с командой: спорили про сценарий онбординга, нашли лучшее решение.',
    difference: 'Первый раз вела встречу сама.',
    mood: 'good',
  },
  {
    text: 'День из одних созвонов. К вечеру не помнила, что было утром.',
    difference: 'Первый день, когда я устала от Zoom.',
    mood: 'hard',
  },
  {
    text: 'Купила билеты в Петербург на декабрь.',
    difference: 'Впервые за полгода строю планы на поездку.',
    mood: 'good',
  },
  {
    text: 'Писала текст для презентации, переписала четыре раза.',
    difference: '',
    mood: null,
  },
  {
    text: 'Бегала утром в парке — три километра, потом кофе на скамейке.',
    difference: 'Первый раз вышла на пробежку за месяц.',
    mood: 'good',
  },
  {
    text: 'Обсуждали с научруком диплом.',
    difference: 'Поменяли тему — теперь она про дневники.',
    mood: 'good',
  },
  {
    text: 'Смотрела лекцию по прототипированию и делала конспект.',
    difference: 'Попробовала конспектировать в Obsidian.',
    mood: 'ok',
  },
  {
    text: 'Готовила пасту с лимоном по новому рецепту.',
    difference: 'В кои-то веки готовила сама, а не заказывала.',
    mood: 'good',
  },
  {
    text: 'Созвон с командой отменили, освободился вечер.',
    difference: '',
    mood: null,
  },
  {
    text: 'Провела пять интервью про то, как люди запоминают дни.',
    difference: 'Было страшно спрашивать первой.',
    mood: 'ok',
  },
  {
    text: 'День без интернета — авария на линии.',
    difference: 'Прочитала 80 страниц книги.',
    mood: 'good',
  },
  {
    text: 'Разбирала старые фото и нашла снимки с поездки.',
    difference: 'Поняла, что помню далеко не всё.',
    mood: 'ok',
  },
]

export function buildDemoEntries() {
  const today = todayKey()
  return DEMO_DAYS.map((day, index) => {
    const date = addDays(today, -(index + 1))
    const createdAt = new Date(`${date}T20:00:00`).toISOString()
    return {
      id: `demo-${index + 1}`,
      date,
      text: day.text,
      difference: day.difference,
      mood: day.mood,
      createdAt,
      updatedAt: createdAt,
    }
  })
}
