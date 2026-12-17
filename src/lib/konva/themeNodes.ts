import Konva from 'konva'
import type { Layout } from '@/data/layouts'
import {
  FLOWER_CENTER_RADIUS,
  FLOWER_PETAL_ANGLES,
  HEART_PATH,
  PETAL_PATH,
  SPARKLE_PATH,
  STAR_PATH,
} from '@/data/shapes'
import { ornamentCenter, type Ornament, type Theme, type ThemePattern } from '@/data/themes'

const SHAPE_PATHS = { sparkle: SPARKLE_PATH, star: STAR_PATH, heart: HEART_PATH } as const

/** Latar tema: warna atau gradien, lalu pola (titik, lubang film, bingkai). */
export function themeBackground(theme: Theme, layout: Layout): Konva.Group {
  const group = new Konva.Group({ listening: false })
  const base = new Konva.Rect({ x: 0, y: 0, width: layout.width, height: layout.height })
  if (theme.background.kind === 'solid') {
    base.fill(theme.background.color)
  } else {
    const stops = theme.background.stops
    base.fillLinearGradientStartPoint({ x: 0, y: 0 })
    base.fillLinearGradientEndPoint({ x: layout.width, y: layout.height })
    base.fillLinearGradientColorStops(
      stops.flatMap((color, index) => [index / (stops.length - 1), color]),
    )
  }
  group.add(base)
  if (theme.pattern) {
    for (const node of patternNodes(theme.pattern, layout)) group.add(node)
  }
  return group
}

function patternNodes(pattern: ThemePattern, layout: Layout): (Konva.Circle | Konva.Rect)[] {
  const nodes: (Konva.Circle | Konva.Rect)[] = []
  if (pattern.kind === 'dots') {
    for (let y = pattern.spacing / 2; y < layout.height; y += pattern.spacing) {
      for (let x = pattern.spacing / 2; x < layout.width; x += pattern.spacing) {
        nodes.push(
          new Konva.Circle({
            x,
            y,
            radius: pattern.radius,
            fill: pattern.color,
            opacity: pattern.opacity,
            listening: false,
          }),
        )
      }
    }
  } else if (pattern.kind === 'film-holes') {
    const inset = 14
    for (let y = pattern.spacing / 2; y < layout.height; y += pattern.spacing) {
      for (const x of [inset, layout.width - inset - pattern.width]) {
        nodes.push(
          new Konva.Rect({
            x,
            y: y - pattern.height / 2,
            width: pattern.width,
            height: pattern.height,
            cornerRadius: 3,
            fill: pattern.color,
            listening: false,
          }),
        )
      }
    }
  } else {
    nodes.push(
      new Konva.Rect({
        x: pattern.inset,
        y: pattern.inset,
        width: layout.width - pattern.inset * 2,
        height: layout.height - pattern.inset * 2,
        stroke: pattern.color,
        strokeWidth: pattern.width,
        listening: false,
      }),
    )
  }
  return nodes
}

/** Hiasan tema di atas latar dan foto. Posisinya mengikuti jangkar di data/themes.ts. */
export function themeOrnaments(theme: Theme, layout: Layout): Konva.Group {
  const group = new Konva.Group({ listening: false })
  for (const ornament of theme.ornaments) {
    group.add(ornamentNode(ornament, layout))
  }
  return group
}

function ornamentNode(ornament: Ornament, layout: Layout): Konva.Group {
  const center = ornamentCenter(ornament, layout)
  const scale = ornament.size / 100
  const group = new Konva.Group({
    x: center.x,
    y: center.y,
    rotation: ornament.rotation ?? 0,
    listening: false,
  })
  if (ornament.shape === 'flower') {
    for (const angle of FLOWER_PETAL_ANGLES) {
      group.add(
        new Konva.Path({
          data: PETAL_PATH,
          fill: ornament.color,
          offsetX: 50,
          offsetY: 50,
          rotation: angle,
          scaleX: scale,
          scaleY: scale,
          listening: false,
        }),
      )
    }
    group.add(
      new Konva.Circle({
        radius: FLOWER_CENTER_RADIUS * scale,
        fill: ornament.accent ?? '#ffffff',
        listening: false,
      }),
    )
    return group
  }
  group.add(
    new Konva.Path({
      data: SHAPE_PATHS[ornament.shape],
      fill: ornament.color,
      offsetX: 50,
      offsetY: 50,
      scaleX: scale,
      scaleY: scale,
      listening: false,
    }),
  )
  return group
}
