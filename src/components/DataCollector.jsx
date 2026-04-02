import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'

const KSL_LABELS = [
  'ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ',
  'ㅏ','ㅑ','ㅓ','ㅕ','ㅗ','ㅛ','ㅜ','ㅠ','ㅡ','ㅣ',
]

export default function DataCollector({ landmarksRef }) {
  const [selectedLabel, setSelectedLabel] = useState('ㄱ')
  const [counts, setCounts] = useState({})
  const [recording, setRecording] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadCounts()
  }, [])

  async function loadCounts() {
    if (!supabase) return
    try {
      const { data } = await supabase
        .from('training_data')
        .select('label')
      if (data) {
        const c = {}
        data.forEach(row => {
          c[row.label] = (c[row.label] || 0) + 1
        })
        setCounts(c)
      }
    } catch {
      // ignore
    }
  }

  async function recordSample() {
    const lm = landmarksRef.current
    if (!lm) {
      setMessage('손이 감지되지 않습니다')
      return
    }

    setRecording(true)
    try {
      const res = await fetch('/api/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ landmarks: lm, label: selectedLabel }),
      })
      const data = await res.json()
      if (data.success) {
        setCounts(prev => ({
          ...prev,
          [selectedLabel]: (prev[selectedLabel] || 0) + 1,
        }))
        setMessage(`"${selectedLabel}" 샘플 저장 완료`)
      } else {
        setMessage(`오류: ${data.error || '저장 실패'}`)
      }
    } catch (err) {
      setMessage(`네트워크 오류: ${err.message}`)
    } finally {
      setRecording(false)
    }
  }

  async function recordBurst() {
    const lm = landmarksRef.current
    if (!lm) {
      setMessage('손이 감지되지 않습니다')
      return
    }

    setRecording(true)
    setMessage('연속 녹화중... (10개)')
    let saved = 0

    for (let i = 0; i < 10; i++) {
      const currentLm = landmarksRef.current
      if (!currentLm) break

      try {
        const res = await fetch('/api/collect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ landmarks: currentLm, label: selectedLabel }),
        })
        const data = await res.json()
        if (data.success) saved++
      } catch {
        break
      }
      await new Promise(r => setTimeout(r, 200))
    }

    setCounts(prev => ({
      ...prev,
      [selectedLabel]: (prev[selectedLabel] || 0) + saved,
    }))
    setMessage(`"${selectedLabel}" ${saved}개 샘플 저장 완료`)
    setRecording(false)
  }

  function exportCSV() {
    if (!supabase) {
      setMessage('Supabase가 설정되지 않았습니다')
      return
    }
    supabase
      .from('training_data')
      .select('*')
      .then(({ data }) => {
        if (!data || data.length === 0) {
          setMessage('내보낼 데이터가 없습니다')
          return
        }
        const header = 'label,' + Array.from({ length: 63 }, (_, i) => `f${i}`).join(',')
        const rows = data.map(row =>
          `${row.label},${row.landmarks.join(',')}`
        )
        const csv = [header, ...rows].join('\n')
        const blob = new Blob([csv], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'ksl_training_data.csv'
        a.click()
        URL.revokeObjectURL(url)
        setMessage(`${data.length}개 샘플 CSV 내보내기 완료`)
      })
  }

  return (
    <div className="data-collector">
      <h3>학습 데이터 수집</h3>

      <div className="label-selector">
        <label>대상 글자:</label>
        <select
          value={selectedLabel}
          onChange={e => setSelectedLabel(e.target.value)}
        >
          {KSL_LABELS.map(l => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
      </div>

      <div className="collector-actions">
        <button onClick={recordSample} disabled={recording}>
          {recording ? '저장중...' : '1개 녹화'}
        </button>
        <button onClick={recordBurst} disabled={recording}>
          연속 10개 녹화
        </button>
        <button onClick={exportCSV}>CSV 내보내기</button>
      </div>

      {message && <p className="collector-message">{message}</p>}

      <div className="counts-grid">
        {KSL_LABELS.map(label => (
          <div
            key={label}
            className={`count-chip ${selectedLabel === label ? 'selected' : ''} ${(counts[label] || 0) >= 50 ? 'sufficient' : ''}`}
            onClick={() => setSelectedLabel(label)}
          >
            <span className="count-label">{label}</span>
            <span className="count-number">{counts[label] || 0}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
