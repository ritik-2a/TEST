import React, { createContext, useContext, useEffect, useState } from 'react'
import { signInWithPopup } from 'firebase/auth'
import { auth, googleProvider } from '../firebase'
import apiClient from '../api/client'

const AuthContext = createContext(null)

const STORAGE_KEY = 'interview_ai_auth'

function loadStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveAuth(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function clearAuth() {
  localStorage.removeItem(STORAGE_KEY)
}

// Shape the stored auth into the same currentUser interface the app uses
function buildUser(stored) {
  if (!stored) return null
  return {
    uid: stored.user_id,
    email: stored.email,
    displayName: stored.name,
  }
}

export function AuthProvider({ children }) {
  const [authData, setAuthData] = useState(loadStoredAuth)
  const [loading, setLoading] = useState(false)

  const currentUser = buildUser(authData)

  async function signUpWithEmail(email, password, name = '') {
    const res = await apiClient.post('/auth/register', { email, password, name: name || email.split('@')[0] })
    const data = res.data
    const stored = { token: data.access_token, user_id: data.user_id, email: data.email, name: data.name }
    saveAuth(stored)
    setAuthData(stored)
    return data
  }

  async function signInWithEmail(email, password) {
    const res = await apiClient.post('/auth/login', { email, password })
    const data = res.data
    const stored = { token: data.access_token, user_id: data.user_id, email: data.email, name: data.name }
    saveAuth(stored)
    setAuthData(stored)
    return data
  }

  async function signInWithGoogle() {
    // Sign in with Firebase Google OAuth to get user's email + name
    const result = await signInWithPopup(auth, googleProvider)
    const { email, displayName, uid } = result.user

    // Try to login first; if not found, register with firebase UID as password
    try {
      return await signInWithEmail(email, uid)
    } catch {
      // User not in backend yet — register them
      return await signUpWithEmail(email, uid, displayName || email.split('@')[0])
    }
  }

  function signOut() {
    clearAuth()
    setAuthData(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 30%, #c7d2fe 60%, #e0e7ff 100%)' }}>
        <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <AuthContext.Provider value={{ currentUser, authData, loading, signInWithGoogle, signInWithEmail, signUpWithEmail, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
