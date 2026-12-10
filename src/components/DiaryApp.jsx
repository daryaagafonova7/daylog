import { useEffect, useState } from 'react'
import { todayKey, addDays } from '../lib/date.js'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs.jsx'
import HistoryTab from './HistoryTab.jsx'
import StorageNotice from './StorageNotice.jsx'
import TodayTab from './TodayTab.jsx'
import { useEntries } from '../hooks/useEntries.js'

export default function DiaryApp({ user, sessionSaved, onLogout }) {
  const { entries, upsertEntry, deleteEntry, clearAll, storageNotice, backupSaved } = useEntries()
  const [today, setToday] = useState(todayKey)
  const [tab, setTab] = useState('today')

  // Если вкладка открыта через полночь, дата на экране обновится сама.
  useEffect(() => {
    const timerId = setInterval(() => setToday(todayKey()), 30_000)
    return () => clearInterval(timerId)
  }, [])

  const todayEntry = entries.find((entry) => entry.date === today)
  const tomorrow = addDays(today, 1)
  const tomorrowEntry = entries.find((entry) => entry.date === tomorrow)

  return (
    <div className="app">
      <div className="app-glow" aria-hidden="true" />

      <header className="app-header">
        <div className="app-header__top">
          <p className="app-kicker">Дневник воспоминаний</p>
          <div className="app-user">
            <span className="app-user__name">{user.username}</span>
            <button type="button" className="app-user__logout" onClick={onLogout}>
              Выйти
            </button>
          </div>
        </div>
      </header>

      <StorageNotice
        notice={storageNotice}
        backupSaved={backupSaved}
        sessionSaved={sessionSaved}
      />

      <Tabs value={tab} onValueChange={setTab} className="gap-6" aria-label="Разделы дневника">
        <TabsList className="tabs-list">
          <TabsTrigger value="today" className="tab-trigger">
            Сегодня
          </TabsTrigger>
          <TabsTrigger value="history" className="tab-trigger">
            История
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="today"
          forceMount
          className="tab-content data-[state=inactive]:hidden"
        >
          <TodayTab
            today={today}
            entry={todayEntry}
            tomorrow={tomorrow}
            tomorrowEntry={tomorrowEntry}
            onSave={upsertEntry}
            onDeleteEntry={deleteEntry}
          />
        </TabsContent>

        <TabsContent
          value="history"
          forceMount
          className="tab-content data-[state=inactive]:hidden"
        >
          <HistoryTab
            entries={entries}
            onSave={upsertEntry}
            onDeleteEntry={deleteEntry}
            onClearAll={clearAll}
            onGoToToday={() => setTab('today')}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
