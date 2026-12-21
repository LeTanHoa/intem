export const mmToPx = (mm, dpi) => (Number(mm) || 0) * dpi / 25.4
export const pxToMm = (px, dpi) => (Number(px) || 0) * 25.4 / dpi
export const clamp = (value, min, max) => Math.min(Math.max(value, min), max)
