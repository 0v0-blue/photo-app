import type { Point, Transform } from './transform'
import { IDENTITY } from './transform'
import { DEFAULT_SHAPE } from './shapes'

export type MaskShape =
  | { kind: 'preset'; name: string }
  /** 직접 그린 모양. 좌표계는 shapes.json과 같은 0~100이고 pivot은 크기와 회전의 기준점 */
  | { kind: 'drawn'; d: string; pivot: Point }

/** 되돌리기 대상이 되는 편집 상태 */
export type Doc = {
  shape: MaskShape
  /** 슬라이더 값 0~100 */
  size: number
  rotation: number
  transform: Transform
}

/** 시안의 슬라이더 위치. 이때 모양이 원래 크기와 각도로 보인다. */
export const DEFAULT_SIZE = 72
export const DEFAULT_ROTATION = 50

export type History = {
  past: Doc[]
  present: Doc
  future: Doc[]
  /** 손동작이 진행 중이면 시작할 때의 상태 */
  base: Doc | null
}

export type Action =
  /** 손동작 중의 변화. commit할 때까지 한 단계로 묶인다. */
  | { type: 'live'; update: (doc: Doc) => Doc }
  | { type: 'commit' }
  | { type: 'set'; update: (doc: Doc) => Doc }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'new-photo' }
  | { type: 'reset' }

const LIMIT = 100

export const initialHistory: History = {
  past: [],
  present: {
    shape: { kind: 'preset', name: DEFAULT_SHAPE },
    size: DEFAULT_SIZE,
    rotation: DEFAULT_ROTATION,
    transform: IDENTITY,
  },
  future: [],
  base: null,
}

const same = (a: Doc, b: Doc) => JSON.stringify(a) === JSON.stringify(b)

function commit(h: History): History {
  if (!h.base) return h
  if (same(h.base, h.present)) return { ...h, present: h.base, base: null }
  return { past: [...h.past, h.base].slice(-LIMIT), present: h.present, future: [], base: null }
}

export function historyReducer(state: History, action: Action): History {
  switch (action.type) {
    case 'live':
      return { ...state, base: state.base ?? state.present, present: action.update(state.present) }
    case 'commit':
      return commit(state)
    case 'set': {
      const h = commit(state)
      return commit({ ...h, base: h.present, present: action.update(h.present) })
    }
    case 'undo': {
      const h = commit(state)
      const prev = h.past.at(-1)
      if (!prev) return h
      return { past: h.past.slice(0, -1), present: prev, future: [h.present, ...h.future], base: null }
    }
    case 'redo': {
      const h = commit(state)
      const [next, ...rest] = h.future
      if (!next) return h
      return { past: [...h.past, h.present], present: next, future: rest, base: null }
    }
    case 'reset':
      return initialHistory
    case 'new-photo':
      return { past: [], present: { ...state.present, transform: IDENTITY }, future: [], base: null }
  }
}
