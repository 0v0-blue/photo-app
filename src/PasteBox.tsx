import { useRef, useState, type ClipboardEvent } from 'react'
import { pastedFile, pastedImage } from './paste'

type Props = {
  /** 버튼으로 이미 붙여 봤는데 사진이 아니었는지 */
  notPhoto: boolean
  onPhoto: (file: File) => void
  onClose: () => void
}

/** 버튼으로 못 읽은 사진을 길게 눌러 직접 붙여넣는 창 */
export function PasteBox({ notPhoto, onPhoto, onClose }: Props) {
  const [failed, setFailed] = useState(notPhoto)
  const box = useRef<HTMLDivElement>(null)

  const onPaste = (e: ClipboardEvent) => {
    const file = pastedFile(e.clipboardData)
    if (!file) return // 칸에 들어온 내용을 onInput에서 살펴본다
    e.preventDefault()
    onPhoto(file)
  }
  const onInput = async () => {
    const el = box.current
    if (!el) return
    const reading = pastedImage(el)
    el.replaceChildren()
    const file = await reading
    if (file) onPhoto(file)
    else setFailed(true)
  }

  return (
    <div className="overlay">
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="paste-title">
        <p id="paste-title" role="status">
          {failed
            ? '사진이 아니라 링크나 글자가 복사돼 있어요. 사진을 복사한 뒤 다시 붙여넣어 주세요.'
            : '사진을 바로 읽지 못했어요. 아래 칸에 직접 붙여넣어 주세요.'}
        </p>
        <div
          ref={box}
          className="paste-box"
          contentEditable
          suppressContentEditableWarning
          inputMode="none"
          role="textbox"
          aria-label="사진 붙여넣는 칸"
          data-hint="여기를 길게 눌러 ‘붙여넣기’"
          onPaste={onPaste}
          onInput={onInput}
        />
        <button className="link" onClick={onClose}>
          닫기
        </button>
      </div>
    </div>
  )
}
