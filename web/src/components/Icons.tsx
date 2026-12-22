import type { ReactNode, SVGProps } from 'react'

function Svg({ children, size = 20, ...rest }: { children: ReactNode; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg width={`${size / 16}rem`} height={`${size / 16}rem`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {children}
    </svg>
  )
}

type P = { size?: number }

export const PauseIcon = (p: P) => <Svg {...p}><path d="M8 5v14M16 5v14" /></Svg>
export const PlayIcon = (p: P) => <Svg {...p}><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></Svg>
export const CloseIcon = (p: P) => <Svg {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>
export const PlusIcon = (p: P) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>
export const MinusIcon = (p: P) => <Svg {...p}><path d="M5 12h14" /></Svg>
export const CheckCircleIcon = (p: P) => (
  <Svg {...p}><circle cx="12" cy="12" r="10" /><path d="M7.5 12.5l3 3 6-6.5" /></Svg>
)
export const CupIcon = (p: P) => (
  <Svg {...p}><path d="M5 4h14l-1.6 15a2 2 0 0 1-2 1.8H8.6a2 2 0 0 1-2-1.8L5 4z" /><path d="M5.7 10h12.6" /></Svg>
)
export const ClockIcon = (p: P) => (
  <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>
)
/** A stick figure per exercise, so the cards are told apart at a glance. */
const FIGURES: Record<string, ReactNode> = {
  // Squat: hips back, thighs level, arms out front.
  squats: <><circle cx="8" cy="5" r="2" /><path d="M8 8l2 5h5l-1 6M9 9h6M4 20h16" /></>,
  // Walking: a stride, arms swinging.
  steps: <><circle cx="13" cy="4.5" r="2" /><path d="M13 8l-1 6 4 5M12 14l-4 5M13 9l3 3M13 9l-4 2" /></>,
  // Wall sit: back on the wall, thighs level, shins upright.
  wallsit: <><path d="M5 3v18" /><circle cx="9" cy="6" r="2" /><path d="M7.5 9v5H14v6h3M7.5 10.5l5 1.5M5 21h15" /></>,
  // Lying flat on a hard surface.
  floor: <><circle cx="5.5" cy="13" r="2" /><path d="M8.5 14.5H20M3 18h18" /></>,
  // Kickback: one leg driven back, hands forward for balance.
  kickbacks: <><circle cx="12" cy="4.5" r="2" /><path d="M12 8l-1 6v6M11 14l-6-2M12 9l5 0M4 20h16" /></>,
  // Stretch: arms reaching overhead.
  fascia: <><circle cx="12" cy="6" r="2" /><path d="M12 9v6M12 15l-3 5M12 15l3 5M12 10L8 4M12 10l4-6" /></>,
}
export const ExerciseIcon = ({ id, size }: P & { id: string }) => <Svg size={size} strokeWidth={1.8}>{FIGURES[id] ?? FIGURES.steps}</Svg>

export const DropIcon = (p: P) => (
  <Svg {...p}><path d="M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3z" /></Svg>
)
