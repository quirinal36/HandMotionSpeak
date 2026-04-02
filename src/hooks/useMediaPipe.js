import { useEffect, useRef, useState, useCallback } from 'react'
import { Hands } from '@mediapipe/hands'
import { Camera } from '@mediapipe/camera_utils'

const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [0,9],[9,10],[10,11],[11,12],
  [0,13],[13,14],[14,15],[15,16],
  [0,17],[17,18],[18,19],[19,20],
  [5,9],[9,13],[13,17],
]

function drawHand(ctx, landmarks, width, height) {
  ctx.clearRect(0, 0, width, height)

  // Draw connections
  ctx.strokeStyle = '#00FF88'
  ctx.lineWidth = 2
  for (const [i, j] of HAND_CONNECTIONS) {
    const a = landmarks[i]
    const b = landmarks[j]
    ctx.beginPath()
    ctx.moveTo(a.x * width, a.y * height)
    ctx.lineTo(b.x * width, b.y * height)
    ctx.stroke()
  }

  // Draw landmarks
  for (const point of landmarks) {
    ctx.fillStyle = '#FF4444'
    ctx.beginPath()
    ctx.arc(point.x * width, point.y * height, 4, 0, 2 * Math.PI)
    ctx.fill()
  }
}

export default function useMediaPipe() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const cameraRef = useRef(null)
  const [landmarks, setLandmarks] = useState(null)
  const [isReady, setIsReady] = useState(false)
  const landmarksRef = useRef(null)

  const onResults = useCallback((results) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const { width, height } = canvas

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const hand = results.multiHandLandmarks[0]
      drawHand(ctx, hand, width, height)

      const flat = hand.flatMap(p => [p.x, p.y, p.z])
      landmarksRef.current = flat
      setLandmarks(flat)
    } else {
      ctx.clearRect(0, 0, width, height)
      landmarksRef.current = null
      setLandmarks(null)
    }
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const hands = new Hands({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    })

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.5,
    })

    hands.onResults(onResults)

    const camera = new Camera(video, {
      onFrame: async () => {
        await hands.send({ image: video })
      },
      width: 640,
      height: 480,
    })

    cameraRef.current = camera
    camera.start().then(() => setIsReady(true))

    return () => {
      camera.stop()
      hands.close()
    }
  }, [onResults])

  return { videoRef, canvasRef, landmarks, isReady, landmarksRef }
}
