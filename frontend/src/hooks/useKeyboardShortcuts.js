import { useEffect } from 'react';

/**
 * Registers peaceful chanting keyboard shortcuts while ignoring events fired
 * inside inputs, textareas, selects, or repeated key holds (prevents double counting).
 */
export function useKeyboardShortcuts(handlers, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;

    const onKeyDown = (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        event.target?.isContentEditable
      ) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        // Still allow Ctrl+Z / Cmd+Z for undo when active
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z' && !event.repeat) {
          event.preventDefault();
          handlers.onUndo?.();
        }
        return;
      }

      if (event.repeat) return;

      const key = event.key.toLowerCase();
      if (key === ' ' || key === 'enter' || key === 'arrowright' || key === 'arrowup') {
        // Allow native activation when a button/link has focus for Enter/Space
        if ((key === ' ' || key === 'enter') && (tag === 'button' || tag === 'a')) {
          return;
        }
        event.preventDefault();
        handlers.onCount?.();
      } else if (key === 'z' || key === 'backspace' || key === 'arrowleft') {
        event.preventDefault();
        handlers.onUndo?.();
      } else if (key === 'p') {
        event.preventDefault();
        handlers.onTogglePause?.();
      } else if (key === 'f') {
        event.preventDefault();
        handlers.onToggleFullscreen?.();
      } else if (key === 'r') {
        event.preventDefault();
        handlers.onRequestReset?.();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers, enabled]);
}
