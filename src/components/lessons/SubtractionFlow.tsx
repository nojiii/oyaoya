import {
  useCallback,
  useEffect,
  useReducer,
  useId,
  type ReactNode,
} from 'react'
import { useLocation } from 'react-router'
import { TeachingPoints } from '../script/TeachingPoints'
import { LessonSlides, type LessonSlide } from '../script/LessonSlides'
import { VisualPlayground } from '../counters/VisualPlayground'
import { useScriptControls } from '../script/scriptControls'
import { SubtractionTake } from './SubtractionTake'
import { Oyajii } from '../Oyajii'
import { SpeakingIcon } from '../script/SpeakingIcon'
import {
  subtractionPages,
  advanceSubtraction,
  restoreSubtractionProgress,
  canAdvanceSubtraction,
  checkOnlySubtractionProgress,
} from './subtractionFlowState'
import shared from '../script/flow.module.css'
import styles from './SubtractionLesson.module.css'

export function subtractionStorageKey(path: string, a: number, b: number) {
  return `subtraction-flow:v2:${path}:${a}-${b}`
}
export function subtractionCheck(a: number, b: number): [number, number] {
  return a === 0 ? [1, 0] : [a, b < a ? b + 1 : b - 1]
}
function Equation({
  a,
  b,
  answer = false,
}: {
  a: number
  b: number
  answer?: boolean
}) {
  return (
    <p className={shared.equation}>
      {a} − {b} ＝ <em>{answer ? a - b : '？'}</em>
    </p>
  )
}
function ParentGuide({ note }: { note: string }) {
  return (
    <div className={styles.parent}>
      <TeachingPoints note={note} collapsible />
    </div>
  )
}
function Speech({ children }: { children: ReactNode }) {
  const heading = useId()
  return (
    <section className={styles.speech} aria-labelledby={heading}>
      <h3 id={heading}>
        <SpeakingIcon />
        こう声をかけよう
      </h3>
      <div className={styles.speechRow}>
        <Oyajii className={styles.face} />
        <p className={styles.bubble}>{children}</p>
      </div>
    </section>
  )
}
function WaitNotice() {
  return (
    <aside className={styles.wait}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6v6l4 2" />
      </svg>
      お子さんの答えを待ちましょう
    </aside>
  )
}

export function SubtractionFlow({ a, b }: { a: number; b: number }) {
  const { finish, startFrom } = useScriptControls()
  const location = useLocation()
  const storageKey = subtractionStorageKey(location.pathname, a, b)
  const [progress, dispatch] = useReducer(
    advanceSubtraction,
    storageKey,
    (key) => {
      if (startFrom === 'check') return { ...checkOnlySubtractionProgress }
      try {
        return restoreSubtractionProgress(
          startFrom === 'saved' ? sessionStorage.getItem(key) : null,
        )
      } catch {
        return restoreSubtractionProgress(null)
      }
    },
  )
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(progress))
    } catch {
      /* 保存できなくても学習は続けられる。 */
    }
  }, [storageKey, progress])
  const complete = useCallback(
    (value: boolean) => dispatch({ type: 'app-status', complete: value }),
    [],
  )
  const [c, d] = subtractionCheck(a, b)
  const [x, y] = progress.checkOnly ? [c, d] : [a, b]
  const end = () =>
    finish({
      reset: () => {
        try {
          sessionStorage.removeItem(storageKey)
        } catch {
          /* 次回は保存状態から再開できる。 */
        }
      },
    })
  const counters = (first: number, take: number, main = false) => (
    <VisualPlayground
      problem={{ mode: 'sub', a: first, b: take }}
      step={1}
      showOpenHint={false}
      onCompleteChange={main ? complete : undefined}
      onReviewAnswer={main ? () => dispatch({ type: 'next' }) : undefined}
    >
      <span className={shared.openCounters}>
        <span className={shared.openCountersText}>
          <strong>おはじき画面を開く</strong>
          <small>
            {first}個から{take}個を取ります
          </small>
        </span>
      </span>
    </VisualPlayground>
  )
  const confirmation = (first: number, take: number, immediate = false) => (
    <>
      <WaitNotice />
      {immediate || progress.answerShown ? (
        <div className={styles.confirmation} aria-live="polite">
          <Speech>
            {first - take}個残ったね！ だから{first}−{take}＝{first - take}
            になるんだね！
          </Speech>
        </div>
      ) : (
        <button
          className={styles.reveal}
          type="button"
          onClick={() => dispatch({ type: 'reveal' })}
        >
          答えを確認する
        </button>
      )}
    </>
  )
  const slides: LessonSlide[] = [
    {
      id: 'choose',
      title: 'どちらの方法で教えますか？',
      stageFullscreen: false,
      stage: <Oyajii className={styles.mascot} />,
      content: (
        <>
          <div className={shared.choices}>
            {(['physical', 'app'] as const).map((route) => (
              <button
                key={route}
                type="button"
                aria-pressed={progress.route === route}
                onClick={() => dispatch({ type: 'choose', route })}
              >
                <span>
                  <strong>
                    {route === 'physical'
                      ? '実物のおはじきを使う'
                      : 'アプリのおはじきを使う'}
                  </strong>
                </span>
                <span className={shared.check} aria-hidden="true">
                  ✓
                </span>
              </button>
            ))}
          </div>
          <p className={styles.note}>
            実物がなくても、アプリのおはじきで教えられます。
          </p>
        </>
      ),
    },
    {
      id: 'read',
      title: 'まずは問題を出しましょう',
      stage: <Equation a={a} b={b} />,
      content: (
        <>
          <Speech>
            今日は引き算を勉強するよ！{a}から{b}を引くと、いくつかな？
          </Speech>
          <WaitNotice />
        </>
      ),
    },
    {
      id: 'prepare',
      title: 'おはじきを準備しましょう',
      stage: <SubtractionTake a={a} b={0} compact />,
      content: (
        <>
          <Speech>
            {progress.route === 'app'
              ? `おはじきが${a}個あるね。一緒に数えてみよう！`
              : `おはじきを${a}個並べてみよう！`}
          </Speech>
        </>
      ),
    },
    {
      id: 'combine',
      title: `${b}個取ってみましょう`,
      stage: (
        <SubtractionTake
          a={a}
          b={b}
          compact
          animate={progress.page === 'combine'}
        />
      ),
      content: (
        <>
          {b > 0 && (
            <ParentGuide note="取ったおはじきは、残りと少し離して置きます。" />
          )}
          <Speech>
            {b === 0
              ? `${a}個あるね。0個取るから、何も取らずにそのままにしておこう。`
              : `${a}個あるね。ここから${b}個取ってみようか！`}
          </Speech>
        </>
      ),
    },
    {
      id: 'app',
      title: `${b}個動かしてみましょう`,
      stageFullscreen: false,
      stage: counters(a, b, true),
      content: (
        <>
          <Speech>
            {b === 0
              ? '0個取るから、何も取らずにそのままにしておこう。'
              : `${a}個あるね。ここから${b}個を右へ動かしてみよう！`}
          </Speech>
        </>
      ),
    },
    {
      id: 'count',
      title: '残りを数えて、答えを確かめましょう',
      stage: <SubtractionTake a={a} b={b} removed compact />,
      content: (
        <>
          <Speech>残っているおはじきは何個かな？ 一緒に数えてみよう！</Speech>
          {confirmation(a, b, true)}
        </>
      ),
    },
    {
      id: 'check',
      title: 'ひとりで解いてみましょう',
      stage: <Equation a={c} b={d} />,
      content: (
        <>
          <ParentGuide note="親は手を出さずに見守りましょう。" />
          <Speech>
            こんどは、{c}から{d}
            を引くよ。ひとりで考えてみよう。いくつになるかな？
          </Speech>
          {confirmation(c, d)}
          {!progress.answerShown && (
            <div className={styles.checkCounters}>{counters(c, d)}</div>
          )}
        </>
      ),
    },
    {
      id: 'explain',
      title: '考え方を聞いてみましょう',
      stage: <Equation a={x} b={y} />,
      content: (
        <>
          <ParentGuide note="言葉にできなくても、おはじきを動かして示せれば理解の手がかりになります。" />
          <Speech>
            {progress.page === 'explain'
              ? `どうして${x - y}個になったのか、教えてくれる？`
              : 'どうやって考えたか、教えてくれる？'}
          </Speech>
          <WaitNotice />
          <details className={styles.hints}>
            <summary>説明が難しいときの声かけ</summary>
            <ul>
              <li>「最初は何個あった？」</li>
              <li>「何個取った？」</li>
              <li>「最後は何個残った？」</li>
            </ul>
          </details>
          <div className={styles.endActions}>
            <button className={styles.reveal} type="button" onClick={end}>
              理解できた・学習を終える
            </button>
            <button
              className={styles.secondary}
              type="button"
              onClick={() => dispatch({ type: 'review' })}
            >
              もう一度おはじきで学ぶ
            </button>
          </div>
        </>
      ),
    },
  ]
  const pages = subtractionPages(progress)
  return (
    <LessonSlides
      className={styles.flow}
      showGuide={false}
      label="引き算の台本"
      slides={pages.map((page) => slides.find((slide) => slide.id === page)!)}
      currentId={progress.page}
      totalKnown={progress.route !== null || progress.checkOnly}
      canNext={canAdvanceSubtraction(progress)}
      onNext={() => dispatch({ type: 'next' })}
      onBack={() => dispatch({ type: 'back' })}
      pageSelectionDisabled={!progress.route && !progress.checkOnly}
      onSelectPage={(id) => {
        const page = pages.find((page) => page === id)
        if (page) dispatch({ type: 'jump', page })
      }}
    />
  )
}
