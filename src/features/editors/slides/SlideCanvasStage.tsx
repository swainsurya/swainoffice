import type Konva from 'konva'
import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  Arrow,
  Ellipse,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Star,
  Text,
  Transformer,
} from 'react-konva'
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  type Slide,
  type SlideElement,
  type SlideTheme,
} from '@/features/editors/slides/slidesTypes'

function UrlKonvaImage({
  element,
  interactive,
  onSelect,
  onChange,
}: {
  element: SlideElement
  interactive: boolean
  onSelect: () => void
  onChange: (attrs: Partial<SlideElement>) => void
}) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    if (!element.src) return
    const image = new window.Image()
    if (!element.src.startsWith('data:')) {
      image.crossOrigin = 'anonymous'
    }
    image.onload = () => setImg(image)
    image.onerror = () => setImg(null)
    image.src = element.src
  }, [element.src])

  return (
    <KonvaImage
      id={element.id}
      image={img ?? undefined}
      x={element.x}
      y={element.y}
      width={element.width}
      height={element.height}
      opacity={element.opacity ?? 1}
      rotation={element.rotation ?? 0}
      draggable={interactive}
      onClick={interactive ? onSelect : undefined}
      onTap={interactive ? onSelect : undefined}
      onDragEnd={(e) => onChange({ x: e.target.x(), y: e.target.y() })}
      onTransformEnd={(e) => {
        const node = e.target
        const scaleX = node.scaleX()
        const scaleY = node.scaleY()
        node.scaleX(1)
        node.scaleY(1)
        onChange({
          x: node.x(),
          y: node.y(),
          width: Math.max(24, node.width() * scaleX),
          height: Math.max(24, node.height() * scaleY),
          rotation: node.rotation(),
        })
      }}
    />
  )
}

interface SlideCanvasStageProps {
  slide: Slide
  theme: SlideTheme
  scale: number
  interactive: boolean
  animateEntrance?: boolean
  showGrid?: boolean
  stageRef?: RefObject<Konva.Stage | null>
  transformerRef?: RefObject<Konva.Transformer | null>
  editingTextId?: string | null
  onSelect?: (id: string | null) => void
  onEditText?: (id: string) => void
  onChangeElement?: (id: string, attrs: Partial<SlideElement>) => void
}

export function SlideCanvasStage({
  slide,
  theme,
  scale,
  interactive,
  animateEntrance = false,
  showGrid = false,
  stageRef,
  transformerRef,
  editingTextId,
  onSelect,
  onEditText,
  onChangeElement,
}: SlideCanvasStageProps) {
  const slideBackground = slide.background || theme.background
  const layerRef = useRef<Konva.Layer>(null)

  useEffect(() => {
    if (!animateEntrance || !layerRef.current) return
    const layer = layerRef.current
    const timers: ReturnType<typeof setTimeout>[] = []

    slide.elements.forEach((el, idx) => {
      if (!el.animation || el.animation === 'none') return
      const node = layer.findOne(`#${el.id}`)
      if (!node) return
      const targetOpacity = el.opacity ?? 1
      const targetY = node.y()
      const targetScaleX = node.scaleX()
      const targetScaleY = node.scaleY()

      node.opacity(0)
      if (el.animation === 'slide-up') node.y(targetY + 24)
      if (el.animation === 'zoom') {
        node.scaleX(0.85)
        node.scaleY(0.85)
      }

      const timer = setTimeout(() => {
        node.to({
          opacity: targetOpacity,
          y: targetY,
          scaleX: targetScaleX,
          scaleY: targetScaleY,
          duration: 0.35,
        })
      }, idx * 80)
      timers.push(timer)
    })

    return () => {
      timers.forEach(clearTimeout)
    }
  }, [animateEntrance, slide.id, slide.elements])

  return (
    <Stage
      ref={stageRef}
      width={CANVAS_WIDTH * scale}
      height={CANVAS_HEIGHT * scale}
      scaleX={scale}
      scaleY={scale}
      onMouseDown={(e) => {
        if (!interactive || !onSelect) return
        if (e.target === e.target.getStage() || e.target.name() === 'slide-bg') {
          onSelect(null)
        }
      }}
    >
      <Layer ref={layerRef}>
        <Rect
          name="slide-bg"
          x={0}
          y={0}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          fill={slideBackground}
        />

        {interactive && showGrid && (
          <Group listening={false}>
            {Array.from({ length: Math.floor(CANVAS_WIDTH / 48) - 1 }).map((_, idx) => (
              <Line
                key={`vg-${idx}`}
                points={[(idx + 1) * 48, 0, (idx + 1) * 48, CANVAS_HEIGHT]}
                stroke={theme.muted}
                strokeWidth={0.5}
                opacity={0.22}
              />
            ))}
            {Array.from({ length: Math.floor(CANVAS_HEIGHT / 48) - 1 }).map((_, idx) => (
              <Line
                key={`hg-${idx}`}
                points={[0, (idx + 1) * 48, CANVAS_WIDTH, (idx + 1) * 48]}
                stroke={theme.muted}
                strokeWidth={0.5}
                opacity={0.22}
              />
            ))}
            <Line
              points={[CANVAS_WIDTH / 2, 0, CANVAS_WIDTH / 2, CANVAS_HEIGHT]}
              stroke={theme.accent}
              strokeWidth={1}
              dash={[6, 4]}
              opacity={0.35}
            />
            <Line
              points={[0, CANVAS_HEIGHT / 2, CANVAS_WIDTH, CANVAS_HEIGHT / 2]}
              stroke={theme.accent}
              strokeWidth={1}
              dash={[6, 4]}
              opacity={0.35}
            />
          </Group>
        )}

        {slide.elements.map((el) => {
          const selectEl = () => onSelect?.(el.id)
          const updateEl = (attrs: Partial<SlideElement>) => onChangeElement?.(el.id, attrs)
          const commonOpacity = el.opacity ?? 1
          const commonRotation = el.rotation ?? 0

          if (el.type === 'text') {
            const fontStyle = [
              el.fontWeight === 'bold' ? 'bold' : '',
              el.fontStyle === 'italic' ? 'italic' : '',
            ]
              .filter(Boolean)
              .join(' ') || 'normal'
            const isBeingEditedInline = editingTextId === el.id

            return (
              <Group
                key={el.id}
                id={el.id}
                x={el.x}
                y={el.y}
                width={el.width}
                height={el.height}
                opacity={isBeingEditedInline ? 0 : commonOpacity}
                rotation={commonRotation}
                draggable={interactive}
                onClick={interactive ? selectEl : undefined}
                onTap={interactive ? selectEl : undefined}
                onDblClick={interactive ? () => onEditText?.(el.id) : undefined}
                onDblTap={interactive ? () => onEditText?.(el.id) : undefined}
                onDragEnd={(e) => updateEl({ x: e.target.x(), y: e.target.y() })}
                onTransformEnd={(e) => {
                  const node = e.target
                  const scaleX = node.scaleX()
                  const scaleY = node.scaleY()
                  node.scaleX(1)
                  node.scaleY(1)
                  updateEl({
                    x: node.x(),
                    y: node.y(),
                    width: Math.max(60, el.width * scaleX),
                    height: Math.max(28, el.height * scaleY),
                    rotation: node.rotation(),
                  })
                }}
              >
                {el.backgroundColor && (
                  <Rect
                    x={0}
                    y={0}
                    width={el.width}
                    height={el.height}
                    fill={el.backgroundColor}
                    cornerRadius={el.cornerRadius ?? 4}
                  />
                )}
                <Text
                  x={0}
                  y={0}
                  width={el.width}
                  text={el.text ?? ''}
                  fontSize={el.fontSize ?? 24}
                  fontFamily={el.fontFamily || 'Geist Variable, sans-serif'}
                  fontStyle={fontStyle}
                  textDecoration={el.textDecoration === 'underline' ? 'underline' : ''}
                  align={el.align ?? 'left'}
                  lineHeight={el.lineHeight ?? 1.25}
                  fill={el.fill ?? theme.foreground}
                  padding={el.backgroundColor ? 8 : 2}
                />
              </Group>
            )
          }

          if (el.type === 'rect' || el.type === 'round-rect') {
            return (
              <Rect
                key={el.id}
                id={el.id}
                x={el.x}
                y={el.y}
                width={el.width}
                height={el.height}
                cornerRadius={el.cornerRadius ?? (el.type === 'round-rect' ? 24 : 4)}
                fill={el.fill ?? theme.accent}
                stroke={el.stroke}
                strokeWidth={el.stroke ? (el.strokeWidth ?? 2) : 0}
                opacity={commonOpacity}
                rotation={commonRotation}
                draggable={interactive}
                onClick={interactive ? selectEl : undefined}
                onTap={interactive ? selectEl : undefined}
                onDragEnd={(e) => updateEl({ x: e.target.x(), y: e.target.y() })}
                onTransformEnd={(e) => {
                  const node = e.target
                  const scaleX = node.scaleX()
                  const scaleY = node.scaleY()
                  node.scaleX(1)
                  node.scaleY(1)
                  updateEl({
                    x: node.x(),
                    y: node.y(),
                    width: Math.max(20, node.width() * scaleX),
                    height: Math.max(20, node.height() * scaleY),
                    rotation: node.rotation(),
                  })
                }}
              />
            )
          }

          if (el.type === 'circle') {
            return (
              <Ellipse
                key={el.id}
                id={el.id}
                x={el.x}
                y={el.y}
                radiusX={el.width / 2}
                radiusY={el.height / 2}
                fill={el.fill ?? theme.muted}
                stroke={el.stroke}
                strokeWidth={el.stroke ? (el.strokeWidth ?? 2) : 0}
                opacity={commonOpacity}
                rotation={commonRotation}
                draggable={interactive}
                onClick={interactive ? selectEl : undefined}
                onTap={interactive ? selectEl : undefined}
                onDragEnd={(e) => updateEl({ x: e.target.x(), y: e.target.y() })}
                onTransformEnd={(e) => {
                  const node = e.target
                  const scaleX = node.scaleX()
                  const scaleY = node.scaleY()
                  node.scaleX(1)
                  node.scaleY(1)
                  updateEl({
                    x: node.x(),
                    y: node.y(),
                    width: Math.max(24, el.width * scaleX),
                    height: Math.max(24, el.height * scaleY),
                    rotation: node.rotation(),
                  })
                }}
              />
            )
          }

          if (el.type === 'triangle' || el.type === 'diamond') {
            const points =
              el.type === 'triangle'
                ? [el.width / 2, 0, el.width, el.height, 0, el.height]
                : [el.width / 2, 0, el.width, el.height / 2, el.width / 2, el.height, 0, el.height / 2]

            return (
              <Line
                key={el.id}
                id={el.id}
                x={el.x}
                y={el.y}
                points={points}
                closed
                fill={el.fill ?? theme.accent}
                stroke={el.stroke}
                strokeWidth={el.stroke ? (el.strokeWidth ?? 2) : 0}
                opacity={commonOpacity}
                rotation={commonRotation}
                draggable={interactive}
                onClick={interactive ? selectEl : undefined}
                onTap={interactive ? selectEl : undefined}
                onDragEnd={(e) => updateEl({ x: e.target.x(), y: e.target.y() })}
                onTransformEnd={(e) => {
                  const node = e.target
                  const scaleX = node.scaleX()
                  const scaleY = node.scaleY()
                  node.scaleX(1)
                  node.scaleY(1)
                  updateEl({
                    x: node.x(),
                    y: node.y(),
                    width: Math.max(24, el.width * scaleX),
                    height: Math.max(24, el.height * scaleY),
                    rotation: node.rotation(),
                  })
                }}
              />
            )
          }

          if (el.type === 'star') {
            const radius = Math.min(el.width, el.height) / 2
            return (
              <Star
                key={el.id}
                id={el.id}
                x={el.x + el.width / 2}
                y={el.y + el.height / 2}
                numPoints={5}
                innerRadius={radius * 0.44}
                outerRadius={radius}
                fill={el.fill ?? theme.accent}
                stroke={el.stroke}
                strokeWidth={el.stroke ? (el.strokeWidth ?? 2) : 0}
                opacity={commonOpacity}
                rotation={commonRotation}
                draggable={interactive}
                onClick={interactive ? selectEl : undefined}
                onTap={interactive ? selectEl : undefined}
                onDragEnd={(e) =>
                  updateEl({
                    x: e.target.x() - el.width / 2,
                    y: e.target.y() - el.height / 2,
                  })
                }
                onTransformEnd={(e) => {
                  const node = e.target
                  const scaleFactor = Math.max(node.scaleX(), node.scaleY())
                  node.scaleX(1)
                  node.scaleY(1)
                  const nextSize = Math.max(30, Math.min(el.width, el.height) * scaleFactor)
                  updateEl({
                    x: node.x() - nextSize / 2,
                    y: node.y() - nextSize / 2,
                    width: nextSize,
                    height: nextSize,
                    rotation: node.rotation(),
                  })
                }}
              />
            )
          }

          if (el.type === 'arrow') {
            return (
              <Arrow
                key={el.id}
                id={el.id}
                x={el.x}
                y={el.y + el.height / 2}
                points={[0, 0, el.width, 0]}
                pointerLength={18}
                pointerWidth={16}
                fill={el.fill ?? theme.accent}
                stroke={el.stroke ?? el.fill ?? theme.accent}
                strokeWidth={el.strokeWidth ?? 6}
                hitStrokeWidth={18}
                opacity={commonOpacity}
                rotation={commonRotation}
                draggable={interactive}
                onClick={interactive ? selectEl : undefined}
                onTap={interactive ? selectEl : undefined}
                onDragEnd={(e) =>
                  updateEl({
                    x: e.target.x(),
                    y: e.target.y() - el.height / 2,
                  })
                }
                onTransformEnd={(e) => {
                  const node = e.target
                  const scaleX = node.scaleX()
                  node.scaleX(1)
                  node.scaleY(1)
                  updateEl({
                    x: node.x(),
                    y: node.y() - el.height / 2,
                    width: Math.max(40, el.width * scaleX),
                    rotation: node.rotation(),
                  })
                }}
              />
            )
          }

          if (el.type === 'line') {
            return (
              <Line
                key={el.id}
                id={el.id}
                x={el.x}
                y={el.y + el.height / 2}
                points={[0, 0, el.width, 0]}
                stroke={el.stroke ?? theme.foreground}
                strokeWidth={el.strokeWidth ?? 4}
                hitStrokeWidth={18}
                opacity={commonOpacity}
                rotation={commonRotation}
                draggable={interactive}
                onClick={interactive ? selectEl : undefined}
                onTap={interactive ? selectEl : undefined}
                onDragEnd={(e) =>
                  updateEl({
                    x: e.target.x(),
                    y: e.target.y() - el.height / 2,
                  })
                }
                onTransformEnd={(e) => {
                  const node = e.target
                  const scaleX = node.scaleX()
                  node.scaleX(1)
                  node.scaleY(1)
                  updateEl({
                    x: node.x(),
                    y: node.y() - el.height / 2,
                    width: Math.max(40, el.width * scaleX),
                    rotation: node.rotation(),
                  })
                }}
              />
            )
          }

          if (el.type === 'image') {
            return (
              <UrlKonvaImage
                key={el.id}
                element={el}
                interactive={interactive}
                onSelect={selectEl}
                onChange={updateEl}
              />
            )
          }

          if (el.type === 'table' && el.tableData) {
            const rows = el.tableData.rows
            const rowCount = Math.max(1, rows.length)
            const colCount = Math.max(1, rows[0]?.length ?? 1)
            const cellW = el.width / colCount
            const cellH = el.height / rowCount
            const headerBg = el.tableData.headerBg ?? theme.accent
            const borderColor = el.tableData.borderColor ?? theme.muted
            const textColor = el.tableData.textColor ?? theme.foreground

            return (
              <Group
                key={el.id}
                id={el.id}
                x={el.x}
                y={el.y}
                width={el.width}
                height={el.height}
                opacity={commonOpacity}
                rotation={commonRotation}
                draggable={interactive}
                onClick={interactive ? selectEl : undefined}
                onTap={interactive ? selectEl : undefined}
                onDragEnd={(e) => updateEl({ x: e.target.x(), y: e.target.y() })}
                onTransformEnd={(e) => {
                  const node = e.target
                  const scaleX = node.scaleX()
                  const scaleY = node.scaleY()
                  node.scaleX(1)
                  node.scaleY(1)
                  updateEl({
                    x: node.x(),
                    y: node.y(),
                    width: Math.max(140, el.width * scaleX),
                    height: Math.max(60, el.height * scaleY),
                    rotation: node.rotation(),
                  })
                }}
              >
                {rows.map((row, rIdx) =>
                  row.map((cell, cIdx) => (
                    <Group key={`${rIdx}-${cIdx}`} x={cIdx * cellW} y={rIdx * cellH}>
                      <Rect
                        x={0}
                        y={0}
                        width={cellW}
                        height={cellH}
                        fill={rIdx === 0 ? headerBg : slideBackground}
                        stroke={borderColor}
                        strokeWidth={1}
                      />
                      <Text
                        x={6}
                        y={8}
                        width={Math.max(10, cellW - 12)}
                        height={Math.max(10, cellH - 12)}
                        text={cell}
                        fontSize={14}
                        fontStyle={rIdx === 0 ? 'bold' : 'normal'}
                        fill={rIdx === 0 ? '#ffffff' : textColor}
                        ellipsis
                      />
                    </Group>
                  )),
                )}
              </Group>
            )
          }

          return null
        })}

        {interactive && transformerRef && (
          <Transformer
            ref={transformerRef}
            rotateEnabled
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 20 || newBox.height < 12) return oldBox
              return newBox
            }}
          />
        )}
      </Layer>
    </Stage>
  )
}
