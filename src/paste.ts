/** 클립보드의 사진. 사진이 없으면 null, 사용자가 붙여넣기를 허락하지 않으면 'denied' */
export async function readPhoto(): Promise<File | null | 'denied'> {
  let items: ClipboardItem[]
  try {
    items = await navigator.clipboard.read()
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotAllowedError') return 'denied'
    throw error
  }
  for (const item of items) {
    const type = item.types.find((t) => t.startsWith('image/'))
    if (type) return new File([await item.getType(type)], 'pasted', { type })
  }
  return null
}
