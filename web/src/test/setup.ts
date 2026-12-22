import '@testing-library/jest-dom/vitest'

afterEach(() => {
  vi.unstubAllGlobals()
  window.localStorage.clear()
  window.sessionStorage.clear()
  window.location.hash = ''
})
