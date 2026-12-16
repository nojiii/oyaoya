type Topic = [
  hint: string,
  feature: string,
  explanation: string,
  conversation: string,
  followUp: string,
]

const topics = new Map<string, Topic>()
function register(names: string[], topic: Topic) {
  for (const name of names) topics.set(name, topic)
}
register(
  ['ボトル', '水筒', 'すいとう', 'ペットボトル'],
  [
    'なかに いれるものを かんがえてみよう',
    'なにを いれるのかな？',
    'おみずや おちゃを いれられるよ。',
    'を もって どこに いきたい？',
    'どうして そこに いきたいの？',
  ],
)
register(
  ['りんご', 'リンゴ', '林檎'],
  [
    'くだものだよ',
    'かじると どんな おとがするかな？',
    'シャキッと おとがすることが あるよ。',
    'で どんな おやつを つくりたい？',
    'だれと たべたい？',
  ],
)
register(
  ['ノートパソコン', 'パソコン'],
  [
    'もじを うてるよ',
    'なにが できるかな？',
    'もじを うったり、えを かいたり できるよ。',
    'で えを かくなら なにを かきたい？',
    'どんないろを つかいたい？',
  ],
)
register(
  ['ボールペン', 'えんぴつ', 'ペン'],
  [
    'かみと いっしょに つかうよ',
    'なにを かけるかな？',
    'もじも えも かけるよ。',
    'で だれに おてがみを かきたい？',
    'なんて かこうか？',
  ],
)
register(
  ['いぬ', 'ねこ', 'とり'],
  [
    'いきものだよ',
    'どんな こえで なくかな？',
    'うれしいときと こまったときで、こえが かわることも あるよ。',
    'と おはなしできたら なにを ききたい？',
    'なんて こたえるかな？',
  ],
)
register(
  ['くるま', 'バス', 'でんしゃ', 'ひこうき'],
  [
    'のりものだよ',
    'なにを はこべるかな？',
    'ひとや にもつを はこべるよ。',
    'に のって どこに いきたい？',
    'そこに ついたら なにを しよう？',
  ],
)

export function photoQuestions(name: string) {
  const [hint, feature, explanation, conversation, followUp] = topics.get(
    name,
  ) ?? [
    'どこで みたことが あるかな？',
    'どんな かたちに みえる？',
    'みるところを かえると、ちがう かたちに みえることも あるよ。',
    'に あだなを つけるなら なにがいい？',
    'どうして その なまえに したの？',
  ]
  return [
    {
      question: 'これは なんでしょう？',
      hint,
      label: '保護者用の答え',
      note: name,
    },
    {
      question: name + 'って、' + feature,
      hint: 'いっしょに まねしてみようか？',
      label: '答えたあとに読み上げよう',
      note: explanation,
    },
    {
      question: name + conversation,
      label: 'もうひとこと聞いてみよう',
      note: followUp,
    },
  ]
}
