import React, { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import loginPanel from '../assets/login-panel.png'

const PURPLE = '#7c3aed'

function EyeIcon({ open }) {
  return open ? (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  ) : (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    </svg>
  )
}

const FEATURES = [
  {
    icon: (
      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    ),
    text: 'Practice mock interviews with AI chatbots',
  },
  {
    icon: (
      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
      </svg>
    ),
    text: 'Get real-time feedback on your answers',
  },
  {
    icon: (
      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    ),
    text: 'Improve with AI-powered tips & insights',
  },
  {
    icon: (
      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
    text: 'Land your dream job at top companies',
  },
]

const STARS = [
  { top:'5%',  left:'7%',  s:2,   d:'0s',   dur:2.4 },
  { top:'11%', left:'68%', s:3,   d:'0.5s',  dur:3.1 },
  { top:'18%', left:'35%', s:1.5, d:'1.0s',  dur:2.7 },
  { top:'28%', left:'84%', s:2,   d:'1.6s',  dur:3.5 },
  { top:'38%', left:'4%',  s:2.5, d:'0.3s',  dur:2.2 },
  { top:'47%', left:'52%', s:1.5, d:'0.8s',  dur:3.8 },
  { top:'55%', left:'16%', s:2,   d:'1.2s',  dur:2.6 },
  { top:'63%', left:'77%', s:2.5, d:'0.6s',  dur:3.0 },
  { top:'74%', left:'42%', s:1.5, d:'1.9s',  dur:2.9 },
  { top:'83%', left:'89%', s:2,   d:'1.4s',  dur:3.3 },
  { top:'3%',  left:'50%', s:1,   d:'2.1s',  dur:4.0 },
  { top:'22%', left:'20%', s:1.5, d:'0.7s',  dur:2.5 },
  { top:'60%', left:'93%', s:2,   d:'1.8s',  dur:3.6 },
  { top:'90%', left:'30%', s:1.5, d:'0.9s',  dur:2.8 },
  { top:'44%', left:'62%', s:1,   d:'2.4s',  dur:3.2 },
]

export default function Login() {
  const { currentUser, signInWithGoogle, signInWithEmail, signUpWithEmail } = useAuth()

  const [mode, setMode]                 = useState('signin')
  const [email, setEmail]               = useState('')
  const [name, setName]                 = useState('')
  const [password, setPassword]         = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [error, setError]               = useState(null)

  if (currentUser) return <Navigate to="/" replace />

  async function handleEmailAuth(e) {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password)
      } else {
        await signUpWithEmail(email, password, name.trim() || email.split('@')[0])
      }
    } catch (err) {
      const status = err.response?.status
      const detail = err.response?.data?.detail
      if (status === 400 && detail?.includes('already registered')) setError('An account with this email already exists.')
      else if (status === 401) setError('Invalid email or password.')
      else if (detail) setError(detail)
      else setError('Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleGoogle() {
    setError(null)
    setIsGoogleLoading(true)
    try { await signInWithGoogle() }
    catch { setError('Google sign in failed. Please try again.') }
    finally { setIsGoogleLoading(false) }
  }

  const inputStyle = {
    borderColor: '#e5e0f8',
    background: '#faf8ff',
  }

  return (
    <>
      <style>{`
        @keyframes twinkle {
          0%, 100% { opacity: 0.15; transform: scale(0.7); }
          50%       { opacity: 1;    transform: scale(1.3); }
        }
        @keyframes orb-pulse {
          0%, 100% { transform: scale(1);    opacity: 0.7; }
          50%       { transform: scale(1.08); opacity: 1;   }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(18px); }
          to   { opacity: 1; transform: translateY(0);    }
        }
        @keyframes avatar-glow {
          0%, 100% { box-shadow: 0 0 10px rgba(167,139,250,0.3), 0 0 0 1px rgba(255,255,255,0.18); }
          50%       { box-shadow: 0 0 22px rgba(167,139,250,0.65), 0 0 0 1px rgba(255,255,255,0.3); }
        }
        .star        { position:absolute; border-radius:50%; background:white; animation:twinkle ease-in-out infinite; }
        .orb-pulse   { animation: orb-pulse 4s ease-in-out infinite; }
        .feat-card   { animation: slide-up 0.45s ease both; }
        .feat-card:nth-child(1) { animation-delay:0.05s; }
        .feat-card:nth-child(2) { animation-delay:0.12s; }
        .feat-card:nth-child(3) { animation-delay:0.19s; }
        .feat-card:nth-child(4) { animation-delay:0.26s; }
        .feat-card:hover { background: rgba(255,255,255,0.12) !important; transform: translateX(3px); transition: all 0.2s; }
        .avatar-card { animation: avatar-glow 3s ease-in-out infinite; border-radius:14px; overflow:hidden; }
        .avatar-card:nth-child(2) { animation-delay:1s; }
        .avatar-card:nth-child(3) { animation-delay:2s; }
        .sign-btn:hover { opacity:0.9; transform:translateY(-1px); box-shadow:0 6px 20px rgba(124,58,237,0.4); transition:all 0.2s; }
        .google-btn:hover { background:#f9f7ff !important; border-color:#c4b5fd !important; transition:all 0.2s; }
      `}</style>

      {/* Page background */}
      <div
        className="min-h-screen flex items-center justify-center p-4"
        style={{ background: 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 35%, #c7d2fe 65%, #e0e7ff 100%)' }}
      >
        <div
          className="w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden flex"
          style={{ minHeight: '640px', boxShadow: '0 25px 60px rgba(109,40,217,0.25)' }}
        >

          {/* ══════════════════ LEFT PANEL ══════════════════ */}
          <div className="w-full md:w-[48%] flex flex-col px-10 py-8 bg-white">

            {/* Brand */}
            <div className="flex items-center gap-2.5 mb-7">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <span className="text-base font-bold" style={{ color: PURPLE }}>PrepNova</span>
            </div>

            {/* Heading */}
            <h1 className="text-3xl font-bold text-gray-900 mb-1.5">
              {mode === 'signin' ? 'Welcome Back!' : 'Create Account'}
            </h1>
            <p className="text-sm text-gray-400 mb-7">
              {mode === 'signin'
                ? 'Sign in to access your dashboard and continue your interview prep.'
                : 'Sign up and start practicing with AI-powered mock interviews.'}
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
                {error}
              </div>
            )}

            <form onSubmit={handleEmailAuth} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Full Name</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </span>
                    <input type="text" required={mode === 'signup'} placeholder="Your full name"
                      value={name} onChange={(e) => setName(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border-2 rounded-xl text-sm outline-none transition-all"
                      style={inputStyle}
                      onFocus={(e) => { e.target.style.borderColor = PURPLE; e.target.style.background = '#fff'; }}
                      onBlur={(e)  => { e.target.style.borderColor = '#e5e0f8'; e.target.style.background = '#faf8ff'; }}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Email</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </span>
                  <input type="email" required placeholder="you@email.com"
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border-2 rounded-xl text-sm outline-none transition-all"
                    style={inputStyle}
                    onFocus={(e) => { e.target.style.borderColor = PURPLE; e.target.style.background = '#fff'; }}
                    onBlur={(e)  => { e.target.style.borderColor = '#e5e0f8'; e.target.style.background = '#faf8ff'; }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Password</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </span>
                  <input type={showPassword ? 'text' : 'password'} required placeholder="••••••••"
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-3 border-2 rounded-xl text-sm outline-none transition-all"
                    style={inputStyle}
                    onFocus={(e) => { e.target.style.borderColor = PURPLE; e.target.style.background = '#fff'; }}
                    onBlur={(e)  => { e.target.style.borderColor = '#e5e0f8'; e.target.style.background = '#faf8ff'; }}
                  />
                  <button type="button" onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-violet-600 transition-colors">
                    <EyeIcon open={showPassword} />
                  </button>
                </div>
                {mode === 'signin' && (
                  <div className="text-right mt-1.5">
                    <span className="text-xs font-semibold cursor-pointer hover:underline" style={{ color: PURPLE }}>
                      Forgot Password?
                    </span>
                  </div>
                )}
              </div>

              <button type="submit" disabled={isSubmitting}
                className="sign-btn w-full py-3 rounded-xl text-white text-sm font-bold tracking-wide disabled:opacity-60 focus:outline-none"
                style={{ background: 'linear-gradient(90deg, #7c3aed 0%, #5b21b6 100%)' }}>
                {isSubmitting
                  ? (mode === 'signin' ? 'Signing in…' : 'Creating account…')
                  : (mode === 'signin' ? 'Sign In' : 'Sign Up')}
              </button>
            </form>

            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-gray-100" />
              <span className="text-xs text-gray-400 font-medium">OR</span>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            <button onClick={handleGoogle} disabled={isGoogleLoading}
              className="google-btn w-full flex items-center justify-center gap-3 py-3 border-2 rounded-xl text-sm font-medium text-gray-700 focus:outline-none disabled:opacity-60"
              style={{ borderColor: '#e5e0f8', background: '#faf8ff' }}>
              {isGoogleLoading
                ? <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                : <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
              }
              Continue with Google
            </button>

            <p className="text-center text-sm text-gray-400 mt-5">
              {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
              <button onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null) }}
                className="font-bold" style={{ color: PURPLE }}>
                {mode === 'signin' ? 'Sign Up' : 'Sign In'}
              </button>
            </p>
          </div>

          {/* ══════════════════ RIGHT PANEL ══════════════════ */}
          <div
            className="hidden md:flex md:w-[52%] flex-col p-8 relative overflow-hidden"
            style={{
              background: `
                radial-gradient(ellipse at 85% 10%, rgba(216,180,254,0.35) 0%, transparent 45%),
                radial-gradient(ellipse at 15% 85%, rgba(139,92,246,0.3)  0%, transparent 50%),
                radial-gradient(ellipse at 60% 50%, rgba(109,40,217,0.2)  0%, transparent 60%),
                linear-gradient(160deg, #0f0630 0%, #1a0850 20%, #2e1080 50%, #5b21b6 85%, #7c3aed 100%)
              `,
            }}
          >
            {/* Stars */}
            {STARS.map((s, i) => (
              <div key={i} className="star" style={{
                top: s.top, left: s.left,
                width: s.s, height: s.s,
                animationDuration: `${s.dur}s`,
                animationDelay: s.d,
              }} />
            ))}

            {/* Large glowing planet top-right */}
            <div className="orb-pulse" style={{
              position: 'absolute', top: '-80px', right: '-80px',
              width: '260px', height: '260px', borderRadius: '50%',
              background: 'radial-gradient(circle at 40% 40%, rgba(192,132,252,0.55) 0%, rgba(124,58,237,0.35) 40%, transparent 70%)',
              pointerEvents: 'none',
            }} />

            {/* Secondary ambient orb bottom-left */}
            <div style={{
              position: 'absolute', bottom: '-40px', left: '-40px',
              width: '180px', height: '180px', borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(109,40,217,0.3) 0%, transparent 70%)',
              pointerEvents: 'none',
            }} />

            {/* ── Title ── */}
            <div className="relative z-10 mb-4">
              <h2 className="text-4xl font-extrabold leading-tight tracking-tight"
                style={{ color: '#fff', textShadow: '0 0 30px rgba(192,132,252,0.6)' }}>
                PrepNova
              </h2>
              <p className="text-white/50 text-xs mt-1 font-medium tracking-widest uppercase">
                AI-Powered Interview Training
              </p>
            </div>

            {/* ── Feature list ── */}
            <div className="relative z-10 space-y-2.5 mb-5">
              {FEATURES.map((f, i) => (
                <div key={i} className="feat-card flex items-center gap-3 rounded-2xl px-4 py-3 cursor-default"
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.11)',
                    backdropFilter: 'blur(12px)',
                  }}>
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{
                      background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                      boxShadow: '0 4px 14px rgba(124,58,237,0.45)',
                    }}>
                    {f.icon}
                  </div>
                  <span className="text-white text-sm font-medium">{f.text}</span>
                </div>
              ))}
            </div>

            {/* ── How It Works ── */}
            <div className="relative z-10">
              <h3 className="text-white font-bold text-sm uppercase tracking-widest mb-3 opacity-90">
                How It Works
              </h3>

              {/* Avatar cards */}
              {/* Image 1536×1024, rendered at 850px (scale=0.553).
                  Left panel ends at x≈740 → rendered x≈409.
                  Avatar centres (original): GP≈873, SF≈1139, HR≈1404
                  Rendered centres: GP≈483, SF≈630, HR≈776. Half-card≈70px. */}
              <div className="flex gap-2.5 mb-4">
                {[
                  { label: 'Google Pro',      offsetX: -413 },
                  { label: 'Startup Founder', offsetX: -560 },
                  { label: 'HR Expert',       offsetX: -706 },
                ].map(({ label, offsetX }, idx) => (
                  <div key={label} className="flex-1 flex flex-col items-center gap-1.5">
                    <div className="avatar-card w-full" style={{
                      height: '142px',
                      animationDelay: `${idx}s`,
                    }}>
                      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                        <img src={loginPanel} alt={label}
                          style={{
                            position: 'absolute',
                            width: '850px', height: 'auto',
                            top: '-354px', left: `${offsetX}px`,
                            maxWidth: 'none',
                            userSelect: 'none', pointerEvents: 'none',
                          }}
                        />
                        {/* Bottom fade to hide any label bleed */}
                        <div style={{
                          position: 'absolute', bottom: 0, left: 0, right: 0, height: '32px',
                          background: 'linear-gradient(transparent, rgba(14,6,48,0.92))',
                        }} />
                      </div>
                    </div>
                    <span className="text-xs font-bold text-white/85 text-center tracking-wide">{label}</span>
                  </div>
                ))}
              </div>

              {/* Step bar */}
              <div className="flex items-center justify-between rounded-2xl px-4 py-2.5"
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  backdropFilter: 'blur(8px)',
                }}>
                {[
                  { num: '1', label: 'Choose Role' },
                  { num: '2', label: 'Speak Your Answer' },
                  { num: '3', label: 'Get AI Feedback' },
                ].map((step, i, arr) => (
                  <React.Fragment key={i}>
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                        style={{
                          background: 'linear-gradient(135deg, #a78bfa, #7c3aed)',
                          boxShadow: '0 0 8px rgba(167,139,250,0.6)',
                        }}>
                        {step.num}
                      </div>
                      <span className="text-white/80 text-xs font-medium whitespace-nowrap">{step.label}</span>
                    </div>
                    {i < arr.length - 1 && (
                      <span className="text-white/30 text-xs font-light">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  )
}
