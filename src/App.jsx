import DiaryApp from './components/DiaryApp.jsx'
import LoginScreen from './components/LoginScreen.jsx'
import ResetPasswordScreen from './components/ResetPasswordScreen.jsx'
import { useAuth } from './hooks/useAuth.js'

function App() {
  const {
    user,
    loading,
    error,
    recovery,
    login,
    register,
    logout,
    requestReset,
    setNewPassword,
    cancelRecovery,
    clearError,
  } = useAuth()

  // Пока сессия восстанавливается, ничего не показываем: без вспышки экрана входа.
  if (loading) return null

  // Ссылка из письма важнее уже восстановленной сессии восстановления.
  if (recovery) {
    return (
      <ResetPasswordScreen
        onSave={setNewPassword}
        onCancel={cancelRecovery}
        error={error}
        onClearError={clearError}
      />
    )
  }

  if (!user) {
    return (
      <LoginScreen
        onLogin={login}
        onRegister={register}
        onRequestReset={requestReset}
        error={error}
        onClearError={clearError}
      />
    )
  }

  return <DiaryApp user={user} onLogout={logout} />
}

export default App
