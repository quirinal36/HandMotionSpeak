import { useState, useEffect, useRef } from 'react'

const KSL_LABELS = [
  'ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ',
  'ㅏ','ㅑ','ㅓ','ㅕ','ㅗ','ㅛ','ㅜ','ㅠ','ㅡ','ㅣ',
]

export default function TranslationPanel({ landmarksRef }) {
  const [currentChar, setCurrentChar] = useState('')
  const [confidence, setConfidence] = useState(0)
  const [sentence, setSentence] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const intervalRef = useRef(null)

  useEffect(() => {
    intervalRef.current = setInterval(async () => {
      const lm = landmarksRef.current
      if (!lm || isLoading) return

      setIsLoading(true)
      try {
        const res = await fetch('/api/predict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ landmarks: lm }),
        })
        const data = await res.json()
        if (data.prediction) {
          setCurrentChar(data.prediction)
          setConfidence(data.confidence || 0)
        }
      } catch {
        // silently ignore network errors
      } finally {
        setIsLoading(false)
      }
    }, 500)

    return () => clearInterval(intervalRef.current)
  }, [landmarksRef, isLoading])

  const addToSentence = () => {
    if (currentChar) setSentence(prev => prev + currentChar)
  }

  const addSpace = () => setSentence(prev => prev + ' ')

  const clearSentence = () => setSentence('')

  const copySentence = () => {
    navigator.clipboard.writeText(sentence)
  }

  return (
    <div className="translation-panel">
      <div className="current-prediction">
        <span className="predicted-char">{currentChar || '?'}</span>
        <span className="confidence">
          {confidence > 0 ? `${(confidence * 100).toFixed(1)}%` : '-'}
        </span>
      </div>

      <div className="prediction-actions">
        <button onClick={addToSentence} disabled={!currentChar}>추가</button>
        <button onClick={addSpace}>공백</button>
      </div>

      <div className="sentence-box">
        <p className="sentence-text">{sentence || '인식된 문자가 여기에 표시됩니다'}</p>
        <div className="sentence-actions">
          <button onClick={copySentence} disabled={!sentence}>복사</button>
          <button onClick={clearSentence} disabled={!sentence}>지우기</button>
        </div>
      </div>

      <div className="label-reference">
        <p className="label-title">KSL 지문자 목록</p>
        <div className="label-grid">
          {KSL_LABELS.map(label => (
            <span key={label} className="label-chip">{label}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
