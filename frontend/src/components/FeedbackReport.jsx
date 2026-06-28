import React, { useState } from 'react'
import PropTypes from 'prop-types'

function ScoreBar({ label, value }) {
  const pct = Math.round(value ?? 0)
  const color = pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-amber-500' : 'bg-red-500'
  return (
    <div className="mb-3">
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-600">{label}</span>
        <span className="font-semibold text-gray-800">{pct}%</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

ScoreBar.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.number,
}

const FeedbackReport = React.memo(function FeedbackReport({ scores, questionText, transcript }) {
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false)

  const overall = Math.round(scores?.overall_score ?? 0)
  const overallColor = overall >= 80 ? 'text-emerald-600' : overall >= 60 ? 'text-amber-500' : 'text-red-500'
  const overallBg = overall >= 80 ? 'bg-emerald-50 border-emerald-200' : overall >= 60 ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200'

  const strengths = scores?.strengths || []
  const improvements = scores?.improvements || []

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
      {/* Overall score */}
      <div className={`rounded-xl border p-4 text-center ${overallBg}`}>
        <p className="text-sm font-medium text-gray-500 mb-1">Overall Score</p>
        <p className={`text-5xl font-bold ${overallColor}`}>{overall}%</p>
      </div>

      {/* Question */}
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Question</p>
        <p className="text-sm text-gray-700">{questionText}</p>
      </div>

      {/* Score bars */}
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Score Breakdown</p>
        <ScoreBar label="Semantic Similarity" value={scores?.semantic_similarity} />
        <ScoreBar label="Keyword Coverage" value={scores?.keyword_coverage} />
        <ScoreBar label="Sentiment" value={scores?.sentiment} />
        <ScoreBar label="Grammar" value={scores?.grammar} />
      </div>

      {/* Strengths */}
      {strengths.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Strengths</p>
          <ul className="space-y-1">
            {strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-emerald-500 mt-0.5">✓</span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Improvements */}
      {improvements.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Areas to Improve</p>
          <ul className="space-y-1">
            {improvements.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                <span className="text-amber-500 mt-0.5">⚠</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Transcript collapsible */}
      {transcript && (
        <div>
          <button
            onClick={() => setIsTranscriptOpen((v) => !v)}
            className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded"
          >
            <span>{isTranscriptOpen ? '▲' : '▼'}</span>
            {isTranscriptOpen ? 'Hide' : 'Show'} your transcript
          </button>
          {isTranscriptOpen && (
            <div className="mt-2 bg-gray-50 rounded-xl p-4 text-sm text-gray-700 border border-gray-200">
              {transcript}
            </div>
          )}
        </div>
      )}
    </div>
  )
})

FeedbackReport.propTypes = {
  scores: PropTypes.shape({
    overall_score: PropTypes.number,
    semantic_similarity: PropTypes.number,
    keyword_coverage: PropTypes.number,
    sentiment: PropTypes.number,
    grammar: PropTypes.number,
    strengths: PropTypes.arrayOf(PropTypes.string),
    improvements: PropTypes.arrayOf(PropTypes.string),
  }).isRequired,
  questionText: PropTypes.string.isRequired,
  transcript: PropTypes.string,
}

FeedbackReport.defaultProps = {
  transcript: '',
}

export default FeedbackReport
