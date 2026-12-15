"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal } from "lucide-react";

const MENU_WIDTH = 144; // matches w-36

/**
 * A row action ("..." overflow) menu whose dropdown is rendered in a portal to
 * document.body. This escapes any `overflow-hidden` / transformed ancestor (e.g.
 * dnd-kit sortable cards) that would otherwise clip the menu — see BT-341.
 *
 * `children` receives a `close` callback so each menu item can dismiss the menu
 * after its action runs.
 */
export function RowActionsMenu({
  children,
  buttonClassName,
  ariaLabel = "Open actions menu",
}: {
  children: (close: () => void) => React.ReactNode;
  buttonClassName?: string;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const place = () => {
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuHeight = menuRef.current?.offsetHeight ?? 120;
    let top = rect.bottom + 4;
    // Flip above the trigger if it would overflow the viewport bottom.
    if (top + menuHeight > window.innerHeight - 8) {
      top = Math.max(8, rect.top - menuHeight - 4);
    }
    let left = rect.right - MENU_WIDTH;
    if (left < 8) left = 8;
    setCoords({ top, left });
  };

  // Position once the menu mounts (so we can measure its real height), then keep
  // it pinned to the trigger on scroll/resize.
  useLayoutEffect(() => {
    if (!open) return;
    place();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const reposition = () => place();
    const onPointerDown = (e: MouseEvent) => {
      if (btnRef.current?.contains(e.target as Node)) return;
      if (menuRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        className={buttonClassName}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            style={{ position: "fixed", top: coords.top, left: coords.left, width: MENU_WIDTH }}
            className="z-50 rounded-lg border border-stone-200 bg-white py-1 shadow-lg dark:border-stone-700 dark:bg-stone-900"
          >
            {children(() => setOpen(false))}
          </div>,
          document.body
        )}
    </>
  );
}
