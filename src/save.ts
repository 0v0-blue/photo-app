import { fitToMask } from './compose'
import type { Doc } from './history'
import { toMask } from './mask'
import { openImage, type Photo } from './photo'
import { drawMaskedPhoto } from './render'
import { coverSize } from './transform'

/** 저장 이미지의 긴 변(px) */
const SIZE = 2160

/** 모양대로 자른 사진을 투명 PNG로 만든다. */
export async function renderFile(photo: Photo, doc: Doc): Promise<File> {
  const mask = toMask(doc, photo.work)
  const { width, height, box } = fitToMask(mask, SIZE)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  try {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('캔버스를 만들 수 없음')

    // 작업용 사진이 저장 크기보다 작게 되면 원본을 다시 읽어서 그린다.
    const cover = coverSize(photo.work.width, photo.work.height)
    const drawnWidth = cover.w * doc.transform.scale * mask.photo.scale * box.side
    const useOriginal = drawnWidth > photo.canvas.width && photo.work.width > photo.canvas.width
    const original = useOriginal ? await openImage(photo.file).catch(() => null) : null
    try {
      drawMaskedPhoto(ctx, original?.photo ?? photo.work, mask, doc.transform, box)
    } finally {
      original?.close()
    }

    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
    if (!blob) throw new Error('이미지를 만들 수 없음')
    return new File([blob], `photo-${timestamp()}.png`, { type: 'image/png' })
  } finally {
    canvas.width = canvas.height = 0
  }
}

function timestamp() {
  const d = new Date()
  const n = (v: number) => String(v).padStart(2, '0')
  return `${d.getFullYear()}${n(d.getMonth() + 1)}${n(d.getDate())}-${n(d.getHours())}${n(d.getMinutes())}${n(d.getSeconds())}`
}

/**
 * 이미지를 클립보드에 넣는다. 사파리는 버튼을 누른 순간에 write를 불러야 하므로
 * 이미지가 아직 만들어지는 중이어도 기다리지 않고 Promise째로 넘긴다.
 */
export async function copyImage(file: Promise<File>) {
  // https가 아닌 주소에는 clipboard가 없다.
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('복사를 쓸 수 없음')
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })])
}

/**
 * 공유 창을 연다. 못 쓰는 환경이면 파일로 내려받는다.
 * 'blocked'는 버튼을 누른 지 오래돼 사파리가 막은 경우라서, 한 번 더 누르게 해야 한다.
 */
export async function deliver(file: File): Promise<'done' | 'blocked'> {
  const data = { files: [file] }
  if (navigator.canShare?.(data)) {
    try {
      await navigator.share(data)
      return 'done'
    } catch (error) {
      const name = error instanceof DOMException ? error.name : ''
      if (name === 'AbortError') return 'done' // 사용자가 공유 창을 닫음
      if (name === 'NotAllowedError' || name === 'InvalidStateError') return 'blocked'
      // 그 밖의 오류는 아래에서 파일로 내려받는다.
    }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return 'done'
}
