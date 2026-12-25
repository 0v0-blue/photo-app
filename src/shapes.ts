import data from './shapes.json'

export type Shape = { name: string; d: string }

/** 앱에서 뺀 모양. 여기서 이름을 지우면 다시 나타난다. */
const HIDDEN = new Set([
  // 기본
  '아치', '사분원',
  // 꽃
  '네 잎', '다섯 잎', '여섯 잎', '데이지', '둥근 네 잎',
  // 별과 빛
  '반짝임', '오각 별', '육각 별', '가는 빛',
  // 물결
  '잔물결', '물결 네모', '깃발',
  // 사물
  '달', '나뭇잎', '병', '컵', '물고기',
  // 종이
  '책갈피', '접힌 모서리', '라벨', '퍼즐', '깎은 모서리',
  // 나눔
  '네 원', '세로 셋', '네 칸', '계단 막대', '빗금', '나란한 아치', '블라인드', '큰 원과 작은 원',
])

/** 시안과 다르게 다시 그린 모양. 여기서 지우면 shapes.json의 원래 모양으로 돌아간다. */
const REDRAWN: Record<string, string> = {
  // 옆으로 길고 봉우리가 네 개인 구름
  구름: 'M19 77.5A15 15 0 1 1 19.03 47.5A17 17 0 0 1 43.83 31.41A21 21 0 0 1 81.61 47.51A15 15 0 0 1 81 77.5z',
  // 원래 하트에서 위쪽 골짜기를 조금 얕고 또렷한 V자로, 양옆의 꺾인 자리는 매끄럽게
  하트: 'M50 90C20 68 5.64 51 5.64 29A22.36 22.36 0 0 1 47.74 18.5L50 22.75L52.26 18.5A22.36 22.36 0 0 1 94.36 29C94.36 51 80 68 50 90z',
}

/** 새로 그려 넣은 모양. 해당 줄의 맨 뒤에 붙는다. */
const ADDED: { group: string; shape: Shape }[] = [
  {
    group: '사물',
    shape: {
      name: '고양이',
      d: 'M50 21C54 21 57.6 21.4 60.6 21.9C62.8 22.3 64.2 21.6 65.8 20.1C69.6 16.6 73.2 12.9 76.6 9.9C80.2 6.8 85.4 8.6 87 13.2C90.6 23.5 96 38.5 96 56C96 79 76 92 50 92C24 92 4 79 4 56C4 38.5 9.4 23.5 13 13.2C14.6 8.6 19.8 6.8 23.4 9.9C26.8 12.9 30.4 16.6 34.2 20.1C35.8 21.6 37.2 22.3 39.4 21.9C42.4 21.4 46 21 50 21z',
    },
  },
  {
    group: '물결',
    shape: {
      name: '솜사탕 구름',
      d: 'M21 82A17 17 0 0 1 12.24 50.43A17 17 0 0 1 32.64 25.96A20 20 0 0 1 71.46 26.37A17 17 0 0 1 89.9 51.18A17 17 0 0 1 80 82z',
    },
  },
]

export const SHAPE_GROUPS: { name: string; shapes: Shape[] }[] = data.groups
  .map((g) => ({
    name: g.name,
    shapes: [
      ...g.shapes.filter((s) => !HIDDEN.has(s.name)).map((s) => ({ ...s, d: REDRAWN[s.name] ?? s.d })),
      ...ADDED.filter((a) => a.group === g.name).map((a) => a.shape),
    ],
  }))
  .filter((g) => g.shapes.length > 0)

const byName = new Map(SHAPE_GROUPS.flatMap((g) => g.shapes).map((s) => [s.name, s]))

export function getShape(name: string): Shape {
  const shape = byName.get(name)
  if (!shape) throw new Error(`없는 모양: ${name}`)
  return shape
}

export const hasShape = (name: string) => byName.has(name)
export const SHAPE_COUNT = byName.size
/** 처음에 바로 뜨는 모양과 순서 */
export const DEFAULT_QUICK: string[] = [
  '원', '부드러운 네모', '둥근 네모', '알약', '조약돌', '물방울 덩어리', '둥근 다섯 잎', '집',
  '말풍선', '고양이', '하트', '열두 빛', '솜사탕 구름', '구름', '물방울', '햇살',
  '여덟 잎', '우표', '여덟 빛', '물결 원', '국화', '둥근 별', '찢은 종이', '육각형',
  '티켓',
].filter(hasShape)
/** 앱을 열었을 때 골라져 있는 모양 */
export const DEFAULT_SHAPE = '여덟 잎'
