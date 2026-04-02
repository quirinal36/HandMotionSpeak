export default function WebcamView({ videoRef, canvasRef, isReady }) {
  return (
    <div className="webcam-container">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="webcam-video"
      />
      <canvas
        ref={canvasRef}
        width={640}
        height={480}
        className="webcam-canvas"
      />
      <div className={`status-dot ${isReady ? 'ready' : ''}`}>
        {isReady ? '손 추적 활성' : '카메라 로딩중...'}
      </div>
    </div>
  )
}
