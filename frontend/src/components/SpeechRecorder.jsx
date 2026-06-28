import React from 'react'
import PropTypes from 'prop-types'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'

function SpeechRecorder({ onTranscriptReady, disabled }) {
  const { transcript, isListening, error, startListening, stopListening, resetTranscript } = useSpeechRecognition()

  function handleToggle() {
    if (isListening) {
      stopListening()
    } else {
      startListening()
    }
  }

  function handleSubmit() {
    if (transcript.trim()) {
      onTranscriptReady(transcript)
    }
  }

  function handleReRecord() {
    resetTranscript()
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col items-center gap-4">
      {/* Mic button */}
      <button
        onClick={handleToggle}
        disabled={disabled || !!error}
        className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
          isListening
            ? 'bg-red-500 text-white shadow-lg'
            : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        aria-label={isListening ? 'Stop recording' : 'Start recording'}
      >
        {/* Pulse ring when listening */}
        {isListening && (
          <span className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-60" />
        )}
        <svg className="w-8 h-8 relative z-10" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm6 10a6 6 0 0 1-12 0H4a8 8 0 0 0 16 0h-2zm-6 8a1 1 0 0 1 1 1v1h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-1a1 1 0 0 1 1-1z"/>
        </svg>
      </button>

      <p className="text-sm font-medium text-gray-600">
        {isListening ? 'Listening… click to stop' : 'Click mic to start recording'}
      </p>

      {/* Transcript preview */}
      {transcript && (
        <div className="w-full bg-gray-50 rounded-xl p-4 text-sm text-gray-700 border border-gray-200">
          <p className="font-medium text-gray-500 mb-1 text-xs uppercase tracking-wide">Your answer</p>
          <p>{transcript}</p>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="w-full bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
          {error}
          {error === 'Speech recognition not supported' && (
            <p className="mt-1 text-xs text-red-500">
              Try Chrome or Edge browser for speech recognition support.
            </p>
          )}
        </div>
      )}

      {/* Action buttons */}
      {transcript && !isListening && (
        <div className="flex gap-3 w-full">
          <button
            onClick={handleReRecord}
            className="flex-1 py-2 px-4 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
          >
            Re-record
          </button>
          <button
            onClick={handleSubmit}
            disabled={disabled}
            className="flex-1 py-2 px-4 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Submit Answer
          </button>
        </div>
      )}
    </div>
  )
}

SpeechRecorder.propTypes = {
  onTranscriptReady: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
}

SpeechRecorder.defaultProps = {
  disabled: false,
}

export default SpeechRecorder
