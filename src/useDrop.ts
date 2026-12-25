import { useEffect, useRef, useState } from 'react'

/** 끄는 동안 dragover가 계속 온다. 이만큼 끊기면 화면 밖으로 나간 것으로 본다. */
const LEFT_AFTER = 500

/** 다른 앱에서 끌어온 사진을 받는다. 사진이 아니면 null을 넘긴다. */
export function useDrop(enabled: boolean, onDrop: (file: File | null) => void): boolean {
  const [over, setOver] = useState(false)
  const handler = useRef(onDrop)
  useEffect(() => {
    handler.current = onDrop
  })

  useEffect(() => {
    let timer = 0
    // 이 앱의 완성 이미지를 끄는 중이면 받지 않는다.
    let own = false
    const start = () => (own = true)
    const stop = () => (own = false)
    const leave = () => {
      clearTimeout(timer)
      setOver(false)
    }
    // 막지 않으면 놓은 사진이 앱 대신 열려서 편집하던 것이 사라진다.
    const dragOver = (e: DragEvent) => {
      e.preventDefault()
      const accept = enabled && !own
      if (e.dataTransfer) e.dataTransfer.dropEffect = accept ? 'copy' : 'none'
      if (!accept) return
      setOver(true)
      clearTimeout(timer)
      timer = window.setTimeout(leave, LEFT_AFTER)
    }
    const drop = (e: DragEvent) => {
      e.preventDefault()
      leave()
      if (!enabled || own) return
      const files = [...(e.dataTransfer?.files ?? [])]
      handler.current(files.find((f) => f.type.startsWith('image/') || !f.type) ?? null)
    }
    const listeners = { dragstart: start, dragend: stop, pointerdown: stop, dragenter: dragOver, dragover: dragOver, drop }
    const entries = Object.entries(listeners) as [string, EventListener][]
    for (const [type, fn] of entries) window.addEventListener(type, fn)
    return () => {
      for (const [type, fn] of entries) window.removeEventListener(type, fn)
      leave()
    }
  }, [enabled])

  return over
}
