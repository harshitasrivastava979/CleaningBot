// Ensure global is defined for libs that expect Node globals in browser builds
if (typeof window !== 'undefined') {
  if (typeof window.global === 'undefined') {
    window.global = window
  }
  if (typeof window.process === 'undefined') {
    window.process = { env: {} }
  }
  if (typeof window.Buffer === 'undefined') {
    // Avoid importing buffer polyfill to keep bundle small; most libs only check its existence.
    window.Buffer = function () {}
  }
}


