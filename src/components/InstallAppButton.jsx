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
    return 'In Safari, select Share → Add to Dock to install Krishna.'
  }
  if (/iPhone|iPad|iPod/.test(userAgent) && isSafari) {
    return 'In Safari, tap Share → Add to Home Screen to install Krishna.'
  }
  return 'Open your browser menu and choose Install app or Add to Home Screen.'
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
      setStatus(outcome === 'accepted' ? 'Installation started.' : 'Install was dismissed.')
    } catch (error) {
      setStatus('The install prompt could not be opened. Use your browser menu to install.')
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
        className="flex items-center gap-2 rounded-full bg-amber-900 px-3 py-2 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-800 sm:px-4 sm:py-3"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
          <path d="M10 2.5v9m0 0 3.5-3.5M10 11.5 6.5 8M3.5 13v3.5h13V13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>Install</span>
      </button>
      {showInstructions && (
        <div
          role="dialog"
          aria-label="How to install Krishna"
          className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-amber-100 bg-white p-4 text-left text-sm text-gray-700 shadow-xl"
        >
          <p>{installInstructions()}</p>
          <button
            type="button"
            className="mt-3 font-semibold text-amber-900 underline underline-offset-2"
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
