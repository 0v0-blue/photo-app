import { useCallback, useEffect, useReducer, useRef, useState, type ChangeEvent } from 'react'
import { DEFAULT_ROTATION, DEFAULT_SIZE, historyReducer, initialHistory, type MaskShape } from './history'
import { Finish } from './Finish'
import { Icon } from './Icon'
import { Library } from './Library'
import { Panel } from './Panel'
import { useQuickShapes } from './quickShapes'
import { readPhoto } from './paste'
import { PasteBox } from './PasteBox'
import { loadPhoto, releasePhoto, type Photo } from './photo'
import { Stage } from './Stage'
import { useDrop } from './useDrop'
import { useExport } from './useExport'

const NOTICES = {
  ready: '이미지가 준비됐어요',
  error: '이미지를 만들지 못했어요. 다시 해 보세요.',
  'copy-error': '복사하지 못했어요. 화면의 이미지를 길게 눌러서 복사하거나 끌어다 놓아 보세요.',
}

type Status = 'idle' | 'loading' | 'error'

export function App() {
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [history, dispatch] = useReducer(historyReducer, initialHistory)
  const [drawing, setDrawing] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [pasting, setPasting] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const latest = useRef(0)
  const [quick, setQuick] = useQuickShapes()
  const doc = history.present
  const output = useExport(photo, doc, history.base === null, finishing)
  const step = output.state.step
  const notice = step === 'ready' || step === 'error' || step === 'copy-error' ? NOTICES[step] : null

  const pick = () => input.current?.click()
  const openLibrary = useCallback(() => {
    setDrawing(false)
    setLibraryOpen(true)
  }, [])
  const finish = useCallback(() => {
    setDrawing(false)
    setFinishing(true)
  }, [])
  const toggleDrawing = useCallback(() => setDrawing((on) => !on), [])
  const selectShape = useCallback((name: string) => {
    setDrawing(false)
    dispatch({ type: 'set', update: (d) => ({ ...d, shape: { kind: 'preset', name } }) })
  }, [])
  // 그린 자리에 그대로 보이도록 크기와 회전을 처음 값으로 둔다.
  const applyDrawn = (shape: MaskShape) => {
    setDrawing(false)
    dispatch({ type: 'set', update: (d) => ({ ...d, shape, size: DEFAULT_SIZE, rotation: DEFAULT_ROTATION }) })
  }
  // 그리는 중에 되돌리면 그리기만 그만둔다.
  const undo = () => (drawing ? setDrawing(false) : dispatch({ type: 'undo' }))
  const redo = () => {
    setDrawing(false)
    dispatch({ type: 'redo' })
  }

  // 다른 사진으로 바뀌면 이전 작업용 사진의 메모리를 비운다.
  const shown = useRef<Photo | null>(null)
  useEffect(() => {
    if (shown.current && shown.current !== photo) releasePhoto(shown.current)
    shown.current = photo
  }, [photo])

  const open = async (file: File) => {
    const id = ++latest.current
    setDrawing(false)
    setStatus('loading')
    try {
      const next = await loadPhoto(file)
      if (id !== latest.current) return releasePhoto(next)
      setPhoto(next)
      dispatch({ type: 'new-photo' })
      setStatus('idle')
    } catch {
      if (id === latest.current) setStatus('error')
    }
  }
  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // 같은 사진을 다시 골라도 바뀌게
    if (file) void open(file)
  }
  const reset = () => {
    latest.current++
    output.close()
    setFinishing(false)
    setPhoto(null)
    dispatch({ type: 'reset' })
  }
  const paste = async () => {
    const file = await readPhoto()
    if (file) void open(file)
    else setPasting(true)
  }
  const dropping = useDrop(!libraryOpen && !finishing && !pasting && notice === null, (file) => {
    if (file) return void open(file)
    latest.current++ // 불러오던 사진이 안내를 덮지 않게
    setStatus('error')
  })

  const canUndo = drawing || history.base !== null || history.past.length > 0

  return (
    <>
      <div className="app" inert={libraryOpen || finishing || pasting || notice !== null}>
        <div className={dropping ? 'work dropping' : 'work'}>
          {photo && status === 'idle' && (
            <Stage
              photo={photo}
              doc={doc}
              dispatch={dispatch}
              drawing={drawing}
              onDrawn={applyDrawn}
            />
          )}
          <div className="topbar">
            <button className="back" onClick={pick}>
              <Icon d="m15 5-7 7 7 7" />
              사진
            </button>
            {photo && status === 'idle' && (
              <button className="paste" onClick={paste}>
                붙여넣기
              </button>
            )}
            <div className="history">
              <button aria-label="되돌리기" onClick={undo} disabled={!canUndo}>
                <Icon d="M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4" />
              </button>
              <button aria-label="다시 하기" onClick={redo} disabled={!history.future.length}>
                <Icon d="m16 5 4 4-4 4M20 9H10a5 5 0 0 0 0 10h4" />
              </button>
            </div>
          </div>
          {status === 'loading' && (
            <div className="notice" role="status">
              <p>사진을 불러오는 중</p>
            </div>
          )}
          {status === 'error' && (
            <div className="notice dropzone" role="alert">
              <Icon d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01" />
              <p>사진을 열 수 없어요. 다른 사진을 끌어와 주세요.</p>
              <button className="copy" onClick={paste}>
                붙여넣기
              </button>
              {photo && (
                <button className="link" onClick={() => setStatus('idle')}>
                  이전 사진으로 돌아가기
                </button>
              )}
            </div>
          )}
          {status === 'idle' && !photo && (
            <div className="notice dropzone">
              <Icon d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01" />
              <p>사진을 끌어와 주세요</p>
              <button className="copy" onClick={paste}>
                붙여넣기
              </button>
            </div>
          )}
        </div>
        <Panel
          quick={quick}
          shape={doc.shape}
          size={doc.size}
          rotation={doc.rotation}
          canFinish={photo !== null && status === 'idle'}
          onFinish={finish}
          dispatch={dispatch}
          onSelectShape={selectShape}
          onOpenLibrary={openLibrary}
          canDraw={photo !== null && status === 'idle'}
          drawing={drawing}
          onToggleDrawing={toggleDrawing}
        />
        <input ref={input} type="file" accept="image/*" hidden onChange={onFile} />
      </div>
      {finishing && (
        <Finish
          inert={notice !== null}
          preview={output.preview}
          fresh={output.fresh}
          saving={step === 'working'}
          copied={step === 'copied'}
          onSave={output.save}
          onCopy={output.copy}
          onBack={() => setFinishing(false)}
          onReset={reset}
        />
      )}
      {notice && (
        <div className="overlay">
          <div className="dialog" role="alertdialog" aria-labelledby="save-notice">
            <p id="save-notice">{notice}</p>
            {output.state.step === 'ready' && (
              <button className="primary" autoFocus onClick={() => output.state.step === 'ready' && output.share(output.state.file)}>
                공유 창 열기
              </button>
            )}
            <button className="link" onClick={output.close}>
              닫기
            </button>
          </div>
        </div>
      )}
      {pasting && (
        <PasteBox
          onPhoto={(file) => {
            setPasting(false)
            void open(file)
          }}
          onClose={() => setPasting(false)}
        />
      )}
      {libraryOpen && (
        <Library
          selected={doc.shape.kind === 'preset' ? doc.shape.name : null}
          onSelect={selectShape}
          quick={quick}
          onQuickChange={setQuick}
          onDone={() => setLibraryOpen(false)}
        />
      )}
    </>
  )
}
