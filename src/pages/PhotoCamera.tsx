import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import s from './PhotoCamera.module.css'

type Props = { onPhoto: (blob: Blob) => void; invalid: boolean }
export function PhotoCamera(props: Props) {
  const [front, setFront] = useState(false)
  return (
    <Viewfinder
      key={String(front)}
      {...props}
      front={front}
      flip={() => setFront(!front)}
    />
  )
}

function Viewfinder({
  onPhoto,
  invalid,
  front,
  flip,
}: Props & { front: boolean; flip: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const album = useRef<HTMLInputElement>(null)
  const nativeCamera = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<'waiting' | 'ready' | 'fallback'>(
    'waiting',
  )
  const [multiple, setMultiple] = useState(false)

  useEffect(() => {
    const player = video.current!
    let active = true
    let stream: MediaStream | undefined
    function stop() {
      stream?.getTracks().forEach((track) => track.stop())
      player.srcObject = null
    }
    async function open() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: front ? 'user' : 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        })
        if (!active) {
          stop()
          return
        }
        stream.getVideoTracks()[0].onended = () => {
          if (active) setStatus('fallback')
        }
        player.srcObject = stream
        await player.play()
        if (!active) return
        setStatus('ready')
        navigator.mediaDevices
          .enumerateDevices?.()
          .then((devices) => {
            if (active)
              setMultiple(
                devices.filter((d) => d.kind === 'videoinput').length > 1,
              )
          })
          .catch(() => {})
      } catch {
        stop()
        if (active) setStatus('fallback')
      }
    }
    void open()
    return () => {
      active = false
      stop()
    }
  }, [front])

  function shoot() {
    const player = video.current!
    if (status !== 'ready' || !player.videoWidth) {
      nativeCamera.current?.click()
      return
    }
    // Match the centered crop shown by object-fit: cover.
    const ratio = player.clientWidth / player.clientHeight
    const width = Math.min(player.videoWidth, player.videoHeight * ratio)
    const height = width / ratio
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width)
    canvas.height = Math.round(height)
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      nativeCamera.current?.click()
      return
    }
    if (front) {
      ctx.translate(canvas.width, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(
      player,
      (player.videoWidth - width) / 2,
      (player.videoHeight - height) / 2,
      width,
      height,
      0,
      0,
      canvas.width,
      canvas.height,
    )
    canvas.toBlob(
      (blob) => {
        if (!video.current) return
        if (blob) onPhoto(blob)
        else setStatus('fallback')
      },
      'image/jpeg',
      0.93,
    )
  }

  return (
    <div className={s.camera}>
      <header>
        <Link to="/" aria-label="ホームにもどる">
          <svg viewBox="0 0 24 24">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
        <span
          className={s.steps}
          role="img"
          aria-label="撮影・確認・クイズの1段階目"
        >
          <i />
          <i />
          <i />
        </span>
        <h1>しゃしんクイズ</h1>
      </header>
      <div className={s.frame}>
        <video
          ref={video}
          playsInline
          muted
          autoPlay
          className={front ? s.mirror : undefined}
          aria-label="カメラプレビュー"
        />
        <div className={s.guides} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        {status !== 'ready' && (
          <div className={s.notice} role="status">
            <svg viewBox="0 0 32 32">
              <path d="M5 9h5l3-4h6l3 4h5q3 0 3 3v13q0 3-3 3H5q-3 0-3-3V12q0-3 3-3Z" />
              <circle cx="16" cy="18" r="6" />
            </svg>
            {status === 'waiting' ? (
              'カメラを準備中…'
            ) : (
              <>
                プレビューを利用できません
                <br />
                シャッターかアルバムを使ってね
              </>
            )}
          </div>
        )}
      </div>
      <div className={s.caption} role="status">
        {invalid
          ? '写真を開けません。別の写真を選んでね'
          : '身近なものを1つ、大きくうつそう'}
      </div>
      <div className={s.controls}>
        <input
          ref={album}
          hidden
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onPhoto(file)
          }}
        />
        <input
          ref={nativeCamera}
          hidden
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onPhoto(file)
          }}
        />
        <button
          onClick={() => album.current?.click()}
          aria-label="アルバムから選ぶ"
        >
          <svg viewBox="0 0 28 28">
            <rect x="3" y="4" width="22" height="20" rx="4" />
            <circle cx="10" cy="11" r="2" />
            <path d="m4 21 6-5 4 3 6-7 5 6" />
          </svg>
          アルバム
        </button>
        <button className={s.shutter} onClick={shoot} aria-label="写真を撮る" />
        {(multiple || front) && (
          <button onClick={flip}>
            <svg viewBox="0 0 28 28">
              <path d="M4 12a10 10 0 0 1 18-4l2 3m0-7v7h-7M24 16a10 10 0 0 1-18 4l-2-3m0 7v-7h7" />
            </svg>
            切り替え
          </button>
        )}
      </div>
    </div>
  )
}
