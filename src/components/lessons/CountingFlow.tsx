import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { TeachingPoints } from '../script/TeachingPoints'
import { SpokenWords } from '../script/SpokenWords'
import { LessonSlides, type LessonSlide } from '../script/LessonSlides'
import { ContinueToCheck } from '../script/ContinueToCheck'
import { CONTINUE_TO_CHECK_TITLE } from '../script/continueToCheckWords'
import { useScriptControls } from '../script/scriptControls'
import { ReviewButton } from '../script/ReviewButton'
import styles from '../script/flow.module.css'
import countingStyles from './CountingLesson.module.css'
import {
  checkOnlyCountingProgress,
  countingGiveCount,
  countingPagesOf,
  countingStorageKey,
  countingWords,
  initialCountingProgress,
  moveCounting,
  restoreCountingProgress,
  reviewCounting,
  type CountingPage,
  type CountingProgress,
} from './countingFlowState'

// 1列に並べたおはじき。台本の並べる・数えるページのステージと、準備の画面の図に使う
export function CountingLine({ n }: { n: number }) {
  return (
    <div
      className={countingStyles.line}
      role="img"
      aria-label={`おはじきが${n}こ、1列に並んでいます`}
    >
      {Array.from({ length: n }, (_, i) => (
        <span key={i} aria-hidden="true" />
      ))}
    </div>
  )
}

// 数える数は準備の画面で選ぶ。台本の中では変えない
export function CountingFlow({ n }: { n: number }) {
  // 準備の画面から開いたときは、保存した続きを使わない（「わかる」ならたしかめから、それ以外は最初のページから）。
  // 保存した続きは、台本を開いたまま読み直したときだけ使う
  const { finish, startFrom } = useScriptControls()
  const location = useLocation()
  const storageKey = countingStorageKey(location.pathname)
  const [progress, setProgress] = useState<CountingProgress>(() => {
    if (startFrom === 'check') return { ...checkOnlyCountingProgress }
    if (startFrom === 'start') return { ...initialCountingProgress }
    try {
      return restoreCountingProgress(sessionStorage.getItem(storageKey), n)
    } catch {
      return { ...initialCountingProgress }
    }
  })
  const { page, checkOnly } = progress
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ n, page, checkOnly }))
    } catch {
      // 保存できなくても、この画面で学習を続けられる。
    }
  }, [n, page, checkOnly, storageKey])
  // たしかめで数えられなかったら、問題を読むページへ戻る。ページの下のほうで押すので、画面を上へ戻す
  const review = () => {
    setProgress(reviewCounting(progress))
    window.scrollTo(0, 0)
  }
  const line = <CountingLine n={n} />
  const give = countingGiveCount(n)
  // 各ページ：上のステージに見るもの、下に見出し → 教え方のポイント → セリフ
  const slides: Record<CountingPage, LessonSlide> = {
    read: {
      id: 'read',
      title: '何こあるか、数えてみましょう',
      stage: line,
      content: (
        <>
          <TeachingPoints
            collapsible
            note={`おはじき・ブロック・お菓子など、身近なものを**${n}個**用意して、お子さんの前に置きましょう。\n\n数える数は、準備の画面で変えられます。はじめは**5個まで**がおすすめです。`}
          />
          <SpokenWords>{countingWords.read}</SpokenWords>
        </>
      ),
    },
    line: {
      id: 'line',
      title: '1列に並べましょう',
      stage: line,
      content: (
        <>
          <TeachingPoints
            collapsible
            note={
              'ばらばらのままだと、どれを数えたか分からなくなります。**横1列に、少し間をあけて**並べましょう。\n\nお子さんに並べてもらうと、1個ずつ触るきっかけになります。'
            }
          />
          <SpokenWords>{countingWords.line}</SpokenWords>
        </>
      ),
    },
    count: {
      id: 'count',
      title: '1こずつ指さして数えましょう',
      stage: line,
      content: (
        <>
          <TeachingPoints
            collapsible
            note={
              'お子さんが**1個ずつ指でさしながら**、声に出して数えます。親は一緒に数えず、見守りましょう。\n\n数えたものは、**1個ずつ手前（お子さんの側）へずらして**もらいます。数えたものとまだのものが分かれるので、2回数えたり飛ばしたりせずに、最後まで数えられます。'
            }
          />
          <SpokenWords>{countingWords.count}</SpokenWords>
        </>
      ),
    },
    answer: {
      id: 'answer',
      title: '全部で何こだったかな？',
      content: (
        <div className={styles.answer}>
          <TeachingPoints
            collapsible
            note={
              '数え終わったら、何個だったかを聞きます。\n\nお子さんが答えたら、**最後に言った数が、全部の数**になることを一緒に確かめましょう。'
            }
          />
          <SpokenWords>{countingWords.answer}</SpokenWords>
          <SpokenWords title="答えたら">{countingWords.confirm}</SpokenWords>
        </div>
      ),
    },
    // 答えのあと、たしかめに進むか、ここで終わるかを決める（「ここで終わる」は、最後まで終えたときと同じく、次は最初のページから）
    more: {
      id: 'more',
      title: CONTINUE_TO_CHECK_TITLE,
      content: <ContinueToCheck storageKey={storageKey} />,
    },
    // ここから「たしかめ」。数え方が身についたかを、向きを変えて数える・言われた数だけ取る、で確かめる。
    // 準備の画面の「わかる」で始めたとき（checkOnly）は、まだ数えていないので、並べるところから書く
    recount: {
      id: 'recount',
      section: 'たしかめ',
      title: '反対のはしから数えてみましょう',
      stage: line,
      content: (
        <div className={styles.answer}>
          <TeachingPoints
            collapsible
            note={
              checkOnly
                ? `身近なものを**${n}個**、横1列に並べて、お子さんの前に置きましょう。\n\nいつもと**反対のはし**（お子さんから見て右のはし）を指さして、そこから数えてもらいます。**1個ずつ指でさしながら**数え、最後に言った数を「全部で何個」と答えられたら、数え方が身についています。\n\n数えられなかったら、**「解説にもどる」**で、1列に並べて数えるところから一緒にやりましょう。`
                : '手前にずらしたものを、**もう一度1列に戻して**から数えます。\n\n数える向きを変えても、**全部の数は変わらない**ことが分かっているかを見ます。同じ数を答えられたら、数え方が身についています。\n\n数え直してもちがう数になるときは、**「解説にもどる」**で、1列に並べて数えるところから一緒にやり直しましょう。'
            }
          />
          {checkOnly ? (
            <>
              <SpokenWords>{countingWords.recountFirst}</SpokenWords>
              <SpokenWords title={`「${n}」と答えたら`}>
                {countingWords.confirm}
              </SpokenWords>
            </>
          ) : (
            <>
              <SpokenWords>{countingWords.recount}</SpokenWords>
              <SpokenWords title="同じ数になったら">
                {countingWords.recountSame}
              </SpokenWords>
            </>
          )}
          <SpokenWords title="ちがう数になったら" minor>
            {countingWords.recountDifferent}
          </SpokenWords>
          <ReviewButton onClick={review} />
        </div>
      ),
    },
    give: {
      id: 'give',
      section: 'たしかめ',
      title: `${give}こ取ってもらいましょう`,
      stage: line,
      content: (
        <div className={styles.answer}>
          <TeachingPoints
            collapsible
            note={`お子さんが**数えながら1個ずつ**取り、**${give}個で止められるか**を見ます。\n\n全部渡してしまったり、数えずにつかんだりしたときは、まだ「最後に言った数が、全部の数」がつかめていないかもしれません。**「解説にもどる」**で、**1列に並べて数える**ところから、もう一度一緒にやりましょう。疲れていたら、今日はここまでにしても大丈夫です。`}
          />
          <SpokenWords>{countingWords.give(give)}</SpokenWords>
          <SpokenWords title="渡してくれたら">
            {countingWords.given}
          </SpokenWords>
          <ReviewButton onClick={review} />
          {/* 終わると準備の画面へ戻る。次に台本を開くと、最初のページから */}
          <button
            className={styles.finish}
            type="button"
            onClick={() => finish()}
          >
            終わる
          </button>
        </div>
      ),
    },
  }
  return (
    <LessonSlides
      label="数える台本"
      slides={countingPagesOf(checkOnly).map((id) => slides[id])}
      currentId={page}
      totalKnown
      canNext={page !== 'give'}
      onNext={() => setProgress(moveCounting(progress, 1))}
      onBack={() => setProgress(moveCounting(progress, -1))}
    />
  )
}
