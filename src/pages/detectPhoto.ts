import * as tf from '@tensorflow/tfjs-core'
import '@tensorflow/tfjs-backend-cpu'
import '@tensorflow/tfjs-backend-webgl'
import { load } from '@tensorflow-models/coco-ssd'

// 見分けた物のうち、ここにある物だけを候補に出す。
// 人（person）は、決まった問いがない物に使う問い（あだなをつける、など）が人には向かないので外す。
// ナイフ（knife）は、刃物を手に取って撮る流れにしないよう外す
const labels: Record<string, string> = {
  bicycle: 'じてんしゃ',
  car: 'くるま',
  motorcycle: 'バイク',
  airplane: 'ひこうき',
  bus: 'バス',
  train: 'でんしゃ',
  truck: 'トラック',
  boat: 'ふね',
  'traffic light': 'しんごう',
  'fire hydrant': '消火栓',
  'stop sign': '止まれの標識',
  'parking meter': 'パーキングメーター',
  bench: 'ベンチ',
  bird: 'とり',
  cat: 'ねこ',
  dog: 'いぬ',
  horse: 'うま',
  sheep: 'ひつじ',
  cow: 'うし',
  elephant: 'ぞう',
  bear: 'くま',
  zebra: 'しまうま',
  giraffe: 'きりん',
  backpack: 'リュック',
  umbrella: 'かさ',
  handbag: 'バッグ',
  tie: 'ネクタイ',
  suitcase: 'スーツケース',
  frisbee: 'フリスビー',
  skis: 'スキー板',
  snowboard: 'スノーボード',
  'sports ball': 'ボール',
  kite: 'たこ',
  'baseball bat': 'バット',
  'baseball glove': 'グローブ',
  skateboard: 'スケートボード',
  surfboard: 'サーフボード',
  'tennis racket': 'テニスラケット',
  bottle: 'ボトル',
  'wine glass': 'ワイングラス',
  cup: 'コップ',
  fork: 'フォーク',
  spoon: 'スプーン',
  bowl: 'おわん',
  banana: 'バナナ',
  apple: 'りんご',
  sandwich: 'サンドイッチ',
  orange: 'オレンジ',
  broccoli: 'ブロッコリー',
  carrot: 'にんじん',
  'hot dog': 'ホットドッグ',
  pizza: 'ピザ',
  donut: 'ドーナツ',
  cake: 'ケーキ',
  chair: 'いす',
  couch: 'ソファ',
  'potted plant': '鉢植え',
  bed: 'ベッド',
  'dining table': 'テーブル',
  toilet: 'トイレ',
  tv: 'テレビ',
  laptop: 'ノートパソコン',
  mouse: 'マウス',
  remote: 'リモコン',
  keyboard: 'キーボード',
  'cell phone': 'スマートフォン',
  microwave: '電子レンジ',
  oven: 'オーブン',
  toaster: 'トースター',
  sink: '流し台',
  refrigerator: '冷蔵庫',
  book: 'ほん',
  clock: 'とけい',
  vase: '花びん',
  scissors: 'はさみ',
  'teddy bear': 'くまのぬいぐるみ',
  'hair drier': 'ドライヤー',
  toothbrush: 'はぶらし',
}

async function prepare() {
  await tf.ready()
  return load({ base: 'lite_mobilenet_v2' })
}
let model: ReturnType<typeof prepare> | undefined

export async function detectPhoto(photo: HTMLImageElement) {
  model ??= prepare().catch((error) => {
    model = undefined
    throw error
  })
  const detector = await model
  const canvas = document.createElement('canvas')
  const ratio = Math.min(
    1,
    800 / Math.max(photo.naturalWidth, photo.naturalHeight),
  )
  canvas.width = Math.max(1, Math.round(photo.naturalWidth * ratio))
  canvas.height = Math.max(1, Math.round(photo.naturalHeight * ratio))
  canvas.getContext('2d')!.drawImage(photo, 0, 0, canvas.width, canvas.height)
  const results = await detector.detect(canvas)
  return [...new Set(results.map((item) => labels[item.class]).filter(Boolean))]
}
