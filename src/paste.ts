/** 붙여넣은 내용에 파일로 들어 있는 사진. 사파리는 종류를 비워 두기도 한다. */
export function pastedFile(data: DataTransfer | null): File | null {
  const files = [...(data?.files ?? [])]
  return files.find((f) => f.type.startsWith('image/')) ?? files.find((f) => !f.type) ?? null
}

/** 웹페이지에서 복사한 사진은 파일 대신 <img>로 들어온다. 기기 안에 있는 것만 읽는다. */
export async function pastedImage(box: HTMLElement): Promise<File | null> {
  const src = [...box.querySelectorAll('img')].map((i) => i.src).find((s) => /^(blob|data):/.test(s))
  if (!src) return null
  try {
    const blob = await (await fetch(src)).blob()
    return new File([blob], 'pasted', { type: blob.type })
  } catch {
    return null
  }
}

/** 브라우저의 붙여넣기 명령을 실행한다. 명령을 쓸 수 없거나 허락하지 않으면 undefined */
function runPaste(): Promise<File | null> | undefined {
  const box = document.createElement('div')
  box.contentEditable = 'true'
  box.inputMode = 'none' // 화면 키보드가 올라오지 않게
  box.className = 'paste-target'
  document.body.append(box)
  let ran = false
  let file: File | null = null
  box.addEventListener('paste', (e) => {
    ran = true
    file = pastedFile(e.clipboardData)
    if (file) e.preventDefault()
  })
  try {
    box.focus({ preventScroll: true })
    document.execCommand('paste')
    if (!ran) return undefined
    return file ? Promise.resolve(file) : pastedImage(box)
  } finally {
    box.remove()
  }
}

/** 최신 방식으로 읽는다. 사파리는 여기서 PNG만 알려 준다. */
async function readClipboard(): Promise<File | null | undefined> {
  try {
    for (const item of await navigator.clipboard.read()) {
      const type = item.types.find((t) => t.startsWith('image/'))
      if (type) return new File([await item.getType(type)], 'pasted', { type })
    }
    return undefined // 사진이 있어도 못 알아보는 형식일 수 있다
  } catch {
    return undefined
  }
}

/**
 * 붙여넣기 버튼으로 받은 사진. 사진이 아닌 것이 복사돼 있으면 null, 읽지 못하면 undefined.
 * 붙여넣기 명령은 누른 순간에 실행해야 하고 JPEG와 HEIC도 받으므로 먼저 쓴다.
 */
export function readPhoto(): Promise<File | null | undefined> {
  return runPaste() ?? readClipboard()
}
