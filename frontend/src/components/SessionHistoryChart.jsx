import React from 'react'
import PropTypes from 'prop-types'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

function formatDate(dateStr) {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function SessionHistoryChart({ sessions }) {
  if (!sessions || sessions.length < 2) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-center text-gray-500">
        Complete more sessions to see your progress.
      </div>
    )
  }

  const data = sessions.slice(-10).map((s) => ({
    date: formatDate(s.created_at || s.createdAt || s.date),
    score: Math.round(s.aggregate_score ?? s.score ?? 0),
    domain: s.domain || '',
  }))

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <p className="text-sm font-semibold text-gray-500 mb-4 uppercase tracking-wide">Score Over Time</p>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#9ca3af' }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#9ca3af' }} />
          <Tooltip
            formatter={(value, _, props) => [`${value}%`, props.payload.domain || 'Score']}
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke="#4f46e5"
            strokeWidth={2}
            dot={{ fill: '#4f46e5', r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

SessionHistoryChart.propTypes = {
  sessions: PropTypes.arrayOf(
    PropTypes.shape({
      aggregate_score: PropTypes.number,
      score: PropTypes.number,
      created_at: PropTypes.string,
      createdAt: PropTypes.string,
      date: PropTypes.string,
      domain: PropTypes.string,
    })
  ).isRequired,
}

export default SessionHistoryChart
