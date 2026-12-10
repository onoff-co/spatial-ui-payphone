export const motionEvent = 'payphone:motion-change'
export const prefersLessMotion = () =>
  document.documentElement.dataset.motion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

