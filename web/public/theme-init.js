// Runs before the app as a plain script,
// so the first paint already has the right theme. It mirrors
// src/theme/ThemeProvider.tsx: the saved choice, otherwise the OS setting.
;(function () {
  var theme = 'light'
  try {
    var saved = window.localStorage.getItem('cartly.theme')
    if (saved === 'light' || saved === 'dark') theme = saved
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) theme = 'dark'
  } catch (e) {
    // Storage blocked: keep light.
  }
  document.documentElement.setAttribute('data-theme', theme)
  document.documentElement.style.colorScheme = theme
})()
