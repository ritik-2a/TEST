import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import apiClient from '../api/client'
import ScoreRadar from '../components/ScoreRadar'
import SessionHistoryChart from '../components/SessionHistoryChart'
import Sidebar from '../components/Sidebar'

function StatCard({ label, value }) {
  return (
    <div className="bg-white/80 backdrop-blur rounded-2xl shadow-sm border border-white/50 p-5 text-center">
      <p className="text-2xl font-bold text-violet-600">{value ?? '—'}</p>
      <p className="text-sm text-gray-500 mt-1">{label}</p>
    </div>
  )
}

function Dashboard() {
  const { currentUser, signOut } = useAuth()
  const navigate = useNavigate()
  const [sessions, setSessions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [expandedSession, setExpandedSession] = useState(null)
  const [darkMode, setDarkMode] = useState(false)

  const firstName = currentUser?.displayName?.split(' ')[0] || 'there'

  useEffect(() => {
    async function fetchSessions() {
      try {
        const res = await apiClient.get(`/sessions/${currentUser.uid}`)
        setSessions(res.data.sessions || [])
      } catch {
        setError('Failed to load sessions.')
      } finally {
        setIsLoading(false)
      }
    }
    if (currentUser) fetchSessions()
  }, [currentUser])

  const totalSessions = sessions.length
  const avgScore = sessions.length
    ? Math.round(sessions.reduce((s, x) => s + (x.aggregate_score ?? 0), 0) / sessions.length * 100)
    : null

  const domainGroups = sessions.reduce((acc, s) => {
    acc[s.domain] = (acc[s.domain] || []).concat(s.aggregate_score ?? 0)
    return acc
  }, {})
  const bestDomain = Object.entries(domainGroups).sort(
    (a, b) => b[1].reduce((s, v) => s + v, 0) / b[1].length - a[1].reduce((s, v) => s + v, 0) / a[1].length
  )[0]?.[0] ?? null

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 30%, #c7d2fe 60%, #e0e7ff 100%)' }}>
      {/* Decorative shapes */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-violet-300/20 blur-3xl" />
        <div className="absolute top-1/2 -left-20 w-72 h-72 rounded-full bg-indigo-300/20 blur-3xl" />
      </div>

      <Sidebar darkMode={darkMode} onToggleDark={() => setDarkMode(!darkMode)} />

      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Header */}
        <header className="flex items-center justify-between px-8 pt-6 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Results & History</h1>
            <p className="text-sm text-gray-500 mt-0.5">Review your past interview sessions</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white/70 backdrop-blur rounded-full px-3 py-1.5 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center text-white text-sm font-bold">
                {firstName[0]?.toUpperCase()}
              </div>
              <span className="text-sm text-gray-600 hidden sm:block">{currentUser?.displayName}</span>
            </div>
            <button
              onClick={signOut}
              className="text-xs text-gray-400 hover:text-red-500 transition-colors"
            >
              Sign out
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 pb-8 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse bg-white/50 rounded-2xl h-24 w-full" />
              ))}
            </div>
          ) : (
            <>
              {/* Stats row */}
              <div className="grid grid-cols-3 gap-4">
                <StatCard label="Total Sessions" value={totalSessions} />
                <StatCard label="Average Score" value={avgScore !== null ? `${avgScore}%` : null} />
                <StatCard label="Best Domain" value={bestDomain
                  ? bestDomain.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
                  : null} />
              </div>

              {/* Chart */}
              <div className="bg-white/80 backdrop-blur rounded-2xl p-5 shadow-sm">
                <SessionHistoryChart sessions={sessions} />
              </div>

              {/* Session list */}
              <div>
                <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Recent Sessions</p>
                {sessions.length === 0 && (
                  <div className="bg-white/80 backdrop-blur rounded-2xl border border-white/50 p-8 text-center text-gray-400">
                    No sessions yet.{' '}
                    <button onClick={() => navigate('/')} className="text-violet-600 hover:underline font-medium">
                      Start your first interview!
                    </button>
                  </div>
                )}
                <div className="space-y-3">
                  {sessions.slice(0, 10).map((session, i) => {
                    const sid = session.session_id || i
                    const isExpanded = expandedSession === sid
                    const score = Math.round((session.aggregate_score ?? 0) * 100)
                    const scoreColor = score >= 80 ? 'text-emerald-600' : score >= 60 ? 'text-amber-500' : 'text-red-500'
                    return (
                      <div key={sid} className="bg-white/80 backdrop-blur rounded-2xl shadow-sm border border-white/50 overflow-hidden">
                        <button
                          onClick={() => setExpandedSession(isExpanded ? null : sid)}
                          className="w-full flex items-center justify-between p-5 text-left focus:outline-none focus:ring-2 focus:ring-violet-400 rounded-2xl"
                        >
                          <div>
                            <p className="font-semibold text-gray-900">
                              {(session.domain || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                            </p>
                            <p className="text-sm text-gray-400 mt-0.5">
                              {session.difficulty} · {session.total_questions ?? session.question_count ?? 0} questions ·{' '}
                              {session.timestamp ? new Date(session.timestamp).toLocaleDateString() : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`text-xl font-bold ${scoreColor}`}>{score}%</span>
                            <span className="text-gray-300 text-sm">{isExpanded ? '▲' : '▼'}</span>
                          </div>
                        </button>
                        {isExpanded && session.by_dimension && (
                          <div className="px-5 pb-5 border-t border-gray-100">
                            <ScoreRadar scores={{
                              ...session.by_dimension,
                              overall_score: session.aggregate_score,
                            }} />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* CTA */}
              <button
                onClick={() => navigate('/')}
                className="w-full py-4 rounded-2xl text-white font-bold text-base shadow-lg shadow-violet-200 hover:shadow-xl transition-all hover:-translate-y-0.5"
                style={{ background: 'linear-gradient(90deg, #7c3aed 0%, #6366f1 50%, #818cf8 100%)' }}
              >
                Start New Interview →
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
