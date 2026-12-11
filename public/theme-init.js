/*
 * Aplica el tema antes del primer pintado para evitar el destello.
 * Debe coincidir con PREFERENCES_STORAGE_KEY y resolveTheme() de
 * src/shared/preferences/preferences.ts.
 *
 * Vive en /public para que la CSP del frontend pueda usar `script-src 'self'`
 * sin permitir scripts inline.
 */
;(function () {
  try {
    var theme = 'system'
    var raw = window.localStorage.getItem('alurageek_prefs')
    if (raw) {
      var prefs = JSON.parse(raw)
      if (
        prefs &&
        (prefs.theme === 'light' ||
          prefs.theme === 'dark' ||
          prefs.theme === 'system')
      ) {
        theme = prefs.theme
      }
    }
    if (theme === 'system') {
      theme =
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark'
    }
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
  } catch {
    document.documentElement.dataset.theme = 'dark'
    document.documentElement.style.colorScheme = 'dark'
  }
})()
