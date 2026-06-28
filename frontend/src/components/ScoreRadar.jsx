import React from 'react'
import PropTypes from 'prop-types'
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'

function ScoreRadar({ scores }) {
  const data = [
    { subject: 'Semantic', value: Math.round(scores?.semantic_similarity ?? 0) },
    { subject: 'Keywords', value: Math.round(scores?.keyword_coverage ?? 0) },
    { subject: 'Sentiment', value: Math.round(scores?.sentiment ?? 0) },
    { subject: 'Grammar', value: Math.round(scores?.grammar ?? 0) },
    { subject: 'Overall', value: Math.round(scores?.overall_score ?? 0) },
  ]

  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data}>
        <PolarGrid stroke="#e5e7eb" />
        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: '#6b7280' }} />
        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
        <Radar
          name="Score"
          dataKey="value"
          stroke="#4f46e5"
          fill="#4f46e5"
          fillOpacity={0.6}
        />
        <Tooltip formatter={(v) => [`${v}%`, 'Score']} />
      </RadarChart>
    </ResponsiveContainer>
  )
}

ScoreRadar.propTypes = {
  scores: PropTypes.shape({
    semantic_similarity: PropTypes.number,
    keyword_coverage: PropTypes.number,
    sentiment: PropTypes.number,
    grammar: PropTypes.number,
    overall_score: PropTypes.number,
  }).isRequired,
}

export default ScoreRadar
