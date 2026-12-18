import Konva from 'konva'
import type { DesignElement, StickerElement, TextElement } from '@/collab/design'
import { fontFamily } from '@/data/fonts'
import { stickerById, type StickerId } from '@/data/stickers'

const DEFAULT_STICKER: StickerId = 'heart'

/** Satu elemen (stiker atau teks) sebagai grup Konva yang bisa digeser dan diubah. */
export function elementNode(element: DesignElement): Konva.Group {
  const group = new Konva.Group({
    id: element.id,
    name: 'element',
    x: element.x,
    y: element.y,
    rotation: element.rotation,
    width: element.width,
    height: element.height,
    draggable: true,
  })
  // Kotak sentuh transparan supaya area klik dan transformer sesuai ukuran elemen.
  group.add(new Konva.Rect({ width: element.width, height: element.height, fill: 'rgba(0,0,0,0)' }))
  if (element.kind === 'text') group.add(textShape(element))
  else if (element.src) addCustomSticker(group, element, element.src)
  else {
    group.add(bundledSticker(element))
    const label = stickerById(element.stickerId ?? DEFAULT_STICKER).label
    if (label) group.add(stickerLabel(element, label))
  }
  return group
}

/** Stiker bawaan sebagai jalur vektor; stiker buatan user sebagai gambar (diisi setelah dimuat). */
function bundledSticker(element: StickerElement): Konva.Path {
  const sticker = stickerById(element.stickerId ?? DEFAULT_STICKER)
  return new Konva.Path({
    data: sticker.path,
    fill: sticker.fill,
    stroke: '#1e1b2e',
    strokeWidth: 3,
    strokeScaleEnabled: false,
    scaleX: element.width / 100,
    scaleY: element.height / 100,
    listening: false,
  })
}

/** Tulisan di tengah balon kata, ukurannya mengikuti kotak stiker. */
function stickerLabel(element: StickerElement, text: string): Konva.Text {
  return new Konva.Text({
    x: 0,
    y: 0,
    width: element.width,
    height: element.height * 0.7,
    text,
    align: 'center',
    verticalAlign: 'middle',
    fontFamily: 'Poppins',
    fontStyle: 'bold',
    fontSize: element.height * 0.28,
    fill: '#1e1b2e',
    listening: false,
  })
}

/** Stiker buatan user: gambar ditambahkan ke grup setelah selesai dimuat. */
function addCustomSticker(group: Konva.Group, element: StickerElement, src: string): void {
  const img = new Image()
  img.onload = () => {
    group.add(
      new Konva.Image({
        image: img,
        width: element.width,
        height: element.height,
        listening: false,
      }),
    )
    group.getLayer()?.batchDraw()
  }
  img.src = src
}

function textShape(element: TextElement): Konva.Text {
  return new Konva.Text({
    text: element.text,
    width: element.width,
    fontFamily: fontFamily(element.fontId),
    fontSize: element.fontSize,
    fill: element.color,
    align: element.align,
    lineHeight: 1.15,
    wrap: 'word',
    listening: false,
  })
}

/** Konteks yang cukup untuk membuat jalur. Berlaku untuk canvas biasa dan untuk clipFunc Konva. */
interface PathContext {
  beginPath(): void
  moveTo(x: number, y: number): void
  arcTo(x1: number, y1: number, x2: number, y2: number, radius: number): void
  closePath(): void
}

/** Jalur persegi dengan sudut membulat, dipakai untuk memotong foto. */
export function roundRectPath(
  ctx: PathContext,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}
