import { useState } from 'react'
import useMediaPipe from './hooks/useMediaPipe'
import WebcamView from './components/WebcamView'
import TranslationPanel from './components/TranslationPanel'
import DataCollector from './components/DataCollector'

export default function App() {
  const [tab, setTab] = useState('translate')
  const { videoRef, canvasRef, landmarks, isReady, landmarksRef } = useMediaPipe()

  return (
    <div className="app">
      <header className="app-header">
        <h1>🤟 HandMotionSpeak</h1>
        <p>한국 수어(KSL) 지문자 인식기</p>
      </header>

      <nav className="tab-nav">
        <button
          className={tab === 'translate' ? 'active' : ''}
          onClick={() => setTab('translate')}
        >
          번역
        </button>
        <button
          className={tab === 'collect' ? 'active' : ''}
          onClick={() => setTab('collect')}
        >
          데이터 수집
        </button>
      </nav>

      <main className="app-main">
        <div className="camera-section">
          <WebcamView
            videoRef={videoRef}
            canvasRef={canvasRef}
            isReady={isReady}
          />
        </div>

        <div className="panel-section">
          {tab === 'translate' ? (
            <TranslationPanel landmarksRef={landmarksRef} />
          ) : (
            <DataCollector landmarksRef={landmarksRef} />
          )}
        </div>
      </main>
    </div>
  )
}
