import { useCallback, useEffect, useRef, useState } from 'react'
import type { Doc } from './history'
import type { Photo } from './photo'
import { copyImage, deliver, renderFile } from './save'

export type ExportState =
  | { step: 'idle' }
  | { step: 'working' }
  | { step: 'copied' }
  /** 이미지는 준비됐고, 공유 창을 열려면 버튼을 한 번 더 눌러야 한다. */
  | { step: 'ready'; file: File }
  | { step: 'error' }
  | { step: 'copy-error' }

/** 편집을 멈추고 이만큼 지나면 완성 이미지를 미리 만들어 둔다. */
const SETTLE = 600

/** 저장, 복사, 끌어 넣기에 쓰는 완성 이미지. 편집 중(settled가 false)에는 새로 만들지 않고, 완성 화면(now)에서는 바로 만든다. */
export function useExport(photo: Photo | null, doc: Doc, settled: boolean, now: boolean) {
  const [state, setState] = useState<ExportState>({ step: 'idle' })
  const [preview, setPreview] = useState<{ photo: Photo; doc: Doc; url: string } | null>(null)
  const busy = useRef(false)
  const made = useRef<{ photo: Photo; doc: Doc; file: Promise<File> } | null>(null)

  /** 같은 상태로 이미 만들었거나 만드는 중이면 그것을 쓴다. */
  const getFile = useCallback((photo: Photo, doc: Doc) => {
    const last = made.current
    if (last?.photo === photo && last.doc === doc) return last.file
    // 큰 캔버스를 동시에 두 개 만들지 않도록 앞의 것이 끝난 뒤에 시작한다.
    const start = () => renderFile(photo, doc)
    const entry = { photo, doc, file: last ? last.file.then(start, start) : start() }
    made.current = entry
    entry.file.catch(() => {
      if (made.current === entry) made.current = null
    })
    return entry.file
  }, [])

  useEffect(() => {
    if (!photo || !settled) return
    let live = true
    const timer = setTimeout(() => {
      getFile(photo, doc).then(
        (file) => live && setPreview({ photo, doc, url: URL.createObjectURL(file) }),
        () => {}, // 저장이나 복사를 누르면 그때 다시 시도하고 알린다.
      )
    }, now ? 0 : SETTLE)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [photo, doc, settled, now, getFile])
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview.url)), [preview])

  useEffect(() => {
    if (state.step !== 'copied') return
    const timer = setTimeout(() => setState({ step: 'idle' }), 1600)
    return () => clearTimeout(timer)
  }, [state])

  const run = async (task: () => Promise<ExportState>, failed: ExportState) => {
    if (busy.current) return
    busy.current = true
    try {
      setState(await task())
    } catch {
      setState(failed)
    } finally {
      busy.current = false
    }
  }

  const share = (file: File) =>
    run(async () => ((await deliver(file)) === 'blocked' ? { step: 'ready', file } : { step: 'idle' }), { step: 'error' })

  const save = () => {
    if (!photo) return
    void run(
      async () => {
        setState({ step: 'working' })
        const file = await getFile(photo, doc)
        return (await deliver(file)) === 'blocked' ? { step: 'ready', file } : { step: 'idle' }
      },
      { step: 'error' },
    )
  }

  const copy = () => {
    if (!photo) return
    void run(
      async () => {
        await copyImage(getFile(photo, doc))
        return { step: 'copied' }
      },
      { step: 'copy-error' },
    )
  }

  const close = useCallback(() => setState({ step: 'idle' }), [])
  /** 지금 화면과 같은 완성 이미지일 때만 끌 수 있다. */
  const fresh = preview !== null && preview.photo === photo && preview.doc === doc
  return { state, save, copy, share: (file: File) => void share(file), close, preview: photo && preview?.url, fresh }
}
