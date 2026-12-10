import DiaryApp from './components/DiaryApp.jsx'
import LoginScreen from './components/LoginScreen.jsx'
import { useAuth } from './hooks/useAuth.js'

function App() {
  const { user, error, sessionSaved, login, logout, clearError } = useAuth()

  if (!user) {
    return <LoginScreen onLogin={login} error={error} onClearError={clearError} />
  }

  return <DiaryApp user={user} sessionSaved={sessionSaved} onLogout={logout} />
}

export default App
