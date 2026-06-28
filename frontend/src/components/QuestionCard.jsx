import React from 'react'
import PropTypes from 'prop-types'

function QuestionCard({ question, index, total, domain, difficulty }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-medium text-gray-500">
          Question {index + 1} of {total}
        </span>
        <div className="flex gap-2">
          <span className="px-3 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-700">
            {domain}
          </span>
          <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
            difficulty === 'Easy' ? 'bg-emerald-100 text-emerald-700' :
            difficulty === 'Hard' ? 'bg-red-100 text-red-700' :
            'bg-amber-100 text-amber-700'
          }`}>
            {difficulty}
          </span>
        </div>
      </div>

      <p className="text-xl font-semibold text-gray-900 leading-relaxed mb-6">
        {question?.text || question?.question || question}
      </p>

      <div className="bg-indigo-50 rounded-xl p-4">
        <p className="text-xs font-semibold text-indigo-700 mb-2 uppercase tracking-wide">Tips</p>
        <ul className="text-sm text-indigo-600 space-y-1">
          <li>• Speak clearly and at a comfortable pace</li>
          <li>• Take a moment to gather your thoughts before answering</li>
          <li>• Structure your answer: situation, action, result</li>
        </ul>
      </div>
    </div>
  )
}

QuestionCard.propTypes = {
  question: PropTypes.oneOfType([PropTypes.string, PropTypes.object]).isRequired,
  index: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  domain: PropTypes.string.isRequired,
  difficulty: PropTypes.string.isRequired,
}

export default QuestionCard
