import React, { useState, useRef, useEffect, useSyncExternalStore } from "react";

interface DesktopIconProps {
  id: string;
  label: string;
  iconSrc: string;
  defaultX: number;
  defaultY: number;
  onDoubleClick: () => void;
}

const iconListeners = new Set<() => void>();

function subscribeIconStorage(onStoreChange: () => void) {
  iconListeners.add(onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    iconListeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function DesktopIcon({ id, label, iconSrc, defaultX, defaultY, onDoubleClick }: DesktopIconProps) {
  const defaultSnapshot = JSON.stringify({ x: defaultX, y: defaultY });
  const savedRaw = useSyncExternalStore(
    subscribeIconStorage,
    () => localStorage.getItem(`icon_pos_${id}`) ?? defaultSnapshot,
    () => defaultSnapshot,
  );
  const savedPosition = React.useMemo<{ x: number; y: number }>(() => {
    try {
      return JSON.parse(savedRaw) as { x: number; y: number };
    } catch {
      return { x: defaultX, y: defaultY };
    }
  }, [savedRaw, defaultX, defaultY]);

  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
  const [isSelected, setIsSelected] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const isDragging = dragPosition !== null;
  const dragPositionRef = useRef<{ x: number; y: number } | null>(null);
  const iconRef = useRef<HTMLDivElement>(null);
  const position = dragPosition ?? savedPosition;

  useEffect(() => {
    if (!isDragging) return;

    document.body.style.userSelect = "none";

    const handlePointerMove = (e: PointerEvent) => {
      const next = {
        x: Math.max(0, e.clientX - dragOffset.x),
        y: Math.max(0, e.clientY - dragOffset.y),
      };
      dragPositionRef.current = next;
      setDragPosition(next);
    };

    const handlePointerUp = () => {
      if (dragPositionRef.current) {
        localStorage.setItem(`icon_pos_${id}`, JSON.stringify(dragPositionRef.current));
      }
      dragPositionRef.current = null;
      setDragPosition(null);
      for (const listener of iconListeners) listener();
    };

    document.addEventListener("pointermove", handlePointerMove);
    document.addEventListener("pointerup", handlePointerUp);
    document.addEventListener("pointercancel", handlePointerUp);
    return () => {
      document.body.style.userSelect = "";
      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isDragging, dragOffset, id]);

  useEffect(() => {
    if (!isSelected) return;
    const handleClickOutside = (e: PointerEvent) => {
      if (iconRef.current && !iconRef.current.contains(e.target as Node)) {
        setIsSelected(false);
      }
    };
    document.addEventListener("pointerdown", handleClickOutside);
    return () => document.removeEventListener("pointerdown", handleClickOutside);
  }, [isSelected]);

  return (
    <div
      ref={iconRef}
      className="absolute flex flex-col items-center gap-1 cursor-pointer touch-none"
      style={{
        left: position.x,
        top: position.y,
        width: "64px",
      }}
      onPointerDown={(e) => {
        setIsSelected(true);
        const rect = iconRef.current!.getBoundingClientRect();
        setDragOffset({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        dragPositionRef.current = position;
        setDragPosition(position);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onDoubleClick();
      }}
    >
      <div
        className={`size-16 p-1.5 flex items-center justify-center ${isSelected ? "bg-win98-blue/30" : ""}`}
        style={{ imageRendering: "pixelated" }}
      >
        <img
          src={iconSrc}
          alt={label}
          className="w-full h-full object-contain pointer-events-none [filter:drop-shadow(2px_2px_0px_rgba(0,0,0,0.5))]"
        />
      </div>
      <span
        className={`text-center px-1 text-[11px] font-mono leading-tight wrap-break-word ${isSelected ? "bg-win98-blue text-white dotted-focus" : "text-white [text-shadow:1px_1px_0_#000,-1px_-1px_0_#000,1px_-1px_0_#000,-1px_1px_0_#000]"}`}
      >
        {label}
      </span>
    </div>
  );
}
