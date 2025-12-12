import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './components/Toast'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import AnatomyPage from './pages/AnatomyPage'
import ChoicePage from './pages/ChoicePage'
import MeasurementPage from './pages/MeasurementPage'
import ExercisePage from './pages/ExercisePage'
import SessionsPage from './pages/SessionsPage'

// Wrapper for public routes (redirect if authenticated)
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  
  if (loading) return null
  if (isAuthenticated) return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={
        <PublicRoute><LoginPage /></PublicRoute>
      } />
      <Route path="/signup" element={
        <PublicRoute><SignupPage /></PublicRoute>
      } />
      <Route path="/" element={
        <ProtectedRoute><AnatomyPage /></ProtectedRoute>
      } />
      <Route path="/choice/:muscleGroup" element={
        <ProtectedRoute><ChoicePage /></ProtectedRoute>
      } />
      <Route path="/measurement/:muscleGroup" element={
        <ProtectedRoute><MeasurementPage /></ProtectedRoute>
      } />
      <Route path="/exercise/:muscleGroup" element={
        <ProtectedRoute><ExercisePage /></ProtectedRoute>
      } />
      <Route path="/sessions" element={
        <ProtectedRoute><SessionsPage /></ProtectedRoute>
      } />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <div className="app">
          <AppRoutes />
        </div>
      </ToastProvider>
    </AuthProvider>
  )
}

export default App
