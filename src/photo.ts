import type { PhotoImage } from './render'

/** 작업용 사진의 긴 변 최대 길이. 아이패드 메모리를 아끼려고 줄여서 쓴다. */
const WORK_MAX_SIDE = 2048

export type Photo = {
  /** 저장할 때 원본 화질로 다시 읽기 위한 원본 파일. 기기 밖으로 보내지 않는다. */
  file: File
  canvas: HTMLCanvasElement
  /** 화면에 그리는 작업용 사진. 크기는 원본의 가로세로 */
  work: PhotoImage
}

/** 파일을 이미지로 연다. 촬영 방향(EXIF)은 브라우저가 적용한다. 다 쓰면 close를 부른다. */
export async function openImage(file: File): Promise<{ photo: PhotoImage; close: () => void }> {
  const url = URL.createObjectURL(file)
  const img = new Image()
  const close = () => {
    img.src = ''
    URL.revokeObjectURL(url)
  }
  try {
    img.src = url
    await img.decode()
    const { naturalWidth: width, naturalHeight: height } = img
    if (!width || !height) throw new Error('사진 크기를 알 수 없음')
    return { photo: { image: img, width, height }, close }
  } catch (error) {
    close()
    throw error
  }
}

/** 사진을 읽어 작업용 크기로 줄인다. */
export async function loadPhoto(file: File): Promise<Photo> {
  const { photo, close } = await openImage(file)
  try {
    const { image, width, height } = photo
    const k = Math.min(1, WORK_MAX_SIDE / Math.max(width, height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * k))
    canvas.height = Math.max(1, Math.round(height * k))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('캔버스를 만들 수 없음')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return { file, canvas, work: { image: canvas, width, height } }
  } finally {
    close()
  }
}

/** 캔버스 메모리를 바로 돌려준다. 사파리는 가비지 컬렉션까지 오래 붙잡는다. */
export function releasePhoto(photo: Photo) {
  photo.canvas.width = photo.canvas.height = 0
}
