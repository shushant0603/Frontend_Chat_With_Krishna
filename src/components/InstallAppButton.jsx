import { useEffect, useState } from 'react'
import { clearInstallPrompt, subscribeToInstallPrompt } from '../services/installPrompt'

const INSTALLED_DISPLAY_MODES = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay']

function isInstalledAppWindow() {
  return navigator.standalone === true || INSTALLED_DISPLAY_MODES.some(
    (mode) => window.matchMedia(`(display-mode: ${mode})`).matches,
  )
}

function installInstructions() {
  const userAgent = navigator.userAgent
  const isMac = /Macintosh|Mac OS X/.test(userAgent)
  const isSafari = /Safari/.test(userAgent) && !/Chrome|Chromium|CriOS|Edg/.test(userAgent)

  if (isMac && isSafari) {
    return 'In Safari, select Share → Add to Dock to add Krishna to your desktop.'
  }
  if (/iPhone|iPad|iPod/.test(userAgent) && isSafari) {
    return 'In Safari, tap Share → Add to Home Screen to add Krishna.'
  }
  return 'Open your browser menu and choose Save and share → Create shortcut / Install page as app.'
}

export default function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState(null)
  const [installed, setInstalled] = useState(isInstalledAppWindow)
  const [showInstructions, setShowInstructions] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => {
    const unsubscribe = subscribeToInstallPrompt((prompt) => {
      setInstallPrompt(prompt)
      if (prompt) setInstalled(false)
    })
    const displayModes = INSTALLED_DISPLAY_MODES.map((mode) => window.matchMedia(`(display-mode: ${mode})`))
    const updateInstalled = () => setInstalled(isInstalledAppWindow())
    const markInstalled = () => setInstalled(true)

    displayModes.forEach((displayMode) => displayMode.addEventListener('change', updateInstalled))
    window.addEventListener('appinstalled', markInstalled)

    return () => {
      unsubscribe()
      displayModes.forEach((displayMode) => displayMode.removeEventListener('change', updateInstalled))
      window.removeEventListener('appinstalled', markInstalled)
    }
  }, [])

  if (installed) return null

  const handleClick = async () => {
    if (!installPrompt) {
      setShowInstructions((visible) => !visible)
      setStatus('')
      return
    }

    try {
      await installPrompt.prompt()
      const { outcome } = await installPrompt.userChoice
      clearInstallPrompt(installPrompt)
      if (outcome === 'accepted') {
        setInstalled(true)
      }
      setStatus(outcome === 'accepted' ? 'Shortcut added.' : 'Shortcut prompt dismissed.')
    } catch (error) {
      setStatus('Could not open the shortcut prompt. Use your browser menu to add to desktop.')
      setShowInstructions(true)
      console.error('Unable to show the app install prompt:', error)
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleClick}
        aria-expanded={showInstructions}
        aria-haspopup="dialog"
        aria-label="Add to Desktop"
        title="Add to Desktop"
        className="flex items-center gap-1.5 sm:gap-2 rounded-full border border-[#d5b278] bg-[#fffdf7]/95 px-2.5 py-2 text-xs sm:text-sm font-semibold text-[#6d4923] shadow-md transition hover:-translate-y-0.5 hover:bg-[#f6ead3] sm:px-4 sm:py-3 whitespace-nowrap"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0">
          <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 14.5v-9Z" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9 20h6M12 16v4M12 7.5v4.5m0 0 2-2m-2 2-2-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="hidden sm:inline">Add to Desktop</span>
        <span className="sm:hidden">Desktop</span>
      </button>
      {showInstructions && (
        <div
          role="dialog"
          aria-label="Add Krishna to Desktop"
          className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-[#d5b278] bg-[#fffdf8] p-4 text-left text-sm text-[#4a321b] shadow-xl"
        >
          <p className="font-semibold text-[#3d2511] mb-1">Add to Desktop</p>
          <p>{installInstructions()}</p>
          <button
            type="button"
            className="mt-3 font-semibold text-[#9d4d16] underline underline-offset-2"
            onClick={() => setShowInstructions(false)}
          >
            Got it
          </button>
        </div>
      )}
      {status && <span role="status" className="sr-only">{status}</span>}
    </div>
  )
}
