import React, { useEffect, useReducer, useCallback, useState, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import apiClient from '../api/client'
import { generateSessionId, aggregateScores } from '../utils/session'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'

// ─── Constants ────────────────────────────────────────────────────────────────

const PHASES = { IDLE: 'IDLE', LISTENING: 'LISTENING', PROCESSING: 'PROCESSING', FEEDBACK: 'FEEDBACK', COMPLETE: 'COMPLETE' }
const FILLER_WORDS = ['um', 'uh', 'like', 'basically', 'literally', 'actually', 'right', 'okay', 'so', 'well']

// Domain category labels (for the dropdown header)
const DOMAIN_CATEGORY_LABEL = {
  software_engineering: 'Key Concepts',
  data_science: 'Core Topics',
  behavioral: 'Key Points',
  hr: 'Focus Areas',
}

const WAVEFORM_HEIGHTS = [20, 45, 70, 55, 80, 40, 65, 90, 50, 75, 35, 60, 85, 45, 70, 55, 95, 40, 65, 80, 30, 55, 75, 45, 85, 60, 40, 70, 50, 90, 35, 65, 80, 45, 55, 75, 60, 40, 85, 50]

// ─── Reducer ──────────────────────────────────────────────────────────────────

const initialState = {
  questions: [],
  currentIndex: 0,
  phase: PHASES.IDLE,
  scores: [],
  sessionId: generateSessionId(),
  error: null,
  isLoadingQuestions: true,
  lastScore: null,
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_QUESTIONS': return { ...state, questions: action.payload, isLoadingQuestions: false }
    case 'SET_ERROR': return { ...state, error: action.payload, isLoadingQuestions: false }
    case 'DISMISS_ERROR': return { ...state, error: null }
    case 'SET_PHASE': return { ...state, phase: action.payload }
    case 'SET_SCORE': return { ...state, scores: [...state.scores, action.payload], phase: PHASES.FEEDBACK, lastScore: action.payload }
    case 'NULL_SCORE': return { ...state, scores: [...state.scores, null], phase: PHASES.FEEDBACK, lastScore: null, error: 'Evaluation timed out — answer saved.' }
    case 'NEXT_QUESTION': return { ...state, phase: PHASES.IDLE, currentIndex: state.currentIndex + 1, lastScore: null }
    case 'SKIP_QUESTION': return { ...state, phase: PHASES.IDLE, currentIndex: state.currentIndex + 1, scores: [...state.scores, null], lastScore: null }
    case 'COMPLETE': return { ...state, phase: PHASES.COMPLETE }
    default: return state
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Waveform({ isActive }) {
  return (
    <div className="flex items-end justify-center gap-0.5 h-20 w-full">
      {WAVEFORM_HEIGHTS.map((h, i) => (
        <div
          key={i}
          className="wave-bar rounded-full flex-1 max-w-[6px]"
          style={{
            height: isActive ? `${h}%` : '15%',
            background: isActive
              ? `linear-gradient(to top, #ec4899, #a855f7, #6366f1)`
              : 'rgba(255,255,255,0.15)',
            animationDuration: `${0.4 + (i % 7) * 0.1}s`,
            animationDelay: `${(i % 5) * 0.08}s`,
            transition: 'height 0.3s ease',
          }}
        />
      ))}
    </div>
  )
}

function FillerHighlightedText({ text }) {
  if (!text) return null
  const words = text.split(/(\s+)/)
  return (
    <>
      {words.map((word, i) => {
        const clean = word.toLowerCase().replace(/[.,!?;:]/g, '')
        if (FILLER_WORDS.includes(clean)) {
          return <span key={i} className="filler-highlight">{word}</span>
        }
        return <span key={i}>{word}</span>
      })}
    </>
  )
}

function ScoreBar({ label, value, color = '#a855f7' }) {
  const pct = Math.round(value ?? 0)
  return (
    <div className="mb-2">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-white/60">{label}</span>
        <span className="text-white font-semibold">{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.1)' }}>
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: `linear-gradient(to right, ${color}, #a855f7)` }} />
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Interview() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { currentUser } = useAuth()

  const domain = params.get('domain') || 'software_engineering'
  const difficulty = (params.get('difficulty') || 'easy')
  const difficultyLabel = difficulty.charAt(0).toUpperCase() + difficulty.slice(1)

  const { transcript, interimTranscript, isListening, error: speechError, startListening, stopListening, resetTranscript } = useSpeechRecognition()

  // Timer state
  const [elapsed, setElapsed] = useState(0)
  const timerRef = useRef(null)
  const MAX_TIME = 120 // 2 minutes

  // UI state
  const [smartTipsOpen, setSmartTipsOpen] = useState(true)
  const [showExampleAnswer, setShowExampleAnswer] = useState(false)

  // Derived transcript display
  const liveText = transcript + (interimTranscript ? ' ' + interimTranscript : '')
  const fillerCount = liveText.split(/\s+/).filter(w => FILLER_WORDS.includes(w.toLowerCase().replace(/[.,!?;:]/g, ''))).length
  const wordCount = liveText.trim().split(/\s+/).filter(Boolean).length
  const wpm = elapsed > 0 ? Math.round((wordCount / elapsed) * 60) : 0
  const confidence = Math.min(95, Math.max(50, 78 - fillerCount * 3 + Math.min(wordCount, 30)))
  const clarity = confidence >= 80 ? 'Excellent' : confidence >= 65 ? 'Good' : 'Fair'
  const clarityColor = confidence >= 80 ? '#4ade80' : confidence >= 65 ? '#4ade80' : '#fbbf24'


  // Load questions
  useEffect(() => {
    async function fetchQuestions() {
      try {
        const res = await apiClient.get('/questions', { params: { domain, difficulty, limit: 7 } })
        dispatch({ type: 'SET_QUESTIONS', payload: res.data.questions })
      } catch {
        dispatch({ type: 'SET_ERROR', payload: 'Failed to load questions.' })
      }
    }
    fetchQuestions()
  }, [domain, difficulty])

  // Timer: count up when listening
  useEffect(() => {
    if (isListening) {
      setElapsed(0)
      timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000)
      dispatch({ type: 'SET_PHASE', payload: PHASES.LISTENING })
    } else {
      clearInterval(timerRef.current)
      if (state.phase === PHASES.LISTENING) {
        dispatch({ type: 'SET_PHASE', payload: PHASES.IDLE })
      }
    }
    return () => clearInterval(timerRef.current)
  }, [isListening])

  // Auto-stop at max time
  useEffect(() => {
    if (elapsed >= MAX_TIME && isListening) stopListening()
  }, [elapsed, isListening, stopListening])

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key === 'r' || e.key === 'R') {
        if (state.phase === PHASES.IDLE || state.phase === PHASES.LISTENING) toggleRecording()
      }
      if ((e.key === 'n' || e.key === 'N') && state.phase === PHASES.FEEDBACK) {
        handleNext()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [state.phase, isListening, transcript])

  function toggleRecording() {
    if (isListening) {
      stopListening()
    } else {
      resetTranscript()
      setElapsed(0)
      startListening()
    }
  }

  const handleSubmitAnswer = useCallback(async () => {
    const finalTranscript = transcript.trim()
    if (!finalTranscript) return
    if (isListening) stopListening()

    dispatch({ type: 'SET_PHASE', payload: PHASES.PROCESSING })
    const currentQuestion = state.questions[state.currentIndex]
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 60000)

    try {
      const res = await apiClient.post('/evaluate', {
        question_id: currentQuestion.id,
        question_text: currentQuestion.question,
        candidate_response: finalTranscript,
        reference_answer: '',
        domain,
        session_id: state.sessionId,
        uid: currentUser.uid,
      }, { signal: controller.signal })
      clearTimeout(timeoutId)

      const raw = res.data
      const normalised = {
        overall_score: Math.round((raw.overall_score ?? 0) * 100),
        semantic_similarity: Math.round((raw.semantic_similarity ?? 0) * 100),
        keyword_coverage: Math.round((raw.keyword_coverage ?? 0) * 100),
        sentiment: Math.round((raw.sentiment_score ?? 0) * 100),
        grammar: Math.round((raw.grammar_score ?? 0) * 100),
        strengths: raw.strengths ?? [],
        improvements: raw.improvements ?? [],
      }
      dispatch({ type: 'SET_SCORE', payload: normalised })
    } catch (err) {
      clearTimeout(timeoutId)
      if (err.name === 'AbortError') dispatch({ type: 'NULL_SCORE' })
      else {
        dispatch({ type: 'SET_ERROR', payload: 'Evaluation failed. Please try again.' })
        dispatch({ type: 'SET_PHASE', payload: PHASES.IDLE })
      }
    }
  }, [transcript, state.questions, state.currentIndex, state.sessionId, domain, currentUser, isListening, stopListening])

  const handleNext = useCallback(async () => {
    const isLast = state.currentIndex >= state.questions.length - 1
    if (isLast) {
      dispatch({ type: 'COMPLETE' })
      const validScores = state.scores.filter(Boolean)
      const aggregated = aggregateScores(validScores)
      try {
        const question_scores = validScores.map(s => ({
          semantic_similarity: (s.semantic_similarity ?? 0) / 100,
          keyword_coverage: (s.keyword_coverage ?? 0) / 100,
          sentiment_score: (s.sentiment ?? 0) / 100,
          grammar_score: (s.grammar ?? 0) / 100,
          overall_score: (s.overall_score ?? 0) / 100,
          feedback_points: [], strengths: s.strengths ?? [], improvements: s.improvements ?? [],
        }))
        await apiClient.post('/sessions', {
          session_id: state.sessionId, uid: currentUser.uid, domain,
          timestamp: new Date().toISOString(), question_scores,
          aggregate_score: (aggregated.aggregate_score ?? 0) / 100,
          total_questions: validScores.length,
        })
      } catch { /* non-blocking */ }
      navigate('/dashboard')
    } else {
      resetTranscript()
      setElapsed(0)
      dispatch({ type: 'NEXT_QUESTION' })
    }
  }, [state.currentIndex, state.questions.length, state.scores, state.sessionId, domain, currentUser, navigate, resetTranscript])

  function handleSkip() {
    if (state.currentIndex >= state.questions.length - 1) { navigate('/dashboard'); return }
    resetTranscript(); setElapsed(0)
    dispatch({ type: 'SKIP_QUESTION' })
  }

  // Format timer mm:ss
  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  // Loading state
  if (state.isLoadingQuestions) {
    return (
      <div className="interview-bg flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full border-4 border-purple-500 border-t-transparent animate-spin mx-auto mb-4" />
          <p className="text-white/60 text-sm font-medium">Loading questions…</p>
        </div>
      </div>
    )
  }

  const currentQuestion = state.questions[state.currentIndex]
  const questionText = currentQuestion?.question || currentQuestion?.text || ''
  const isRecording = isListening
  const hasTranscript = liveText.trim().length > 0
  const canSubmit = transcript.trim().length > 0 && !isListening && state.phase === PHASES.IDLE

  const score = state.lastScore

  // Smart Tips: derived from the actual question's keywords (from backend)
  const tips = {
    category: DOMAIN_CATEGORY_LABEL[domain] || 'Key Concepts',
    keywords: currentQuestion?.keywords?.length > 0
      ? currentQuestion.keywords
      : ['Structure your answer clearly', 'Use specific examples', 'Be concise'],
  }

  return (
    <div className="interview-bg min-h-screen flex flex-col overflow-hidden">

      {/* ── TOP PROGRESS BAR ────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-4 pt-4 pb-2">
        <div className="glass-card rounded-full px-5 py-3 flex items-center gap-4">
          {/* Question counter */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <span className="text-white font-bold text-sm whitespace-nowrap">
              Question {state.currentIndex + 1} / {state.questions.length || 7}
            </span>
          </div>

          {/* Progress bar */}
          <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.1)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${((state.currentIndex + (state.phase === PHASES.FEEDBACK ? 1 : 0)) / (state.questions.length || 7)) * 100}%`,
                background: 'linear-gradient(to right, #ec4899, #f59e0b)',
              }}
            />
          </div>

          {/* Difficulty */}
          <span className="text-white/70 text-sm font-medium flex-shrink-0">
            Difficulty: <span className="text-white font-semibold">{difficultyLabel}</span>
          </span>

          {/* Controls */}
          <button
            onClick={handleSkip}
            className="flex-shrink-0 px-4 py-1.5 rounded-full text-white text-xs font-semibold transition-all hover:bg-white/10"
            style={{ border: '1px solid rgba(255,255,255,0.2)' }}
          >
            Skip Question
          </button>
          <button
            onClick={() => { resetTranscript(); setElapsed(0); dispatch({ type: 'SET_PHASE', payload: PHASES.IDLE }) }}
            className="flex-shrink-0 flex items-center gap-1.5 px-4 py-1.5 rounded-full text-white text-xs font-semibold transition-all hover:bg-white/10"
            style={{ border: '1px solid rgba(255,255,255,0.2)' }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
              <path d="M1 4v6h6M23 20v-6h-6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Repeat Question (R)
          </button>
        </div>
      </div>

      {/* ── MAIN LAYOUT ─────────────────────────────────────────────────── */}
      <div className="flex-1 flex gap-4 px-4 pb-4 overflow-hidden">

        {/* LEFT COLUMN ─ main interview area */}
        <div className="flex-1 flex flex-col gap-3 min-w-0 overflow-y-auto">

          {/* Interviewer card */}
          <div className="glass-card rounded-2xl px-5 py-3 flex items-center gap-4 flex-shrink-0">
            <div className="relative flex-shrink-0">
              <div className="w-12 h-12 rounded-full overflow-hidden" style={{ border: '2px solid rgba(168,85,247,0.5)' }}>
                <div className="w-full h-full bg-gradient-to-br from-violet-400 to-purple-700 flex items-center justify-center text-white text-xl font-bold">
                  {currentUser?.displayName?.[0]?.toUpperCase() || 'U'}
                </div>
              </div>
              {isRecording && (
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-red-500 rounded-full border-2 border-[#0f0520]" />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-white font-bold text-base">{currentUser?.displayName || 'Candidate'}</span>
                <span className="text-white/40 text-sm">(Interviewee)</span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5 text-purple-400">
                  <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" strokeLinecap="round" />
                </svg>
                <span className="mono text-sm font-medium" style={{ color: elapsed > 90 ? '#f87171' : '#c4b5fd' }}>
                  {formatTime(elapsed)} / {formatTime(MAX_TIME)}
                </span>
              </div>
            </div>
            {/* Error banner inline */}
            {(state.error || speechError) && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs text-red-300" style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }}>
                <span>{state.error || speechError}</span>
                <button onClick={() => dispatch({ type: 'DISMISS_ERROR' })} className="text-red-400 hover:text-red-200">✕</button>
              </div>
            )}
          </div>

          {/* Question card */}
          <div className="glass-card rounded-2xl p-5 flex-shrink-0">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full bg-purple-400" />
              <span className="text-purple-300 font-semibold text-sm tracking-wide">Interview Question</span>
            </div>
            <div className="rounded-xl p-4" style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <p className="text-white text-lg font-semibold leading-relaxed">
                {questionText}
              </p>
            </div>

            {/* Live Transcription — shown when there's any text */}
            {(hasTranscript || isRecording) && (
              <div className="mt-3 rounded-xl p-4" style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="flex items-center gap-2 mb-2">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5 text-purple-400">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" strokeLinecap="round" />
                  </svg>
                  <span className="text-purple-300 text-xs font-semibold tracking-wide">Live Transcription</span>
                </div>
                <p className="text-white/80 text-sm leading-relaxed min-h-[2.5rem]">
                  {hasTranscript
                    ? <FillerHighlightedText text={liveText} />
                    : <span className="text-white/30 italic">Listening{isRecording ? <span className="cursor-blink">|</span> : '…'}</span>
                  }
                  {isRecording && hasTranscript && <span className="cursor-blink text-purple-400 ml-0.5">|</span>}
                </p>

                {/* Confidence + WPM row */}
                {hasTranscript && (
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex items-center gap-2 flex-1">
                      <span className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                      <span className="text-white/50 text-xs">Confidence: <span className="text-amber-400 font-semibold">{confidence}%</span></span>
                      <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.1)' }}>
                        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${confidence}%`, background: 'linear-gradient(to right, #f59e0b, #fbbf24)' }} />
                      </div>
                    </div>
                    <span className="text-white/40 text-xs flex-shrink-0">Speaking Rate: <span className="text-white/70 font-medium">{wpm} WPM</span></span>
                  </div>
                )}
              </div>
            )}

            {/* Feedback phase: score breakdown */}
            {state.phase === PHASES.FEEDBACK && score && (
              <div className="mt-3 rounded-xl p-4 space-y-2" style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(168,85,247,0.2)' }}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-white font-bold text-sm">Your Score</span>
                  <span className="text-2xl font-bold" style={{ color: score.overall_score >= 80 ? '#4ade80' : score.overall_score >= 60 ? '#fbbf24' : '#f87171' }}>
                    {score.overall_score}%
                  </span>
                </div>
                <ScoreBar label="Semantic Match" value={score.semantic_similarity} color="#6366f1" />
                <ScoreBar label="Keyword Coverage" value={score.keyword_coverage} color="#a855f7" />
                <ScoreBar label="Clarity & Tone" value={score.sentiment} color="#ec4899" />
                <ScoreBar label="Grammar" value={score.grammar} color="#8b5cf6" />
              </div>
            )}
          </div>

          {/* Microphone + waveform */}
          <div className="relative flex flex-col items-center justify-center flex-shrink-0 py-2">
            {/* Waveform */}
            <div className="w-full px-4 mb-2">
              <Waveform isActive={isRecording} />
            </div>

            {/* Mic button */}
            <div className="relative flex items-center justify-center mb-3">
              {isRecording && (
                <>
                  <div className="recording-ring absolute w-24 h-24 rounded-full" style={{ border: '2px solid rgba(168,85,247,0.4)' }} />
                  <div className="recording-ring absolute w-32 h-32 rounded-full" style={{ border: '2px solid rgba(168,85,247,0.2)', animationDelay: '0.5s' }} />
                </>
              )}
              <button
                onClick={state.phase === PHASES.FEEDBACK || state.phase === PHASES.PROCESSING ? undefined : toggleRecording}
                disabled={state.phase === PHASES.PROCESSING || state.phase === PHASES.FEEDBACK}
                className={`mic-float relative w-16 h-16 rounded-full flex items-center justify-center transition-all focus:outline-none ${
                  isRecording
                    ? 'shadow-2xl'
                    : state.phase === PHASES.PROCESSING
                    ? 'opacity-50 cursor-not-allowed'
                    : 'hover:scale-110 cursor-pointer'
                }`}
                style={{
                  background: isRecording
                    ? 'linear-gradient(135deg, #ec4899, #a855f7)'
                    : 'linear-gradient(135deg, #4c1d95, #7c3aed)',
                  boxShadow: isRecording ? '0 0 30px rgba(168,85,247,0.6), 0 0 60px rgba(236,72,153,0.3)' : '0 0 20px rgba(168,85,247,0.3)',
                }}
              >
                {state.phase === PHASES.PROCESSING ? (
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-7 h-7 text-white">
                    <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm6 10a6 6 0 0 1-12 0H4a8 8 0 0 0 16 0h-2zm-6 8a1 1 0 0 1 1 1v1h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-1a1 1 0 0 1 1-1z" />
                  </svg>
                )}
              </button>
            </div>

            {/* Keyboard shortcuts */}
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}>
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-white/60">
                    <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4z" />
                  </svg>
                  <span className="text-white/60 text-xs font-medium">R to Record</span>
                </div>
              </div>
              {state.phase === PHASES.FEEDBACK && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg" style={{ background: 'rgba(168,85,247,0.2)', border: '1px solid rgba(168,85,247,0.3)' }}>
                  <span className="text-purple-300 text-xs font-bold">N</span>
                  <span className="text-purple-300 text-xs font-medium">Next</span>
                </div>
              )}
            </div>
          </div>

          {/* Bottom action buttons */}
          <div className="flex gap-3 flex-shrink-0">
            {state.phase === PHASES.FEEDBACK ? (
              /* Feedback phase buttons */
              <>
                {score?.strengths?.length > 0 && (
                  <div className="flex-1 px-3 py-2 rounded-xl text-xs text-emerald-400 font-medium" style={{ background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.2)' }}>
                    ✓ {score.strengths[0]}
                  </div>
                )}
                <button
                  onClick={handleNext}
                  className="flex-1 py-3 rounded-xl text-white font-bold text-sm transition-all hover:scale-[1.02] active:scale-100"
                  style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)', boxShadow: '0 4px 20px rgba(168,85,247,0.4)' }}
                >
                  {state.currentIndex >= state.questions.length - 1 ? 'Finish Interview →' : 'Next Question (N) →'}
                </button>
              </>
            ) : (
              /* Recording phase buttons */
              <>
                <button
                  onClick={() => { resetTranscript(); setElapsed(0); if (isListening) stopListening() }}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-white/70 text-sm font-semibold transition-all hover:text-white hover:bg-white/10"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                    <path d="M1 4v6h6M23 20v-6h-6" strokeLinecap="round" /><path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15" strokeLinecap="round" />
                  </svg>
                  Rephrase Answer
                </button>
                <button
                  onClick={canSubmit ? handleSubmitAnswer : undefined}
                  disabled={!canSubmit}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-white text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-100"
                  style={{ background: canSubmit ? 'linear-gradient(135deg, #059669, #10b981)' : 'rgba(255,255,255,0.05)', border: canSubmit ? 'none' : '1px solid rgba(255,255,255,0.1)' }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4">
                    <polyline points="20 6 9 17 4 12" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {isRecording ? 'Stop & Evaluate' : 'Improve My Answer'}
                </button>
                <button
                  onClick={() => setShowExampleAnswer(v => !v)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-white/70 text-sm font-semibold transition-all hover:text-white hover:bg-white/10"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" strokeLinecap="round" /><line x1="12" y1="16" x2="12.01" y2="16" strokeLinecap="round" />
                  </svg>
                  Get Ideal Answer
                </button>
              </>
            )}
          </div>

          {/* Ideal answer hint */}
          {showExampleAnswer && (
            <div className="glass-card-dark rounded-xl p-4 flex-shrink-0">
              <p className="text-purple-300 text-xs font-semibold mb-1">Ideal Answer Hint</p>
              <p className="text-white/70 text-sm leading-relaxed">
                Focus on key concepts relevant to <span className="text-white font-medium">{domain.replace(/_/g, ' ')}</span>.
                Structure your answer clearly: start with a brief definition, provide examples, and explain the practical significance.
                Aim for 90-120 seconds and avoid filler words.
              </p>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN ─ sidebar panels */}
        <div className="w-72 flex-shrink-0 flex flex-col gap-3 overflow-y-auto">

          {/* Smart Tips panel */}
          <div className="glass-card rounded-2xl p-4 flex-shrink-0">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 text-purple-400">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
                <span className="text-white font-bold text-sm">Smart Tips</span>
              </div>
              <button className="text-white/30 hover:text-white/60 transition-colors">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
                </svg>
              </button>
            </div>

            {/* Category dropdown */}
            <button
              onClick={() => setSmartTipsOpen(v => !v)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl mb-2 transition-all hover:bg-white/5"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              <div className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 text-purple-400">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" />
                </svg>
                <span className="text-white text-sm font-medium">{tips.category}</span>
              </div>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`w-4 h-4 text-white/40 transition-transform ${smartTipsOpen ? 'rotate-180' : ''}`}>
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {smartTipsOpen && (
              <div className="space-y-1.5 mb-3">
                {tips.keywords.map((kw, i) => (
                  <div key={i} className="flex items-center gap-2.5 px-3 py-2 rounded-lg" style={{ background: 'rgba(0,0,0,0.2)' }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4 flex-shrink-0" style={{ color: '#4ade80' }}>
                      <circle cx="12" cy="12" r="10" /><polyline points="9 12 11 14 15 10" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="text-white/80 text-sm">{kw}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Example answer button */}
            <button
              onClick={() => setShowExampleAnswer(v => !v)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all hover:opacity-90"
              style={{ background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc' }}
            >
              <div className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <polyline points="20 6 9 17 4 12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Example Answer
              </div>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          {/* Real-Time Feedback panel */}
          <div className="glass-card rounded-2xl p-4 flex-shrink-0">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ background: isRecording ? '#4ade80' : 'rgba(255,255,255,0.3)', boxShadow: isRecording ? '0 0 6px #4ade80' : 'none' }} />
                <span className="text-white font-bold text-sm">Real-Time Feedback</span>
              </div>
              <button className="text-white/30 hover:text-white/60 transition-colors">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                  <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
                </svg>
              </button>
            </div>

            <div className="space-y-1">
              {[
                {
                  label: 'Filler Words',
                  value: fillerCount,
                  valueColor: fillerCount > 5 ? '#f87171' : fillerCount > 2 ? '#fbbf24' : '#4ade80',
                },
                {
                  label: 'Pauses Detected',
                  value: Math.max(0, Math.floor(elapsed / 15) + (fillerCount > 0 ? 1 : 0)),
                  valueColor: '#a5b4fc',
                },
                {
                  label: 'Clarity',
                  value: clarity,
                  valueColor: clarityColor,
                },
              ].map(({ label, value, valueColor }) => (
                <button key={label} className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-all hover:bg-white/5"
                  style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <span className="text-white/70">{label}:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold" style={{ color: valueColor }}>{value}</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5 text-white/30">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Score breakdown when in feedback phase */}
          {state.phase === PHASES.FEEDBACK && score && (
            <div className="glass-card rounded-2xl p-4 flex-shrink-0">
              <p className="text-white font-bold text-sm mb-3">Feedback</p>
              {score.strengths?.length > 0 && (
                <div className="mb-3">
                  <p className="text-emerald-400 text-xs font-semibold mb-1.5">Strengths</p>
                  <div className="space-y-1">
                    {score.strengths.slice(0, 2).map((s, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-white/70">
                        <span className="text-emerald-400 mt-0.5">✓</span>{s}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {score.improvements?.length > 0 && (
                <div>
                  <p className="text-amber-400 text-xs font-semibold mb-1.5">Improve On</p>
                  <div className="space-y-1">
                    {score.improvements.slice(0, 2).map((s, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-white/70">
                        <span className="text-amber-400 mt-0.5">⚠</span>{s}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
