import { type RefObject, useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter((el) => !el.closest('[aria-hidden="true"], [inert]'));
}

interface UseFocusTrapOptions {
  isOpen: boolean;
  containerRef: RefObject<HTMLElement | null>;
  initialFocusRef?: RefObject<HTMLElement | null>;
  onClose?: () => void;
}

export function useFocusTrap({
  isOpen,
  containerRef,
  initialFocusRef,
  onClose,
}: UseFocusTrapOptions) {
  const openerRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      wasOpenRef.current = true;
      openerRef.current = document.activeElement as HTMLElement | null;
      const timerId = window.setTimeout(() => {
        if (initialFocusRef?.current) {
          initialFocusRef.current.focus();
        } else {
          const [firstFocusable] = getFocusableElements(containerRef.current);
          firstFocusable?.focus();
        }
      }, 0);
      return () => window.clearTimeout(timerId);
    }

    if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      openerRef.current?.focus();
      openerRef.current = null;
    }
  }, [isOpen, initialFocusRef, containerRef]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (onCloseRef.current) {
          event.preventDefault();
          onCloseRef.current();
        }
        return;
      }

      if (event.key !== "Tab") return;

      // Move focus ourselves on every Tab, rather than only wrapping at the
      // ends: Safari's Tab skips links by default, so from a button it would
      // jump straight past the trap's last element and out of the dialog.
      event.preventDefault();
      const focusableElements = getFocusableElements(containerRef.current);
      const count = focusableElements.length;
      if (count === 0) return;

      const active = document.activeElement;
      const current =
        active instanceof HTMLElement ? focusableElements.indexOf(active) : -1;
      const step = event.shiftKey ? -1 : 1;
      const next =
        current === -1
          ? event.shiftKey
            ? count - 1
            : 0
          : (current + step + count) % count;
      focusableElements[next]?.focus();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, containerRef]);
}
