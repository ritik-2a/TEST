import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import Sidebar from '../components/Sidebar'

export default function Settings() {
  const { currentUser, signOut } = useAuth()
  const [darkMode, setDarkMode] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 30%, #c7d2fe 60%, #e0e7ff 100%)' }}>
      <Sidebar darkMode={darkMode} onToggleDark={() => setDarkMode(!darkMode)} />
      <div className="flex-1 flex flex-col overflow-y-auto px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Settings</h1>
        <div className="max-w-lg space-y-4">
          <div className="bg-white/80 backdrop-blur rounded-2xl p-5 shadow-sm">
            <h2 className="font-semibold text-gray-700 mb-1">Account</h2>
            <p className="text-sm text-gray-500">{currentUser?.displayName}</p>
            <p className="text-sm text-gray-400">{currentUser?.email}</p>
          </div>
          <button
            onClick={signOut}
            className="w-full py-3 rounded-2xl text-white font-semibold text-sm shadow-sm bg-red-500 hover:bg-red-600 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  )
}
