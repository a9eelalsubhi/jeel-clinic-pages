// Apply before the first paint. Only the display preference is stored in the browser.
window.clinicTheme = (() => {
  const system = matchMedia('(prefers-color-scheme: dark)')
  const key = 'jeel-clinic.theme'
  const valid = value => ['light', 'dark'].includes(value) ? value : 'system'
  let preference = 'system'
  try { preference = valid(localStorage.getItem(key)) } catch {}
  function apply() {
    const dark = preference === 'system' ? system.matches : preference === 'dark'
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelectorAll('[data-act="theme"]').forEach(button => {
      const label = dark ? 'الوضع الفاتح' : 'الوضع الليلي'
      button.setAttribute('aria-label', label)
      button.title = label
    })
    const select = document.querySelector('#appearance')
    if (select) select.value = preference
  }
  system.addEventListener('change', apply)
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      preference = valid(event.newValue)
      apply()
    }
  })
  apply()
  return {
    get preference() { return preference },
    get dark() { return document.documentElement.dataset.theme === 'dark' },
    set(value) {
      preference = valid(value)
      try { localStorage.setItem(key, preference) } catch {}
      apply()
    }
  }
})()
