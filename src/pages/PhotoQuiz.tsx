import { useEffect, useRef, useState } from 'react'
import { PhotoCamera } from './PhotoCamera'
import { photoQuestions } from './photoQuestions'
import s from './PhotoQuiz.module.css'

export default function PhotoQuiz() {
  const [url, setUrl] = useState('')
  const [error, setError] = useState(false)
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  function choose(file?: Blob) {
    if (!file) return
    setError(false)
    setUrl(URL.createObjectURL(file))
  }
  return (
    <section className={s.quiz}>
      {url && <h1 className="page-title">しゃしんクイズ</h1>}
      {url ? (
        <Session
          key={url}
          url={url}
          reset={() => setUrl('')}
          invalid={() => {
            setError(true)
            setUrl('')
          }}
        />
      ) : (
        <PhotoCamera onPhoto={choose} invalid={error} />
      )}
    </section>
  )
}

type Props = { url: string; reset: () => void; invalid: () => void }
function Session({ url, reset, invalid }: Props) {
  const image = useRef<HTMLImageElement>(null)
  const [ready, setReady] = useState(false)
  const [step, setStep] = useState<
    'preview' | 'busy' | 'confirm' | 'manual' | 'play' | 'done'
  >('preview')
  const [choices, setChoices] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [name, setName] = useState('')
  const [index, setIndex] = useState(0)
  const current = photoQuestions(name)[index]
  const playing = step === 'play'
  async function analyze() {
    const photo = image.current
    if (!photo) return
    setStep('busy')
    try {
      const { detectPhoto } = await import('./detectPhoto')
      const names = await detectPhoto(photo)
      setChoices(names)
      setName(names[0] ?? '')
      if (names.length) {
        setStep('confirm')
        return
      }
      setMessage('候補が見つかりませんでした。')
    } catch {
      setMessage('画像認識を利用できませんでした。')
    }
    setStep('manual')
  }
  function start() {
    setName(name.trim())
    setIndex(0)
    setStep('play')
  }
  return (
    <>
      <img
        ref={image}
        className={playing || step === 'done' ? s.small : s.photo}
        src={url}
        alt="選んだ写真"
        onLoad={() => setReady(true)}
        onError={invalid}
      />
      <div aria-live="polite" className={s.card} key={step + index}>
        {step === 'preview' && (
          <button className={s.primary} disabled={!ready} onClick={analyze}>
            この写真であそぶ
          </button>
        )}
        {step === 'busy' && (
          <>
            <p role="status">
              認識モデルを読み込み、写真を調べています。初回は少し時間がかかります。
            </p>
            <progress />
            <button className={s.secondary} onClick={reset}>
              写真選びに戻る
            </button>
          </>
        )}
        {step === 'confirm' && (
          <>
            <h2>どれをクイズにしますか？</h2>
            <p>AIの候補です。実物と合っているか確認してください。</p>
            <div className={s.options}>
              {choices.map((choice) => (
                <button
                  key={choice}
                  aria-pressed={name === choice}
                  onClick={() => setName(choice)}
                >
                  {choice}
                </button>
              ))}
            </div>
            <button className={s.primary} onClick={start}>
              これで合っている
            </button>
            <button
              className={s.secondary}
              onClick={() => {
                setStep('manual')
                setName('')
              }}
            >
              違うものを入力する
            </button>
          </>
        )}
        {step === 'manual' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim()) start()
            }}
          >
            <p>{message}</p>
            <label>
              クイズにするものの名前
              <input
                type="text"
                placeholder="例　すいとう"
                maxLength={30}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <button className={s.primary} disabled={!name.trim()}>
              クイズをはじめる
            </button>
            {choices.length > 0 && (
              <button
                type="button"
                className={s.secondary}
                onClick={() => {
                  setName(choices[0])
                  setStep('confirm')
                }}
              >
                候補に戻る
              </button>
            )}
          </form>
        )}
        {playing && (
          <>
            <strong className="accent">
              第{index + 1}問（{index + 1}/3）
            </strong>
            {index === 0 && <p>「{name}」を指さして聞きましょう。</p>}
            <div className={s.prompt}>
              こう声をかけよう<h2>{current.question}</h2>
            </div>
            {current.hint && (
              <details>
                <summary>ヒント</summary>
                {current.hint}
              </details>
            )}
            {index === 2 && (
              <p>どんな答えも大切に。大人の答えも話してみましょう。</p>
            )}
            <p>{current.label}</p>
            <strong>{current.note}</strong>
            <button
              className={s.primary}
              onClick={() =>
                index === 2 ? setStep('done') : setIndex(index + 1)
              }
            >
              {index === 2 ? 'おしまい' : '次のクイズへ'}
            </button>
          </>
        )}
        {step === 'done' && (
          <>
            <h2>3問、おつかれさま！</h2>
            <p>「{name}」のお話、どんな答えが返ってきましたか？</p>
            <button className={s.primary} onClick={start}>
              もう一度遊ぶ
            </button>
          </>
        )}
        {!playing && step !== 'busy' && (
          <button className={s.secondary} onClick={reset}>
            別の写真を撮る
          </button>
        )}
      </div>
    </>
  )
}
