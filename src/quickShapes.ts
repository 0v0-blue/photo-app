import { useCallback, useState } from 'react'
import { DEFAULT_QUICK, hasShape, SHAPE_COUNT } from './shapes'

/** 모양 탭에 바로 뜨는 모양의 개수 */
export const QUICK_MIN = 5
export const QUICK_MAX = Math.min(25, SHAPE_COUNT)

const KEY = 'quick-shapes'

function read(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (!Array.isArray(saved)) return DEFAULT_QUICK
    const names = [...new Set(saved)].filter((n): n is string => typeof n === 'string' && hasShape(n))
    return names.length >= QUICK_MIN && names.length <= QUICK_MAX ? names : DEFAULT_QUICK
  } catch {
    return DEFAULT_QUICK
  }
}

/** 바로 뜨는 모양 목록. 이 기기에 저장되어 앱을 다시 열어도 남는다. */
export function useQuickShapes() {
  const [quick, setQuick] = useState(read)
  const change = useCallback((names: string[]) => {
    setQuick(names)
    try {
      localStorage.setItem(KEY, JSON.stringify(names))
    } catch {
      // 저장 공간을 못 쓰는 환경에서는 앱을 닫을 때까지만 유지된다.
    }
  }, [])
  return [quick, change] as const
}
