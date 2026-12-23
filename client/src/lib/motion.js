// The motion tokens in the shape Motion (formerly Framer Motion) takes, for when that library is added.
// styles.css holds the CSS twins; client/test/theme.test.js fails if the two differ.
export const EASE_OUT = [0.22, 1, 0.36, 1];
export const DURATION = { hover: 0.16, enter: 0.22, exit: 0.14 }; // seconds
export const SPRING = { type: 'spring', stiffness: 420, damping: 32 }; // the sliding active indicator
export const PRESS_SCALE = 0.97;

// For a <dialog> opened or closed by `event`: never animate what the keyboard started (Ctrl+K, Enter and keyboard
// "clicks" all have event.detail 0). The CSS drops the transition while data-instant is set.
export const setMotion = (dialog, event) => dialog.toggleAttribute('data-instant', event.detail === 0);
