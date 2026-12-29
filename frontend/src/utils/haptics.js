export function isVibrationSupported() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function vibratePattern(pattern, enabled = true) {
  if (!enabled || !isVibrationSupported()) return false;
  try {
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

export const haptics = {
  bead(enabled) {
    return vibratePattern(14, enabled);
  },
  undo(enabled) {
    return vibratePattern([8, 24, 8], enabled);
  },
  malaComplete(enabled) {
    return vibratePattern([40, 60, 40, 60, 90], enabled);
  },
  goalComplete(enabled) {
    return vibratePattern([30, 50, 70], enabled);
  },
};
