import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'

export default function Results() {
  const navigate = useNavigate()
  const [darkMode, setDarkMode] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 30%, #c7d2fe 60%, #e0e7ff 100%)' }}>
      <Sidebar darkMode={darkMode} onToggleDark={() => setDarkMode(!darkMode)} />
      <div className="flex-1 flex flex-col items-center justify-center gap-4 text-gray-600">
        <span className="text-5xl">📋</span>
        <h2 className="text-xl font-bold text-gray-700">Results</h2>
        <p className="text-gray-400 text-sm">Your detailed results will appear here after completing interviews.</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="mt-2 px-6 py-2.5 rounded-xl text-white text-sm font-semibold shadow-md"
          style={{ background: 'linear-gradient(90deg, #7c3aed, #6366f1)' }}
        >
          View History
        </button>
      </div>
    </div>
  )
}
