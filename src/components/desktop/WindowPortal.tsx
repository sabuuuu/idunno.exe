import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useWindowManager, WindowState } from "./useWindowManager";

interface WindowPortalProps {
  id: string;
  title: string;
  componentType: WindowState["componentType"];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  props?: Record<string, unknown>;
  children: React.ReactNode;
}

export function WindowPortal({ id, title, componentType, x = 50, y = 50, width = 400, height = 300, props, children }: WindowPortalProps) {
  const { openWindow, closeWindow } = useWindowManager();
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const configRef = useRef({ title, componentType, x, y, width, height, props });

  useEffect(() => {
    const config = configRef.current;
    openWindow({ id, ...config });

    let frameId = 0;
    const resolveContainer = () => {
      const el = document.getElementById(`window-content-${id}`);
      if (el) {
        setContainer(el);
      } else {
        frameId = requestAnimationFrame(resolveContainer);
      }
    };
    frameId = requestAnimationFrame(resolveContainer);

    return () => {
      cancelAnimationFrame(frameId);
      setContainer(null);
      closeWindow(id);
    };
  }, [id, openWindow, closeWindow]);

  if (!container) return null;

  return createPortal(children, container);
}
