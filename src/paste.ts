const isImage = (type: string) => type.startsWith('image/')

/**
 * 붙여넣기 버튼으로 읽은 클립보드의 사진. 못 읽으면 null.
 * 사파리는 여기서 PNG만 알려 준다. JPEG나 HEIC는 PasteBox의 직접 붙여넣기로 받는다.
 */
export async function readPhoto(): Promise<File | null> {
  try {
    for (const item of await navigator.clipboard.read()) {
      const type = item.types.find(isImage)
      if (type) return new File([await item.getType(type)], 'pasted', { type })
    }
  } catch {
    // 허락하지 않았거나 쓸 수 없는 환경
  }
  return null
}

/** 직접 붙여넣은 내용에 파일로 들어 있는 사진 */
export function pastedFile(data: DataTransfer): File | null {
  return [...data.files].find((f) => isImage(f.type)) ?? null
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
