'use client';

import Image from 'next/image';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

interface ImagePositionPickerProps {
  src: string;
  x: number;
  y: number;
  alt: string;
  onChange: (x: number, y: number) => void;
  aspectRatio?: number;
  previewCaption?: string;
}

interface DragState {
  pointerId: number;
  lastX: number;
  lastY: number;
  overflowX: number;
  overflowY: number;
  positionX: number;
  positionY: number;
}

const clampPosition = (value: number) => Math.round(Math.min(100, Math.max(0, value)));

export function ImagePositionPicker({
  src,
  x,
  y,
  alt,
  onChange,
  aspectRatio = 2.5,
  previewCaption = 'Memory title',
}: ImagePositionPickerProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!dimensions || !frameRef.current) return;
    event.preventDefault();

    const frame = frameRef.current.getBoundingClientRect();
    const scale = Math.max(frame.width / dimensions.width, frame.height / dimensions.height);
    const overflowX = Math.max(0, dimensions.width * scale - frame.width);
    const overflowY = Math.max(0, dimensions.height * scale - frame.height);

    dragRef.current = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      overflowX,
      overflowY,
      positionX: x,
      positionY: y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const nextX = clampPosition(drag.positionX - (drag.overflowX ? (event.clientX - drag.lastX) / drag.overflowX * 100 : 0));
    const nextY = clampPosition(drag.positionY - (drag.overflowY ? (event.clientY - drag.lastY) / drag.overflowY * 100 : 0));

    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.positionX = nextX;
    drag.positionY = nextY;
    onChange(nextX, nextY);
  };

  const stopDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  };

  const nudgeWithKeyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 1;
    let nextX = x;
    let nextY = y;
    if (event.key === 'ArrowLeft') nextX -= step;
    else if (event.key === 'ArrowRight') nextX += step;
    else if (event.key === 'ArrowUp') nextY -= step;
    else if (event.key === 'ArrowDown') nextY += step;
    else if (event.key === 'Home') {
      nextX = 50;
      nextY = 50;
    } else return;

    event.preventDefault();
    onChange(clampPosition(nextX), clampPosition(nextY));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-ink/70 text-xs font-display uppercase tracking-wider">Position photo in frame</p>
        <button
          type="button"
          onClick={() => onChange(50, 50)}
          className="text-xs text-ballpoint underline underline-offset-2 hover:text-stamp"
        >
          Reset position
        </button>
      </div>
      <div
        ref={frameRef}
        role="group"
        tabIndex={0}
        aria-label="Photo framing. Drag the photo to reposition it. Use arrow keys to nudge it, or Home to reset."
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onLostPointerCapture={stopDrag}
        onKeyDown={nudgeWithKeyboard}
        style={{ aspectRatio }}
        className="relative w-full touch-none select-none overflow-hidden border-2 border-ink bg-paper-white cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ballpoint"
      >
        <Image
          src={src}
          alt={alt}
          fill
          draggable={false}
          onLoad={(event) => {
            setDimensions({
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            });
          }}
          style={{ objectPosition: `${x}% ${y}%` }}
          className="pointer-events-none object-cover"
          sizes="(max-width: 768px) 100vw, 700px"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
        {previewCaption && (
          <p className="pointer-events-none absolute bottom-3 left-4 text-sm font-display uppercase text-paper-white">
            {previewCaption}
          </p>
        )}
      </div>
      <p className="text-xs text-ink/45">Drag the photo until the subject sits where you want in the frame. Use arrow keys for fine adjustments.</p>
    </div>
  );
}
