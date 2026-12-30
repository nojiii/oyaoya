import type { FlowStatus } from '../script/TeachingScript'

export type SubtractionPage =
  | 'choose'
  | 'read'
  | 'prepare'
  | 'combine'
  | 'app'
  | 'count'
  | 'explain'
  | 'check'
export interface SubtractionProgress {
  route: 'physical' | 'app' | null
  page: SubtractionPage
  appComplete: boolean
  answerShown: boolean
  checkOnly: boolean
}
export type SubtractionAction =
  | { type: 'next' | 'back' | 'restart' | 'review' | 'reveal' }
  | { type: 'choose'; route: 'physical' | 'app' }
  | { type: 'jump'; page: SubtractionPage }
  | { type: 'app-status'; complete: boolean }

export const initialSubtractionProgress: SubtractionProgress = {
  route: null,
  page: 'choose',
  appComplete: false,
  answerShown: false,
  checkOnly: false,
}
export const checkOnlySubtractionProgress: SubtractionProgress = {
  ...initialSubtractionProgress,
  page: 'check',
  checkOnly: true,
}

export function subtractionPages(
  state: SubtractionProgress,
): SubtractionPage[] {
  if (state.checkOnly) return ['check', 'explain']
  if (!state.route) return ['choose', 'read']
  return [
    'choose',
    'read',
    'prepare',
    ...(state.route === 'app' ? ['app' as const] : ['combine' as const]),
    'count',
    'explain',
  ]
}

export function canAdvanceSubtraction(state: SubtractionProgress) {
  if (state.page === 'choose') return state.route !== null
  if (state.page === 'app') return state.appComplete
  if (state.page === 'check') return state.answerShown
  return state.page !== 'explain'
}

export function advanceSubtraction(
  state: SubtractionProgress,
  action: SubtractionAction,
): SubtractionProgress {
  switch (action.type) {
    case 'jump':
      if (
        (!state.route && !state.checkOnly) ||
        !subtractionPages(state).includes(action.page)
      )
        return state
      return {
        ...state,
        page: action.page,
        answerShown: action.page === state.page ? state.answerShown : false,
      }
    case 'restart':
      return { ...initialSubtractionProgress }
    case 'choose':
      return state.page === 'choose'
        ? { ...initialSubtractionProgress, route: action.route }
        : state
    case 'reveal':
      return state.page === 'count' || state.page === 'check'
        ? { ...state, answerShown: true }
        : state
    case 'app-status':
      return state.page === 'app'
        ? { ...state, appComplete: action.complete }
        : state
    case 'review':
      return state.page === 'explain'
        ? {
            ...state,
            page: state.route ? 'prepare' : 'choose',
            checkOnly: false,
            answerShown: false,
            appComplete: false,
          }
        : state
    case 'next':
    case 'back': {
      if (action.type === 'next' && !canAdvanceSubtraction(state)) return state
      const pages = subtractionPages(state)
      const page =
        pages[pages.indexOf(state.page) + (action.type === 'next' ? 1 : -1)]
      // 戻ってもう一度数えるときも、答えは確認するまで見せない。
      return page ? { ...state, page, answerShown: false } : state
    }
  }
}

export function restoreSubtractionProgress(
  raw: string | null,
): SubtractionProgress {
  try {
    const saved = JSON.parse(raw ?? 'null') as SubtractionProgress | null
    if (
      saved &&
      (saved.route === null ||
        saved.route === 'physical' ||
        saved.route === 'app') &&
      typeof saved.checkOnly === 'boolean' &&
      subtractionPages(saved).includes(saved.page)
    ) {
      return {
        ...initialSubtractionProgress,
        route: saved.route,
        checkOnly: saved.checkOnly,
        page: saved.page,
      }
    }
  } catch {
    /* 壊れた保存内容は使わず、最初から始める。 */
  }
  return { ...initialSubtractionProgress }
}

export function subtractionFlowStatus(raw: string | null): FlowStatus {
  return restoreSubtractionProgress(raw).page === 'choose' ? 'start' : 'middle'
}
