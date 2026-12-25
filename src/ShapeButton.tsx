import type { Shape } from './shapes'

type Props = { shape: Shape; selected: boolean; size: number; onSelect: (name: string) => void }

export function ShapeButton({ shape, selected, size, onSelect }: Props) {
  return (
    <button className="shape" aria-label={shape.name} aria-pressed={selected} onClick={() => onSelect(shape.name)}>
      <svg width={size} height={size} viewBox="0 0 100 100" fillRule="evenodd" aria-hidden="true">
        <path d={shape.d} />
      </svg>
    </button>
  )
}
