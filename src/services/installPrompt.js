let deferredPrompt = null
const listeners = new Set()

export function listenForInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event
    listeners.forEach((listener) => listener(deferredPrompt))
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    listeners.forEach((listener) => listener(null))
  })
}

export function subscribeToInstallPrompt(listener) {
  listeners.add(listener)
  listener(deferredPrompt)

  return () => listeners.delete(listener)
}

export function clearInstallPrompt(prompt) {
  if (deferredPrompt === prompt) {
    deferredPrompt = null
    listeners.forEach((listener) => listener(null))
  }
}
