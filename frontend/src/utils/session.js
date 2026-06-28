export function generateSessionId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  // Timestamp-based fallback
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function aggregateScores(scoreArray) {
  if (!scoreArray || scoreArray.length === 0) {
    return {
      aggregate_score: 0,
      by_dimension: {
        semantic_similarity: 0,
        keyword_coverage: 0,
        sentiment: 0,
        grammar: 0,
      },
      question_count: 0,
    }
  }

  const count = scoreArray.length

  const sum = scoreArray.reduce(
    (acc, s) => ({
      overall: acc.overall + (s.overall_score ?? 0),
      semantic_similarity: acc.semantic_similarity + (s.semantic_similarity ?? 0),
      keyword_coverage: acc.keyword_coverage + (s.keyword_coverage ?? 0),
      sentiment: acc.sentiment + (s.sentiment ?? 0),
      grammar: acc.grammar + (s.grammar ?? 0),
    }),
    { overall: 0, semantic_similarity: 0, keyword_coverage: 0, sentiment: 0, grammar: 0 }
  )

  return {
    aggregate_score: Math.round(sum.overall / count),
    by_dimension: {
      semantic_similarity: Math.round(sum.semantic_similarity / count),
      keyword_coverage: Math.round(sum.keyword_coverage / count),
      sentiment: Math.round(sum.sentiment / count),
      grammar: Math.round(sum.grammar / count),
    },
    question_count: count,
  }
}
