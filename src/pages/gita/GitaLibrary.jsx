import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiUrl } from '../../config/api'
import './gita.css'

const chapterNames = [
  'अर्जुनविषादयोग', 'सांख्ययोग', 'कर्मयोग', 'ज्ञानकर्मसंन्यासयोग',
  'कर्मसंन्यासयोग', 'ध्यानयोग', 'ज्ञानविज्ञानयोग', 'अक्षरब्रह्मयोग',
  'राजविद्याराजगुह्ययोग', 'विभूतियोग', 'विश्वरूपदर्शनयोग', 'भक्तियोग',
  'क्षेत्रक्षेत्रज्ञविभागयोग', 'गुणत्रयविभागयोग', 'पुरुषोत्तमयोग',
  'दैवासुरसम्पद्विभागयोग', 'श्रद्धात्रयविभागयोग', 'मोक्षसंन्यासयोग',
]

const chapterSubtitlesHi = [
  'सैन्य निरीक्षण और अर्जुन का विषाद',
  'आत्मा की अमरता और कर्मयोग का उपदेश',
  'निष्काम कर्म और कर्तव्य पालन का मार्ग',
  'दिव्य ज्ञान और कर्म संन्यास का समन्वय',
  'कर्म और संन्यास की एकता',
  'आत्मसंयम और ध्यान साधना की विधि',
  'परमात्मा का ज्ञान और अनुभव',
  'अक्षर ब्रह्म और मोक्ष का स्वरूप',
  'राजविद्या — भक्ति का परम रहस्य',
  'भगवान की दिव्य विभूतियों का वर्णन',
  'विराट विश्वरूप का अद्भुत दर्शन',
  'भक्तियोग और भक्त के दिव्य गुण',
  'क्षेत्र और क्षेत्रज्ञ का विवेक ज्ञान',
  'सत्त्व, रजस् और तमस् — तीन गुणों का ज्ञान',
  'परम पुरुषोत्तम का स्वरूप',
  'दैवी और आसुरी स्वभाव का भेद',
  'श्रद्धा के तीन प्रकार और आचरण',
  'सम्पूर्ण गीता का सार और मोक्ष उपदेश',
]

const KEY_SHLOKA_IDS = new Set([
  'BG1.1', 'BG2.14', 'BG2.20', 'BG2.47', 'BG2.48', 'BG2.62',
  'BG3.19', 'BG3.21', 'BG3.35', 'BG4.7', 'BG4.8', 'BG4.18',
  'BG5.10', 'BG6.5', 'BG6.26', 'BG7.7', 'BG8.6', 'BG9.22',
  'BG9.26', 'BG10.20', 'BG11.32', 'BG12.13', 'BG13.2', 'BG14.26',
  'BG15.15', 'BG16.21', 'BG17.3', 'BG18.46', 'BG18.66', 'BG18.78',
])

const ILLUSTRATED_CHAPTERS = new Set([1, 2, 3, 4, 5, 6, 7, 8, 11, 12])

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९']

const toDevanagariDigits = (value) =>
  String(value).replace(/\d/g, (digit) => DEVANAGARI_DIGITS[Number(digit)])

const extractSpeaker = (shlokaText = '') => {
  const firstLine = shlokaText.split('\n')[0]?.trim() || ''
  if (firstLine.includes('उवाच')) {
    return firstLine.replace(/[|।॥\s]+$/u, '').trim()
  }
  return ''
}

const cleanMeaningText = (text = '') =>
  text.replace(/^\s*।{1,2}\s*[\d०-९.\-–]+\s*।{1,2}\s*/u, '').trim()

const FAVORITES_STORAGE_KEY = 'krishna-gita-favorites-v1'

function GitaLibrary() {
  const navigate = useNavigate()
  const [verses, setVerses] = useState([])
  const [storyChapters, setStoryChapters] = useState([])
  const [chapter, setChapter] = useState('1')
  const [showAllChapters, setShowAllChapters] = useState(false)
  const [activeTab, setActiveTab] = useState('all') // all | range1 | range2 | range3 | key | favorites | story
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [language, setLanguage] = useState('hi')
  const [loadError, setLoadError] = useState(false)
  const [expandedWordNoteId, setExpandedWordNoteId] = useState(null)
  const [shareStatus, setShareStatus] = useState('')
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [speakingVerseId, setSpeakingVerseId] = useState(null)
  const [loadingVerseId, setLoadingVerseId] = useState(null)
  const [audioPlayer, setAudioPlayer] = useState(null)
  const audioRef = useRef(null)
  const musicRef = useRef(null)
  const librarySectionRef = useRef(null)
  const searchInputRef = useRef(null)

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites))
    } catch {
      // Ignore storage errors if private mode restricts localStorage.
    }
  }, [favorites])

  useEffect(() => () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    if (audioRef.current) {
      audioRef.current.pause()
      URL.revokeObjectURL(audioRef.current.src)
    }
    musicRef.current?.pause()
  }, [])

  useEffect(() => {
    fetch('/data/gita.json')
      .then((response) => {
        if (!response.ok) throw new Error('Unable to load Gita verses')
        return response.json()
      })
      .then(setVerses)
      .catch(() => setLoadError(true))

    fetch('/data/gita_story_bunches.json')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (data?.chapters) setStoryChapters(data.chapters)
      })
      .catch(() => {})
  }, [])

  const stopAudio = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    if (audioRef.current) {
      audioRef.current.pause()
      URL.revokeObjectURL(audioRef.current.src)
      audioRef.current = null
    }
    musicRef.current?.pause()
    setAudioPlayer(null)
    setSpeakingVerseId(null)
  }

  const toggleVerseAudio = (verse, event) => {
    if (event) event.stopPropagation()
    if (!verse || loadingVerseId) return

    if (speakingVerseId === verse.ID && audioPlayer) {
      stopAudio()
      return
    }

    stopAudio()
    setLoadingVerseId(verse.ID)

    const spokenShloka = verse.Shloka
      .replace(/\s*\|\|[^|]*\|\|\s*$/u, '')
      .replace(/(उवाच)\s*\|/u, '$1।')
      .replace(/[|॥]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    const spokenMeaning = cleanMeaningText(verse.HinMeaning || '')
    const speechText = spokenMeaning
      ? `${spokenShloka} । अब इस श्लोक का अर्थ सुनिए। ${spokenMeaning}`
      : spokenShloka

    fetch(apiUrl('/tts'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: speechText,
        rate: '-12%',
        pitch: '-4Hz',
      }),
    })
      .then((response) => {
        if (!response.ok) throw new Error('Audio generation failed')
        return response.blob()
      })
      .then((audioBlob) => {
        const player = new Audio(URL.createObjectURL(audioBlob))
        audioRef.current = player
        setAudioPlayer(player)
        player.onended = () => {
          musicRef.current?.pause()
          URL.revokeObjectURL(player.src)
          setAudioPlayer(null)
          audioRef.current = null
          setSpeakingVerseId(null)
        }
        player.onerror = () => {
          musicRef.current?.pause()
          URL.revokeObjectURL(player.src)
          setAudioPlayer(null)
          audioRef.current = null
          setSpeakingVerseId(null)
        }
        return player.play().then(async () => {
          setSpeakingVerseId(verse.ID)
          const music = musicRef.current
          if (music) {
            music.volume = 0.08
            music.currentTime = 0
            await music.play().catch(() => {})
          }
        })
      })
      .catch(() => {
        stopAudio()
        window.alert('श्लोक की आवाज़ नहीं चल पाई। जाँचें कि backend चालू है।')
      })
      .finally(() => setLoadingVerseId(null))
  }

  const toggleFavorite = (verseId, event) => {
    if (event) event.stopPropagation()
    setFavorites((prev) => (
      prev.includes(verseId) ? prev.filter((id) => id !== verseId) : [...prev, verseId]
    ))
  }

  const handleShareVerse = async (verse, event) => {
    if (event) event.stopPropagation()
    const meaning = language === 'hi' ? cleanMeaningText(verse.HinMeaning) : (verse.EngMeaning || '')
    const shareText = `श्रीमद्भगवद्गीता (${verse.Chapter}.${verse.Verse})\n\n${verse.Shloka}\n\n${meaning}`

    try {
      if (navigator.share) {
        await navigator.share({ title: `गीता अध्याय ${verse.Chapter} श्लोक ${verse.Verse}`, text: shareText })
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText)
        setShareStatus(verse.ID)
        setTimeout(() => setShareStatus(''), 2000)
      }
    } catch {
      // User cancelled native share sheet.
    }
  }

  const askKrishnaAboutVerse = (verse, event) => {
    if (event) event.stopPropagation()
    const prefill = verse
      ? `अध्याय ${verse.Chapter} श्लोक ${verse.Verse} ("${verse.Shloka.split('\n')[0]}") का जीवन में क्या संदेश है?`
      : ''
    navigate('/chat', { state: prefill ? { prefill } : undefined })
  }

  const chapters = useMemo(() => [...new Set(verses.map((verse) => verse.Chapter))], [verses])

  const chapterCounts = useMemo(() => {
    const counts = {}
    verses.forEach((verse) => {
      counts[verse.Chapter] = (counts[verse.Chapter] || 0) + 1
    })
    return counts
  }, [verses])

  const chapterBaseVerses = useMemo(() => {
    if (chapter === 'all' || query.trim()) return verses
    return verses.filter((verse) => verse.Chapter === chapter)
  }, [verses, chapter, query])

  const filteredVerses = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    const compactMatch = normalizedQuery.match(/^(\d+)[.:](\d+)$/)

    return chapterBaseVerses.filter((verse) => {
      if (normalizedQuery) {
        if (compactMatch) {
          const [, chNum, vNum] = compactMatch
          if (verse.Chapter !== chNum || verse.Verse !== vNum) return false
        } else {
          const chName = chapterNames[Number(verse.Chapter) - 1] || ''
          const matchesQuery = [
            verse.Shloka,
            verse.Transliteration,
            verse.HinMeaning,
            verse.EngMeaning,
            verse.WordMeaning,
            verse.ID,
            chName,
            `अध्याय ${verse.Chapter}`,
            `श्लोक ${verse.Verse}`,
          ].some((value) => value?.toLocaleLowerCase().includes(normalizedQuery))
          if (!matchesQuery) return false
        }
      }

      const verseNum = Number(verse.Verse)
      if (activeTab === 'range1') return verseNum >= 1 && verseNum <= 10
      if (activeTab === 'range2') return verseNum >= 11 && verseNum <= 20
      if (activeTab === 'range3') return verseNum >= 21
      if (activeTab === 'key') return KEY_SHLOKA_IDS.has(verse.ID)
      if (activeTab === 'favorites') return favorites.includes(verse.ID)
      return true
    })
  }, [chapterBaseVerses, query, activeTab, favorites])

  const activeStoryChapter = useMemo(() => {
    if (chapter === 'all') return null
    return storyChapters.find((item) => String(item.chapter_number) === String(chapter)) || null
  }, [storyChapters, chapter])

  const openVerse = (verse) => {
    stopAudio()
    setSelected(verse)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const nextVerse = verses.find(
    (verse) => verse.Chapter === selected?.Chapter && Number(verse.Verse) === Number(selected?.Verse) + 1
  )
  const chapterVerseCount = verses.filter((verse) => verse.Chapter === selected?.Chapter).length
  const readingProgress = chapterVerseCount ? (Number(selected?.Verse) / chapterVerseCount) * 100 : 0

  const handleQuickChip = (chip) => {
    if (chip.type === 'verse') {
      const target = verses.find((v) => v.ID === chip.id)
      if (target) {
        setChapter(target.Chapter)
        setActiveTab('all')
        setQuery('')
        openVerse(target)
        return
      }
    }
    setQuery(chip.value)
    librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const formatNum = (val) => (language === 'hi' ? toDevanagariDigits(val) : String(val))
  const padChapter = (val) => String(val).padStart(2, '0')

  const activeChapterIndex = Number(chapter) - 1
  const activeChapterName = chapter === 'all'
    ? (language === 'hi' ? 'सभी १८ अध्याय' : 'All 18 Chapters')
    : (chapterNames[activeChapterIndex] || '')

  const activeChapterSubtitle = chapter === 'all'
    ? (language === 'hi' ? 'सम्पूर्ण भगवद्गीता के ७०१ श्लोक' : 'All 701 verses across 18 chapters')
    : (activeStoryChapter?.chapter_summary || chapterSubtitlesHi[activeChapterIndex] || '')

  return (
    <main className="gita-page">
      <audio ref={musicRef} src="/audio.mp3" loop preload="none" />

      {/* Top Navigation */}
      <header className="gita-topbar">
        <div className="gita-topbar-inner">
          <div className="gita-topbar-left">
            <button
              type="button"
              className="gita-back-btn"
              onClick={() => navigate('/')}
              aria-label="मुख्य पृष्ठ पर जाएँ"
            >
              ← <span>{language === 'hi' ? 'मुखपृष्ठ' : 'Home'}</span>
            </button>
            <div className="gita-brand-wrap" onClick={() => { setSelected(null); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
              <img src="/logo_morpankh.png" alt="श्रीमद्भगवद्गीता" className="gita-brand-logo" />
              <span className="gita-brand-title">श्रीमद्भगवद्गीता</span>
            </div>
          </div>

          <nav className="gita-topnav" aria-label="गीता नेविगेशन">
            <button type="button" onClick={() => { setSelected(null); setQuery(''); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
              {language === 'hi' ? 'गृह' : 'Home'}
            </button>
            <button type="button" onClick={() => { setSelected(null); librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' }) }}>
              {language === 'hi' ? 'अध्याय' : 'Chapters'}
            </button>
            <button type="button" onClick={() => { setSelected(null); setActiveTab('all'); librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' }) }}>
              {language === 'hi' ? 'श्लोक' : 'Shlokas'}
            </button>
            <button type="button" onClick={() => { setSelected(null); if (chapter === 'all') setChapter('1'); setActiveTab('story'); librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' }) }}>
              {language === 'hi' ? 'कथा संग्रह' : 'Stories'}
            </button>
          </nav>

          <div className="gita-topbar-actions">
            <button
              type="button"
              className="gita-ask-ai-btn"
              onClick={() => navigate('/chat')}
            >
              <span aria-hidden="true">✦</span>
              <span className="gita-ask-ai-full">{language === 'hi' ? 'कृष्ण से पूछें AI' : 'Ask Krishna AI'}</span>
              <span className="gita-ask-ai-short">{language === 'hi' ? 'AI' : 'AI'}</span>
              <span aria-hidden="true">💬</span>
            </button>

            <div className="gita-lang-switch" role="group" aria-label="Language">
              <button type="button" className={language === 'hi' ? 'active' : ''} onClick={() => setLanguage('hi')}>HI</button>
              <button type="button" className={language === 'en' ? 'active' : ''} onClick={() => setLanguage('en')}>EN</button>
            </div>

            <button
              type="button"
              className={`gita-bookmark-nav ${activeTab === 'favorites' ? 'active' : ''}`}
              onClick={() => {
                setSelected(null)
                setChapter('all')
                setActiveTab('favorites')
                librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' })
              }}
              title={language === 'hi' ? 'पसंदीदा श्लोक' : 'Bookmarked Shlokas'}
              aria-label="पसंदीदा श्लोक"
            >
              <span>🔖</span>
              {favorites.length > 0 && <small>{favorites.length}</small>}
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Quick Sub-Navigation */}
        <nav className="gita-mobile-subnav" aria-label="मोबाइल गीता नेविगेशन">
          <button type="button" onClick={() => { setSelected(null); setQuery(''); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
            {language === 'hi' ? 'गृह' : 'Home'}
          </button>
          <button type="button" onClick={() => { setSelected(null); librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' }) }}>
            {language === 'hi' ? 'अध्याय' : 'Chapters'}
          </button>
          <button type="button" onClick={() => { setSelected(null); setActiveTab('all'); librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' }) }}>
            {language === 'hi' ? 'श्लोक' : 'Shlokas'}
          </button>
          <button type="button" onClick={() => { setSelected(null); if (chapter === 'all') setChapter('1'); setActiveTab('story'); librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' }) }}>
            {language === 'hi' ? 'कथा संग्रह' : 'Stories'}
          </button>
        </nav>
      </header>

      {selected ? (
        /* Full Kindle-style Shloka Reader */
        <section className="verse-detail kindle-reader" aria-live="polite">
          <div className="reader-toolbar">
            <button
              type="button"
              className="detail-back"
              onClick={() => {
                stopAudio()
                setSelected(null)
              }}
            >
              ← {language === 'hi' ? 'पुस्तकालय पर लौटें' : 'Back to Library'}
            </button>
            <span className="reader-location">
              {formatNum(selected.Verse)} / {formatNum(chapterVerseCount)} {language === 'hi' ? 'श्लोक' : 'Shlokas'}
            </span>
            <button
              type="button"
              className="reader-next"
              onClick={() => nextVerse && openVerse(nextVerse)}
              disabled={!nextVerse}
            >
              {language === 'hi' ? 'अगला' : 'Next'} <span aria-hidden="true">→</span>
            </button>
          </div>
          <div className="reader-progress"><span style={{ width: `${readingProgress}%` }} /></div>
          <article className="reader-page">
            <header className="reader-chapter-heading">
              <span>{language === 'hi' ? `अध्याय ${formatNum(selected.Chapter)}` : `Chapter ${selected.Chapter}`}</span>
              <h1>{chapterNames[Number(selected.Chapter) - 1]}</h1>
              <small>{language === 'hi' ? `श्लोक ${formatNum(selected.Verse)}` : `Verse ${selected.Verse}`}</small>
            </header>
            <div className="reader-divider"><span>❧</span></div>
            <div className="reader-verse-column">
              <h2 className="detail-shloka">{selected.Shloka}</h2>
              <p className="detail-transliteration">{selected.Transliteration}</p>
              <div className="shloka-audio-wrap">
                <button
                  type="button"
                  className={`shloka-audio ${speakingVerseId === selected.ID ? 'active' : ''}`}
                  onClick={() => toggleVerseAudio(selected)}
                  disabled={loadingVerseId === selected.ID}
                >
                  {loadingVerseId === selected.ID
                    ? 'आवाज़ तैयार हो रही है…'
                    : speakingVerseId === selected.ID
                      ? '⏹ सुनना रोकें'
                      : '▶ श्लोक और अर्थ सुनें'}
                </button>
                <button
                  type="button"
                  className="shloka-audio"
                  onClick={(e) => toggleFavorite(selected.ID, e)}
                >
                  {favorites.includes(selected.ID) ? '★ सहेजा गया' : '☆ सहेजें'}
                </button>
                <button
                  type="button"
                  className="shloka-audio"
                  onClick={(e) => askKrishnaAboutVerse(selected, e)}
                >
                  💬 कृष्ण से पूछें
                </button>
              </div>
            </div>
            <section className="reader-meaning">
              <div className="reader-meaning-heading">
                <span>{language === 'hi' ? 'भावार्थ' : 'Meaning'}</span>
                <div className="meaning-toggle" role="group" aria-label="अर्थ की भाषा">
                  <button type="button" className={language === 'hi' ? 'active' : ''} onClick={() => setLanguage('hi')}>हिंदी</button>
                  <button type="button" className={language === 'en' ? 'active' : ''} onClick={() => setLanguage('en')}>English</button>
                </div>
              </div>
              <p>{language === 'hi' ? selected.HinMeaning : selected.EngMeaning}</p>
            </section>
            {selected.WordMeaning && (
              <details className="reader-notes" open>
                <summary>{language === 'hi' ? 'शब्दार्थ एवं टिप्पणी' : 'Word Meaning & Commentary'}</summary>
                <p>{selected.WordMeaning}</p>
              </details>
            )}
          </article>
        </section>
      ) : (
        <>
          {/* Hero Banner with Search + Today's Shloka */}
          <section className="gita-hero-banner">
            <img src="/gita-border-side.jpg" alt="" className="gita-hero-side-art gita-hero-side-left" aria-hidden="true" />
            <img src="/gita-border-side.jpg" alt="" className="gita-hero-side-art gita-hero-side-right" aria-hidden="true" />

            <div className="gita-hero-inner">
              <div className="gita-hero-left">
                <span className="gita-eyebrow-pill">
                  श्रीमद्भगवद्गीता · {formatNum(18)} अध्याय · {formatNum(verses.length || 701)} श्लोक
                </span>
                <h1>
                  {language === 'hi' ? 'गीता का ज्ञान, आपके साथ।' : 'Wisdom of the Gita, with you.'}
                </h1>
                <p>
                  {language === 'hi'
                    ? 'हर श्लोक को पढ़ें, उसका अर्थ समझें और उसके संदेश को अपने जीवन से जोड़ें।'
                    : 'Read every shloka, understand its deeper meaning, and apply its timeless wisdom to daily life.'}
                </p>

                <form
                  className="gita-search-bar"
                  onSubmit={(event) => {
                    event.preventDefault()
                    librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                  }}
                >
                  <span className="gita-search-icon" aria-hidden="true">⌕</span>
                  <input
                    ref={searchInputRef}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={language === 'hi' ? 'श्लोक, शब्द, अध्याय या भाव खोजें…' : 'Search shloka, word, chapter (e.g. 2.47)…'}
                    aria-label="श्लोक खोजें"
                  />
                  {query && (
                    <button
                      type="button"
                      className="gita-search-clear"
                      onClick={() => setQuery('')}
                      aria-label="खोज साफ़ करें"
                    >
                      ×
                    </button>
                  )}
                  <button type="submit" className="gita-search-submit">
                    {language === 'hi' ? 'खोजें' : 'Search'}
                  </button>
                </form>

                <div className="gita-popular-row">
                  <span>{language === 'hi' ? 'लोकप्रिय:' : 'Popular:'}</span>
                  <button type="button" onClick={() => handleQuickChip({ type: 'query', value: 'कर्म' })}>कर्मयोग</button>
                  <button type="button" onClick={() => handleQuickChip({ type: 'verse', id: 'BG2.47' })}>अध्याय २ श्लोक ४७</button>
                  <button type="button" onClick={() => handleQuickChip({ type: 'query', value: 'आत्म' })}>आत्मज्ञान</button>
                  <button type="button" onClick={() => handleQuickChip({ type: 'query', value: 'शान्ति' })}>शांति</button>
                </div>
              </div>

              {/* Chapter 2 Framed Hero Artwork */}
              <div className="gita-daily-wrap">
                <img src="/gita-mandala.jpg" alt="" className="gita-daily-mandala" aria-hidden="true" />

                <figure
                  className="gita-hero-artwork-frame"
                  onClick={() => {
                    setQuery('')
                    setChapter('2')
                    librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                  }}
                  title={language === 'hi' ? 'अध्याय २ • सांख्ययोग देखें' : 'View Chapter 2 • Sankhya Yoga'}
                >
                  <img
                    src="/chapters/ch-2.jpg"
                    alt="श्रीकृष्ण द्वारा अर्जुन को गीता उपदेश — अध्याय २ सांख्ययोग"
                    className="gita-hero-artwork-img"
                  />
                </figure>
              </div>
            </div>
          </section>

          {/* Main 2-Column Chapters & Shlokas Library */}
          <section className="gita-library-section" ref={librarySectionRef} id="gita-chapters-section">
            <div className="gita-section-head">
              <div>
                <h2>{language === 'hi' ? 'पाठ चुनें — अध्याय और श्लोक' : 'Choose Lesson — Chapters & Shlokas'}</h2>
                <p>{language === 'hi' ? 'अध्याय चुनें और श्लोकों का अध्ययन करें' : 'Select a chapter and study its shlokas'}</p>
              </div>
              <span className="gita-total-pill">
                {formatNum(18)} {language === 'hi' ? 'अध्याय' : 'Chapters'} · {formatNum(verses.length || 701)} {language === 'hi' ? 'श्लोक' : 'Shlokas'}
              </span>
            </div>

            <div className="gita-library-grid">
              {/* Left Sidebar: Chapters List */}
              <aside className="gita-chapters-sidebar" aria-label="सभी १८ अध्याय">
                <div className="gita-sidebar-head">
                  <h3>{language === 'hi' ? 'सभी १८ अध्याय' : 'All 18 Chapters'}</h3>
                  {chapter !== 'all' && (
                    <button
                      type="button"
                      className="gita-all-chapters-link"
                      onClick={() => {
                        setChapter('all')
                        if (activeTab === 'story') setActiveTab('all')
                      }}
                    >
                      {language === 'hi' ? 'सभी देखें' : 'View All'}
                    </button>
                  )}
                </div>

                <div className="gita-chapters-list">
                  {chapters.map((number, idx) => {
                    const isSelected = !query.trim() && chapter === number
                    const count = chapterCounts[number] || 0
                    const isExtraDesktop = !showAllChapters && idx >= 9
                    return (
                      <button
                        type="button"
                        key={number}
                        className={`gita-chapter-item ${isSelected ? 'selected' : ''} ${isExtraDesktop ? 'gita-chapter-extra' : ''}`}
                        onClick={() => {
                          setQuery('')
                          setChapter(number)
                        }}
                      >
                        <span className="gita-chapter-item-title">
                          <strong>{formatNum(padChapter(number))}</strong> · {chapterNames[Number(number) - 1]}
                        </span>
                        <span className="gita-chapter-item-count">
                          {formatNum(count)} {language === 'hi' ? 'श्लोक' : 'Qs'}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {chapters.length > 9 && (
                  <button
                    type="button"
                    className="gita-expand-chapters-btn"
                    onClick={() => setShowAllChapters((prev) => !prev)}
                  >
                    {showAllChapters
                      ? (language === 'hi' ? 'कम अध्याय दिखाएँ ↑' : 'Show fewer chapters ↑')
                      : (language === 'hi' ? 'सभी १८ अध्याय देखें ↓' : 'View all 18 chapters ↓')}
                  </button>
                )}
              </aside>

              {/* Right Content: Selected Chapter Header, Tabs, and Shloka Cards */}
              <div className="gita-main-column">
                <div className={`gita-active-chapter-header ${!query.trim() && chapter !== 'all' && ILLUSTRATED_CHAPTERS.has(Number(chapter)) ? 'has-artwork' : ''}`}>
                  {!query.trim() && chapter !== 'all' && ILLUSTRATED_CHAPTERS.has(Number(chapter)) && (
                    <div className="gita-chapter-artwork-wrap">
                      <img
                        src={`/chapters/ch-${Number(chapter)}.jpg`}
                        alt={`${activeChapterName} चित्र`}
                        className="gita-chapter-artwork"
                        loading="lazy"
                      />
                    </div>
                  )}
                  <div className="gita-active-chapter-info">
                    <div className="gita-active-chapter-title-row">
                      <h3>
                        {query.trim()
                          ? (language === 'hi' ? `खोज परिणाम: "${query}"` : `Search results: "${query}"`)
                          : chapter === 'all'
                            ? activeChapterName
                            : `${language === 'hi' ? 'अध्याय' : 'Chapter'} ${formatNum(padChapter(chapter))} • ${activeChapterName}`}
                      </h3>
                      <span className="gita-verse-pill">
                        {formatNum(filteredVerses.length)} {language === 'hi' ? 'श्लोक' : 'Shlokas'}
                      </span>
                    </div>
                    <p className="gita-active-chapter-sub">
                      {query.trim()
                        ? (language === 'hi' ? 'सभी १८ अध्यायों में खोजे गए श्लोक' : 'Matching shlokas across all 18 chapters')
                        : activeChapterSubtitle}
                    </p>
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="gita-filter-tabs" role="tablist">
                  {[
                    { id: 'all', label: language === 'hi' ? `सभी श्लोक (${formatNum(chapterBaseVerses.length)})` : `All (${chapterBaseVerses.length})` },
                    { id: 'range1', label: language === 'hi' ? 'श्लोक १ - १०' : 'Verses 1 - 10' },
                    { id: 'range2', label: language === 'hi' ? 'श्लोक ११ - २०' : 'Verses 11 - 20' },
                    ...(chapterBaseVerses.some((v) => Number(v.Verse) > 20)
                      ? [{ id: 'range3', label: language === 'hi' ? 'श्लोक २१+' : 'Verses 21+' }]
                      : []),
                    { id: 'key', label: language === 'hi' ? 'महत्वपूर्ण श्लोक' : 'Key Shlokas' },
                    { id: 'favorites', label: language === 'hi' ? `पसंदीदा (${formatNum(favorites.length)})` : `Saved (${favorites.length})` },
                    ...(activeStoryChapter
                      ? [{ id: 'story', label: language === 'hi' ? `कथा प्रसंग (${formatNum(activeStoryChapter.scenes?.length || 0)})` : `Stories (${activeStoryChapter.scenes?.length || 0})` }]
                      : []),
                  ].map((tab) => (
                    <button
                      type="button"
                      key={tab.id}
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      className={`gita-filter-tab ${activeTab === tab.id ? 'active' : ''}`}
                      onClick={() => setActiveTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Story Bunches View OR Shloka Cards View */}
                {loadError ? (
                  <p className="empty-state">श्लोक लोड नहीं हो पाए। कृपया पेज रीफ़्रेश करें।</p>
                ) : activeTab === 'story' && activeStoryChapter ? (
                  <div className="gita-story-list">
                    {activeStoryChapter.scenes?.map((scene) => (
                      <article className="gita-story-card" key={scene.scene_id}>
                        <div className="gita-story-head">
                          <span className="gita-verse-pill">प्रसंग {formatNum(scene.scene_number)} · श्लोक {scene.shloka_range}</span>
                          {scene.speakers?.length > 0 && (
                            <span className="gita-speaker-pill">{scene.speakers.join(', ')}</span>
                          )}
                        </div>
                        <h4>{scene.title}</h4>
                        <p className="gita-story-body">{scene.story}</p>
                        {scene.key_takeaway && (
                          <div className="gita-story-takeaway">
                            <strong>सार:</strong> {scene.key_takeaway}
                          </div>
                        )}
                        {scene.shlokas?.length > 0 && (
                          <div className="gita-story-shloka-chips">
                            {scene.shlokas.map((s) => (
                              <button
                                type="button"
                                key={s.ID}
                                onClick={() => openVerse(s)}
                                className="gita-mini-shloka-chip"
                              >
                                श्लोक {formatNum(s.Chapter)}.{formatNum(s.Verse)} पढ़े →
                              </button>
                            ))}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                ) : filteredVerses.length ? (
                  <div className="gita-shloka-stack">
                    {filteredVerses.map((verse) => {
                      const speaker = extractSpeaker(verse.Shloka)
                      const isFav = favorites.includes(verse.ID)
                      const isWordOpen = expandedWordNoteId === verse.ID
                      const meaningText = language === 'hi'
                        ? cleanMeaningText(verse.HinMeaning)
                        : verse.EngMeaning

                      return (
                        <article className="gita-shloka-card" key={verse.ID}>
                          <div className="gita-shloka-card-top">
                            <div className="gita-shloka-card-badges">
                              <span className="gita-verse-label">
                                {language === 'hi'
                                  ? `अध्याय ${formatNum(verse.Chapter)} · श्लोक ${formatNum(verse.Verse)}`
                                  : `Chapter ${verse.Chapter} · Verse ${verse.Verse}`}
                              </span>
                              {speaker && <span className="gita-speaker-pill">{speaker}</span>}
                            </div>

                            <div className="gita-card-icon-actions">
                              <button
                                type="button"
                                onClick={(e) => toggleVerseAudio(verse, e)}
                                disabled={loadingVerseId === verse.ID}
                                className={speakingVerseId === verse.ID ? 'active' : ''}
                                title={speakingVerseId === verse.ID ? 'सुनना रोकें' : 'श्लोक सुनें'}
                                aria-label="श्लोक सुनें"
                              >
                                {loadingVerseId === verse.ID ? '…' : speakingVerseId === verse.ID ? '⏹' : '🔊'}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => toggleFavorite(verse.ID, e)}
                                className={isFav ? 'active' : ''}
                                title={isFav ? 'पसंदीदा से हटाएँ' : 'पसंदीदा में सहेजें'}
                                aria-label="पसंदीदा"
                              >
                                {isFav ? '★' : '☆'}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleShareVerse(verse, e)}
                                title="श्लोक साझा करें / कॉपी करें"
                                aria-label="साझा करें"
                              >
                                {shareStatus === verse.ID ? '✓' : '↗'}
                              </button>
                            </div>
                          </div>

                          <div className="gita-shloka-sanskrit" onClick={() => openVerse(verse)}>
                            {verse.Shloka}
                          </div>

                          <div className="gita-shloka-meaning-box">
                            {meaningText}
                          </div>

                          <div className="gita-shloka-card-links">
                            <button type="button" onClick={() => openVerse(verse)}>
                              {language === 'hi' ? 'व्याख्या व भावार्थ' : 'Full Meaning'}
                            </button>
                            {verse.WordMeaning && (
                              <>
                                <span>•</span>
                                <button
                                  type="button"
                                  onClick={() => setExpandedWordNoteId(isWordOpen ? null : verse.ID)}
                                >
                                  {language === 'hi' ? 'शब्दार्थ व टिप्पणी' : 'Word Meaning'}
                                </button>
                              </>
                            )}
                            <span>•</span>
                            <button type="button" onClick={(e) => toggleVerseAudio(verse, e)}>
                              {speakingVerseId === verse.ID
                                ? (language === 'hi' ? 'ऑडियो रोकें' : 'Stop Audio')
                                : (language === 'hi' ? 'ऑडियो सुनें' : 'Listen')}
                            </button>
                            <span>•</span>
                            <button type="button" onClick={(e) => askKrishnaAboutVerse(verse, e)}>
                              {language === 'hi' ? 'कृष्ण से पूछें' : 'Ask Krishna'}
                            </button>
                          </div>

                          {isWordOpen && verse.WordMeaning && (
                            <div className="gita-inline-word-meaning">
                              {verse.WordMeaning}
                            </div>
                          )}
                        </article>
                      )
                    })}
                  </div>
                ) : (
                  <div className="empty-state">
                    <p>
                      {activeTab === 'favorites'
                        ? (language === 'hi' ? 'अभी कोई पसंदीदा श्लोक सहेजा नहीं गया है।' : 'No bookmarked shlokas yet.')
                        : (language === 'hi' ? 'इस खोज या फ़िल्टर से कोई श्लोक नहीं मिला।' : 'No shlokas matched this filter.')}
                    </p>
                    <button
                      type="button"
                      className="gita-reset-btn"
                      onClick={() => { setQuery(''); setActiveTab('all') }}
                    >
                      {language === 'hi' ? 'सभी श्लोक देखें' : 'Show all shlokas'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>

          <footer className="gita-footer">॥ यदा यदा हि धर्मस्य ग्लानिर्भवति भारत ॥</footer>
        </>
      )}
    </main>
  )
}

export default GitaLibrary
