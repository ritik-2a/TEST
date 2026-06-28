import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { collection, query, orderBy, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import Sidebar from '../components/Sidebar'

const DOMAINS = [
  {
    id: 'software_engineering',
    label: 'Software Engineering',
    subtitle: 'Code your way to success',
    icon: '💻',
    bg: 'from-violet-400 to-indigo-500',
  },
  {
    id: 'data_science',
    label: 'Data Science',
    subtitle: 'Dive into the world of data',
    icon: '📊',
    bg: 'from-blue-300 to-cyan-400',
  },
  {
    id: 'behavioral',
    label: 'Behavioral',
    subtitle: 'Master the soft skills',
    icon: '🧠',
    bg: 'from-red-300 to-rose-400',
  },
  {
    id: 'hr',
    label: 'HR Round',
    subtitle: 'Prepare for HR questions',
    icon: '💼',
    bg: 'from-amber-300 to-orange-400',
  },
]

const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', color: 'bg-emerald-500', activeClass: 'bg-emerald-500 text-white shadow-lg shadow-emerald-200', dot: '✓' },
  { id: 'medium', label: 'Medium', color: 'bg-amber-400', activeClass: 'bg-amber-400 text-white shadow-lg shadow-amber-200', dot: '🟡' },
  { id: 'hard', label: 'Hard', color: 'bg-red-500', activeClass: 'bg-red-500 text-white shadow-lg shadow-red-200', dot: '🔴' },
]

const DURATIONS = ['5 min', '10 min', '15 min', '20 min', '30 min']

export default function Home() {
  const { currentUser, signOut } = useAuth()
  const navigate = useNavigate()
  const [selectedDomain, setSelectedDomain] = useState('software_engineering')
  const [selectedDifficulty, setSelectedDifficulty] = useState('easy')
  const [selectedDuration, setSelectedDuration] = useState('')
  const [darkMode, setDarkMode] = useState(false)
  const [showAICoach, setShowAICoach] = useState(true)
  const [sessions, setSessions] = useState([])
  const [statsLoading, setStatsLoading] = useState(true)

  const firstName = currentUser?.displayName?.split(' ')[0] || 'there'

  useEffect(() => {
    async function fetchSessions() {
      if (!currentUser) return
      try {
        const q = query(
          collection(db, 'users', currentUser.uid, 'sessions'),
          orderBy('created_at', 'desc')
        )
        const snap = await getDocs(q)
        setSessions(snap.docs.map((d) => d.data()))
      } catch {
        // non-critical
      } finally {
        setStatsLoading(false)
      }
    }
    fetchSessions()
  }, [currentUser])

  const totalInterviews = sessions.length
  const avgScore = sessions.length
    ? Math.round(sessions.reduce((s, x) => s + (x.aggregate_score ?? 0), 0) / sessions.length * 100)
    : 0

  // Improvement: recent half vs older half
  const half = Math.floor(sessions.length / 2)
  let improvement = 0
  if (sessions.length >= 2) {
    const recent = sessions.slice(0, half || 1)
    const older = sessions.slice(half || 1)
    const recentAvg = recent.reduce((s, x) => s + (x.aggregate_score ?? 0), 0) / recent.length
    const olderAvg = older.reduce((s, x) => s + (x.aggregate_score ?? 0), 0) / older.length
    improvement = Math.round((recentAvg - olderAvg) * 100)
  }

  // Total time: estimate 20 min per session
  const totalMinutes = totalInterviews * 20
  const totalTimeLabel = totalMinutes >= 60
    ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60 > 0 ? totalMinutes % 60 + 'm' : ''}`
    : `${totalMinutes}m`

  function handleStart() {
    navigate(`/interview?domain=${selectedDomain}&difficulty=${selectedDifficulty}`)
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 30%, #c7d2fe 60%, #e0e7ff 100%)' }}>
      {/* Decorative background shapes */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-violet-300/20 blur-3xl" />
        <div className="absolute top-1/2 -left-20 w-72 h-72 rounded-full bg-indigo-300/20 blur-3xl" />
        <div className="absolute bottom-0 right-1/3 w-80 h-80 rounded-full bg-purple-200/30 blur-3xl" />
      </div>

      <Sidebar darkMode={darkMode} onToggleDark={() => setDarkMode(!darkMode)} />

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Header */}
        <header className="flex items-start justify-between px-8 pt-6 pb-2">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Hello, {firstName} <span>👋</span>
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">Ready to crack your next interview?</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Notification bell */}
            <button className="w-10 h-10 bg-white/70 backdrop-blur rounded-full flex items-center justify-center shadow-sm hover:bg-white transition-colors">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-gray-600">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" strokeLinecap="round" />
              </svg>
            </button>
            {/* Avatar */}
            <div className="flex items-center gap-2 bg-white/70 backdrop-blur rounded-full px-3 py-1.5 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center text-white text-sm font-bold">
                {firstName[0]?.toUpperCase()}
              </div>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 text-gray-500">
                <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <button
              onClick={signOut}
              className="text-xs text-gray-400 hover:text-red-500 transition-colors"
              title="Sign out"
            >
              Sign out
            </button>
          </div>
        </header>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-8 py-4 space-y-6">
          {/* Stats row */}
          <div className="grid grid-cols-4 gap-4">
            <StatCard
              icon="🔥"
              label="Interviews Taken"
              value={statsLoading ? '—' : totalInterviews}
            />
            <StatCard
              icon="⭐"
              label="Avg Score"
              value={statsLoading ? '—' : `${avgScore}%`}
            />
            <StatCard
              icon="📈"
              label="Improvement"
              value={statsLoading ? '—' : `${improvement >= 0 ? '+' : ''}${improvement}%`}
              valueClass={improvement >= 0 ? 'text-emerald-600' : 'text-red-500'}
            />
            <StatCard
              icon="🕐"
              label="Total Time"
              value={statsLoading ? '—' : (totalInterviews === 0 ? '0m' : totalTimeLabel)}
            />
          </div>

          {/* Choose Domain */}
          <div>
            <h2 className="text-base font-bold text-gray-800 mb-3">Choose Interview Domain</h2>
            <div className="grid grid-cols-4 gap-4">
              {DOMAINS.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDomain(d.id)}
                  className={`relative bg-white rounded-2xl p-4 text-left transition-all shadow-sm hover:shadow-md focus:outline-none ${
                    selectedDomain === d.id
                      ? 'ring-2 ring-violet-500 shadow-lg shadow-violet-100'
                      : 'hover:ring-1 hover:ring-violet-200'
                  }`}
                >
                  {/* Domain image area */}
                  <div className={`w-full h-28 rounded-xl mb-3 bg-gradient-to-br ${d.bg} flex items-center justify-center text-5xl`}>
                    {d.icon}
                  </div>
                  <p className="font-bold text-gray-800 text-sm">{d.label}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{d.subtitle}</p>
                  {selectedDomain === d.id && (
                    <div className="absolute bottom-3 right-3 w-5 h-5 bg-violet-500 rounded-full flex items-center justify-center">
                      <svg viewBox="0 0 24 24" fill="white" className="w-3 h-3">
                        <path d="M9 12l2 2 4-4" stroke="white" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                      </svg>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Choose Difficulty + Duration */}
          <div>
            <h2 className="text-base font-bold text-gray-800 mb-3">Choose Difficulty</h2>
            <div className="flex items-center gap-3 flex-wrap">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDifficulty(d.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all focus:outline-none ${
                    selectedDifficulty === d.id
                      ? d.activeClass
                      : 'bg-white text-gray-600 shadow-sm hover:shadow-md'
                  }`}
                >
                  <span className="text-xs">{d.dot}</span>
                  {d.label}
                </button>
              ))}

              {/* Duration dropdown */}
              <div className="relative ml-2">
                <select
                  value={selectedDuration}
                  onChange={(e) => setSelectedDuration(e.target.value)}
                  className="appearance-none bg-white border border-gray-200 rounded-full px-5 py-2.5 text-sm text-gray-600 font-medium shadow-sm pr-10 focus:outline-none focus:ring-2 focus:ring-violet-400 cursor-pointer"
                >
                  <option value="">Select Duration</option>
                  {DURATIONS.map((dur) => (
                    <option key={dur} value={dur}>{dur}</option>
                  ))}
                </select>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                  <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          </div>

          {/* Start Interview button */}
          <button
            onClick={handleStart}
            className="w-full py-4 rounded-2xl text-white font-bold text-lg shadow-lg shadow-violet-200 hover:shadow-xl hover:shadow-violet-300 transition-all hover:-translate-y-0.5 active:translate-y-0"
            style={{ background: 'linear-gradient(90deg, #7c3aed 0%, #6366f1 50%, #818cf8 100%)' }}
          >
            Start Interview →
          </button>

          {/* Spacer for AI Coach overlap */}
          <div className="h-4" />
        </div>
      </div>

      {/* AI Coach floating card */}
      {showAICoach && (
        <div className="fixed bottom-6 right-6 w-64 bg-white rounded-2xl shadow-2xl shadow-violet-200/50 p-4 z-20">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center text-xl">
                🤖
              </div>
              <span className="font-bold text-gray-800 text-sm">AI Coach</span>
            </div>
            <button
              onClick={() => setShowAICoach(false)}
              className="text-gray-300 hover:text-gray-500 transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                <circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" />
              </svg>
            </button>
          </div>
          <div className="bg-gray-50 rounded-xl p-3 mb-3">
            <p className="text-sm text-gray-700 font-medium">Hi {firstName} 👋</p>
            <p className="text-sm text-gray-500 mt-0.5">Let's practice today's interview!</p>
          </div>
          <button
            onClick={handleStart}
            className="w-full py-2 rounded-xl text-white text-sm font-semibold transition-all hover:opacity-90"
            style={{ background: 'linear-gradient(90deg, #7c3aed, #6366f1)' }}
          >
            Start Quick Round &gt;
          </button>
        </div>
      )}
    </div>
  )
}

function StatCard({ icon, label, value, valueClass = 'text-gray-800' }) {
  return (
    <div className="bg-white/80 backdrop-blur rounded-2xl px-5 py-4 flex items-center gap-3 shadow-sm">
      <span className="text-2xl">{icon}</span>
      <div>
        <p className={`text-xl font-bold ${valueClass}`}>{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  )
}
