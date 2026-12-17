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

const ILLUSTRATED_CHAPTERS = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18])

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
  const [isMobileViewport, setIsMobileViewport] = useState(() => (
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 1023px)').matches : false
  ))
  const [mobileView, setMobileView] = useState('home') // home | chapters | shlokas | stories
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileShlokaLayout, setMobileShlokaLayout] = useState('card') // card | list
  const [mobileCardIndex, setMobileCardIndex] = useState(0)
  const touchStartXRef = useRef(null)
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
    const mediaQuery = window.matchMedia('(max-width: 1023px)')
    const handleMediaChange = (event) => setIsMobileViewport(event.matches)
    setIsMobileViewport(mediaQuery.matches)
    mediaQuery.addEventListener('change', handleMediaChange)
    return () => mediaQuery.removeEventListener('change', handleMediaChange)
  }, [])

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

  const selectChapter = (nextChapter, nextMobileView = null) => {
    setQuery('')
    setChapter(nextChapter)
    setMobileCardIndex(0)
    if (nextMobileView) {
      setMobileView(nextMobileView)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const selectFilterTab = (nextTab) => {
    setActiveTab(nextTab)
    setMobileCardIndex(0)
  }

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
        setMobileCardIndex(0)
        openVerse(target)
        return
      }
    }
    setQuery(chip.value)
    setMobileCardIndex(0)
    if (isMobileViewport) {
      setMobileShlokaLayout('list')
      setMobileView('shlokas')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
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

  const activeChapterArtwork = !query.trim() && chapter !== 'all' && ILLUSTRATED_CHAPTERS.has(Number(chapter))
    ? `/chapters/ch-${Number(chapter)}.jpg`
    : '/chapters/ch-2.jpg'

  const filterTabsList = [
    { id: 'all', label: language === 'hi' ? `सभी श्लोक (${formatNum(chapterBaseVerses.length)})` : `All (${chapterBaseVerses.length})` },
    { id: 'range1', label: language === 'hi' ? 'श्लोक १ - १०' : 'Verses 1 - 10' },
    { id: 'range2', label: language === 'hi' ? 'श्लोक ११ - २०' : 'Verses 11 - 20' },
    ...(chapterBaseVerses.some((v) => Number(v.Verse) > 20)
      ? [{ id: 'range3', label: language === 'hi' ? 'श्लोक २१+' : 'Verses 21+' }]
      : []),
    { id: 'key', label: language === 'hi' ? 'महत्वपूर्ण श्लोक' : 'Key Shlokas' },
    { id: 'favorites', label: language === 'hi' ? `पसंदीदा (${formatNum(favorites.length)})` : `Saved (${favorites.length})` },
    ...(!isMobileViewport && activeStoryChapter
      ? [{ id: 'story', label: language === 'hi' ? `कथा प्रसंग (${formatNum(activeStoryChapter.scenes?.length || 0)})` : `Stories (${activeStoryChapter.scenes?.length || 0})` }]
      : []),
  ]

  const safeCardIndex = Math.min(mobileCardIndex, Math.max(filteredVerses.length - 1, 0))
  const activeMobileVerse = filteredVerses[safeCardIndex] || null

  const switchMobileTab = (nextView) => {
    setSelected(null)
    setMobileMenuOpen(false)
    if (nextView === 'stories' && chapter === 'all') {
      setChapter('1')
    }
    if (nextView !== 'shlokas' && activeTab === 'story') {
      setActiveTab('all')
    }
    setMobileView(nextView)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const renderShlokaCard = (verse, options = {}) => {
    const { isFocusCard = false } = options
    const speaker = extractSpeaker(verse.Shloka)
    const isFav = favorites.includes(verse.ID)
    const isWordOpen = expandedWordNoteId === verse.ID
    const meaningText = language === 'hi'
      ? cleanMeaningText(verse.HinMeaning)
      : verse.EngMeaning

    return (
      <article className={`gita-shloka-card ${isFocusCard ? 'is-focus-card' : ''}`} key={verse.ID}>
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

        {isFocusCard && verse.Transliteration && (
          <p className="gita-focus-translit">{verse.Transliteration}</p>
        )}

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
  }

  const renderStoryList = () => (
    <div className="gita-story-list">
      {activeStoryChapter?.scenes?.map((scene) => (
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
  )

  return (
    <main className={`gita-page ${isMobileViewport ? 'has-mobile-bottom-nav' : ''}`}>
      <audio ref={musicRef} src="/audio.mp3" loop preload="none" />

      {/* Top Navigation */}
      <header className="gita-topbar">
        <div className="gita-topbar-inner">
          <div className="gita-topbar-left">
            {isMobileViewport ? (
              <button
                type="button"
                className="gita-menu-btn"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'मेनू बंद करें' : 'मेनू खोलें'}
                aria-expanded={mobileMenuOpen}
              >
                <span className="gita-hamburger-lines" aria-hidden="true">
                  <i /><i /><i />
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="gita-back-btn"
                onClick={() => navigate('/')}
                aria-label="मुख्य पृष्ठ पर जाएँ"
              >
                ← <span>{language === 'hi' ? 'मुखपृष्ठ' : 'Home'}</span>
              </button>
            )}
            <div className="gita-brand-wrap" onClick={() => switchMobileTab('home')}>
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
            <button type="button" onClick={() => { setSelected(null); selectFilterTab('all'); librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' }) }}>
              {language === 'hi' ? 'श्लोक' : 'Shlokas'}
            </button>
            <button type="button" onClick={() => { setSelected(null); if (chapter === 'all') setChapter('1'); selectFilterTab('story'); librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' }) }}>
              {language === 'hi' ? 'कथा संग्रह' : 'Stories'}
            </button>
          </nav>

          <div className="gita-topbar-actions">
            {!isMobileViewport ? (
              <>
                <button
                  type="button"
                  className="gita-ask-ai-btn"
                  onClick={() => navigate('/chat')}
                >
                  <span aria-hidden="true">✦</span>
                  <span className="gita-ask-ai-full">{language === 'hi' ? 'कृष्ण से पूछें AI' : 'Ask Krishna AI'}</span>
                  <span className="gita-ask-ai-short">AI</span>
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
                    selectFilterTab('favorites')
                    librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                  }}
                  title={language === 'hi' ? 'पसंदीदा श्लोक' : 'Bookmarked Shlokas'}
                  aria-label="पसंदीदा श्लोक"
                >
                  <span>🔖</span>
                  {favorites.length > 0 && <small>{favorites.length}</small>}
                </button>
              </>
            ) : (
              <>
                <div className="gita-lang-switch" role="group" aria-label="Language">
                  <button type="button" className={language === 'hi' ? 'active' : ''} onClick={() => setLanguage('hi')}>HI</button>
                  <button type="button" className={language === 'en' ? 'active' : ''} onClick={() => setLanguage('en')}>EN</button>
                </div>

                <button
                  type="button"
                  className="gita-ask-ai-btn gita-ask-ai-mobile"
                  onClick={() => navigate('/chat')}
                >
                  <span aria-hidden="true">✦</span>
                  <span>{language === 'hi' ? 'कृष्ण से पूछें AI' : 'Ask Krishna AI'}</span>
                  <span aria-hidden="true">💬</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Quick Drawer */}
      {isMobileViewport && mobileMenuOpen && (
        <div className="gita-mobile-drawer-backdrop" onClick={() => setMobileMenuOpen(false)}>
          <aside className="gita-mobile-drawer" onClick={(e) => e.stopPropagation()} aria-label="त्वरित मेनू">
            <div className="gita-mobile-drawer-head">
              <div className="gita-brand-wrap">
                <img src="/logo_morpankh.png" alt="श्रीमद्भगवद्गीता" className="gita-brand-logo" />
                <span className="gita-brand-title">श्रीमद्भगवद्गीता</span>
              </div>
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="बंद करें">✕</button>
            </div>
            <div className="gita-mobile-drawer-links">
              <button type="button" onClick={() => navigate('/')}>
                <span>🏠</span>
                <span>{language === 'hi' ? 'मुख्य पृष्ठ (Home)' : 'Landing Home'}</span>
              </button>
              <button type="button" onClick={() => switchMobileTab('home')}>
                <span>📖</span>
                <span>{language === 'hi' ? 'गीता गृह' : 'Gita Overview'}</span>
              </button>
              <button type="button" onClick={() => switchMobileTab('chapters')}>
                <span>📚</span>
                <span>{language === 'hi' ? 'सभी १८ अध्याय' : 'All 18 Chapters'}</span>
              </button>
              <button type="button" onClick={() => { setMobileShlokaLayout('card'); switchMobileTab('shlokas') }}>
                <span>🕉️</span>
                <span>{language === 'hi' ? 'श्लोक कार्ड रीडर' : 'Shloka Card Reader'}</span>
              </button>
              <button type="button" onClick={() => { setChapter('all'); selectFilterTab('favorites'); setMobileShlokaLayout('list'); switchMobileTab('shlokas') }}>
                <span>🔖</span>
                <span>{language === 'hi' ? `पसंदीदा श्लोक (${formatNum(favorites.length)})` : `Saved Shlokas (${favorites.length})`}</span>
              </button>
              <button type="button" onClick={() => switchMobileTab('stories')}>
                <span>📜</span>
                <span>{language === 'hi' ? 'कथा संग्रह' : 'Story Collection'}</span>
              </button>
              <button type="button" className="highlight" onClick={() => navigate('/chat')}>
                <span>✨</span>
                <span>{language === 'hi' ? 'कृष्ण से पूछें AI' : 'Ask Krishna AI'}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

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
      ) : isMobileViewport ? (
        /* Mobile-First Card Architecture (< 1024px) */
        <>
          {mobileView === 'home' && (
            <>
              <section className="gita-hero-banner gita-mobile-hero-banner">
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
                        if (query.trim()) {
                          setMobileShlokaLayout('list')
                          switchMobileTab('shlokas')
                        } else {
                          librarySectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                        }
                      }}
                    >
                      <span className="gita-search-icon" aria-hidden="true">⌕</span>
                      <input
                        ref={searchInputRef}
                        value={query}
                        onChange={(event) => {
                          setQuery(event.target.value)
                          setMobileCardIndex(0)
                        }}
                        placeholder={language === 'hi' ? 'श्लोक, शब्द, अध्याय या भाव खोजें…' : 'Search shloka, word, chapter…'}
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

                    <div className="gita-popular-row gita-mobile-popular-pills">
                      <span>{language === 'hi' ? 'लोकप्रिय:' : 'Popular:'}</span>
                      <button type="button" onClick={() => handleQuickChip({ type: 'query', value: 'कर्म' })}>कर्मयोग</button>
                      <button type="button" onClick={() => handleQuickChip({ type: 'verse', id: 'BG2.47' })}>अ. २ श्लोक ४७</button>
                      <button type="button" onClick={() => handleQuickChip({ type: 'query', value: 'आत्म' })}>आत्मज्ञान</button>
                      <button type="button" onClick={() => handleQuickChip({ type: 'query', value: 'शान्ति' })}>शांति</button>
                    </div>
                  </div>

                  {/* Chapter 2 Framed Hero Artwork */}
                  <div className="gita-daily-wrap">
                    <img src="/gita-mandala.jpg" alt="" className="gita-daily-mandala" aria-hidden="true" />
                    <figure
                      className="gita-hero-artwork-frame"
                      onClick={() => selectChapter('2', 'shlokas')}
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

              <section className="gita-library-section gita-mobile-home-library" ref={librarySectionRef} id="gita-chapters-section">
                <div className="gita-mobile-section-head">
                  <div className="gita-mobile-section-title-row">
                    <h2>{language === 'hi' ? 'पाठ चुनें — अध्याय और श्लोक' : 'Choose Lesson'}</h2>
                    <span className="gita-total-pill">
                      {formatNum(18)} {language === 'hi' ? 'अध्याय' : 'Ch'} · {formatNum(verses.length || 701)} {language === 'hi' ? 'श्लोक' : 'Verses'}
                    </span>
                  </div>
                  <p>{language === 'hi' ? 'अध्याय चुनें और श्लोकों का अध्ययन करें' : 'Select a chapter and study its shlokas'}</p>
                </div>

                {/* Horizontal Chapter Pills */}
                <div className="gita-mobile-chapter-strip" role="tablist" aria-label="अध्याय चुनें">
                  {chapters.map((number) => {
                    const isSelected = !query.trim() && chapter === number
                    const count = chapterCounts[number] || 0
                    return (
                      <button
                        type="button"
                        key={number}
                        className={`gita-mobile-chapter-pill ${isSelected ? 'selected' : ''}`}
                        onClick={() => selectChapter(number)}
                      >
                        <strong>{formatNum(padChapter(number))}</strong> · {chapterNames[Number(number) - 1]}
                        {isSelected && (
                          <span className="gita-pill-count"> {formatNum(count)} {language === 'hi' ? 'श्लोक' : 'Qs'}</span>
                        )}
                      </button>
                    )
                  })}
                </div>

                {/* Compact Active Chapter Preview Card */}
                <div className="gita-mobile-chapter-preview">
                  <div
                    className="gita-mobile-chapter-preview-body"
                    onClick={() => {
                      setMobileShlokaLayout('card')
                      switchMobileTab('shlokas')
                    }}
                  >
                    <img
                      src={activeChapterArtwork}
                      alt={activeChapterName}
                      className="gita-mobile-chapter-thumb"
                      loading="lazy"
                    />
                    <div className="gita-mobile-chapter-meta">
                      <div className="gita-mobile-chapter-title-row">
                        <h3>
                          {query.trim()
                            ? (language === 'hi' ? `खोज: "${query}"` : `Search: "${query}"`)
                            : chapter === 'all'
                              ? activeChapterName
                              : `${language === 'hi' ? 'अध्याय' : 'Chapter'} ${formatNum(padChapter(chapter))} • ${activeChapterName}`}
                        </h3>
                        <span className="gita-verse-pill">
                          {formatNum(filteredVerses.length)} {language === 'hi' ? 'श्लोक' : 'Qs'}
                        </span>
                      </div>
                      <p className="gita-mobile-chapter-summary">
                        {query.trim()
                          ? (language === 'hi' ? 'सभी १८ अध्यायों में खोजे गए श्लोक' : 'Matching shlokas across all chapters')
                          : activeChapterSubtitle}
                      </p>
                    </div>
                  </div>

                  {/* Inline Underline Filter Tabs inside the Preview Card */}
                  <div className="gita-mobile-card-tabs" role="tablist">
                    {filterTabsList.map((tab) => (
                      <button
                        type="button"
                        key={tab.id}
                        role="tab"
                        aria-selected={activeTab === tab.id}
                        className={`gita-mobile-card-tab ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => selectFilterTab(tab.id)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Full-Width View All 18 Chapters Button */}
                <button
                  type="button"
                  className="gita-mobile-all-chapters-btn"
                  onClick={() => switchMobileTab('chapters')}
                >
                  <span>{language === 'hi' ? 'सभी १८ अध्याय देखें' : 'View All 18 Chapters'}</span>
                  <span aria-hidden="true">›</span>
                </button>

                {/* Quick Shloka Preview + Focus Card CTA */}
                <div className="gita-mobile-home-shlokas">
                  <div className="gita-mobile-home-shlokas-head">
                    <h3>{language === 'hi' ? 'श्लोक झलक' : 'Shloka Preview'}</h3>
                    <button
                      type="button"
                      className="gita-mobile-focus-cta"
                      onClick={() => {
                        setMobileShlokaLayout('card')
                        switchMobileTab('shlokas')
                      }}
                    >
                      {language === 'hi' ? 'कार्ड रीडर में पढ़ें →' : 'Open Card Reader →'}
                    </button>
                  </div>

                  {loadError ? (
                    <p className="empty-state">श्लोक लोड नहीं हो पाए। कृपया पेज रीफ़्रेश करें।</p>
                  ) : filteredVerses.length ? (
                    <div className="gita-shloka-stack">
                      {filteredVerses.slice(0, 3).map((verse) => renderShlokaCard(verse))}
                      {filteredVerses.length > 3 && (
                        <button
                          type="button"
                          className="gita-mobile-more-shlokas-btn"
                          onClick={() => {
                            setMobileShlokaLayout('card')
                            switchMobileTab('shlokas')
                          }}
                        >
                          {language === 'hi'
                            ? `सभी ${formatNum(filteredVerses.length)} श्लोक कार्ड्स में पढ़ें →`
                            : `Read all ${filteredVerses.length} shlokas in Cards →`}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="empty-state">
                      <p>
                        {activeTab === 'favorites'
                          ? (language === 'hi' ? 'अभी कोई पसंदीदा श्लोक सहेजा नहीं गया है।' : 'No bookmarked shlokas yet.')
                          : (language === 'hi' ? 'इस खोज या फ़िल्टर से कोई श्लोक नहीं मिला।' : 'No shlokas matched this filter.')}
                      </p>
                      <button type="button" className="gita-reset-btn" onClick={() => { setQuery(''); selectFilterTab('all') }}>
                        {language === 'hi' ? 'सभी श्लोक देखें' : 'Show all shlokas'}
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}

          {mobileView === 'chapters' && (
            <section className="gita-library-section gita-mobile-view-section">
              <div className="gita-mobile-view-header">
                <div>
                  <h2>{language === 'hi' ? 'सभी १८ अध्याय' : 'All 18 Chapters'}</h2>
                  <p>{language === 'hi' ? 'अध्याय चुनें और कार्ड रीडर में श्लोक पढ़ें' : 'Tap any chapter to start reading shlokas'}</p>
                </div>
                <span className="gita-total-pill">{formatNum(verses.length || 701)} {language === 'hi' ? 'श्लोक' : 'Verses'}</span>
              </div>

              <div className="gita-mobile-chapters-grid">
                {chapters.map((number) => {
                  const num = Number(number)
                  const isSelected = chapter === number
                  const count = chapterCounts[number] || 0
                  const storyMeta = storyChapters.find((item) => Number(item.chapter_number) === num)
                  const summary = storyMeta?.chapter_summary || chapterSubtitlesHi[num - 1] || ''
                  const hasArt = ILLUSTRATED_CHAPTERS.has(num)

                  return (
                    <button
                      type="button"
                      key={number}
                      className={`gita-mobile-chapter-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => {
                        setMobileShlokaLayout('card')
                        selectChapter(number, 'shlokas')
                      }}
                    >
                      {hasArt ? (
                        <img
                          src={`/chapters/ch-${num}.jpg`}
                          alt={chapterNames[num - 1]}
                          className="gita-mobile-chapter-card-img"
                          loading="lazy"
                        />
                      ) : (
                        <div className="gita-mobile-chapter-card-badge" aria-hidden="true">
                          <span>अध्याय</span>
                          <strong>{formatNum(padChapter(number))}</strong>
                        </div>
                      )}
                      <div className="gita-mobile-chapter-card-info">
                        <div className="gita-mobile-chapter-card-top">
                          <span className="gita-verse-label">
                            {language === 'hi' ? `अध्याय ${formatNum(padChapter(number))}` : `Chapter ${padChapter(number)}`}
                          </span>
                          <span className="gita-verse-pill">{formatNum(count)} {language === 'hi' ? 'श्लोक' : 'Qs'}</span>
                        </div>
                        <h3>{chapterNames[num - 1]}</h3>
                        <p>{summary}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {mobileView === 'shlokas' && (
            <section className="gita-library-section gita-mobile-view-section">
              {/* Top Reader Controls Card */}
              <div className="gita-mobile-shlokas-toolbar">
                <div className="gita-mobile-shlokas-title">
                  <div>
                    <span className="gita-verse-label">
                      {query.trim()
                        ? (language === 'hi' ? `खोज परिणाम: "${query}"` : `Search: "${query}"`)
                        : chapter === 'all'
                          ? (language === 'hi' ? 'सभी १८ अध्याय' : 'All 18 Chapters')
                          : `${language === 'hi' ? 'अध्याय' : 'Chapter'} ${formatNum(padChapter(chapter))}`}
                    </span>
                    <h2>{query.trim() ? (language === 'hi' ? 'खोजे गए श्लोक' : 'Matched Shlokas') : activeChapterName}</h2>
                  </div>

                  <div className="gita-mobile-layout-switch" role="group" aria-label="View mode">
                    <button
                      type="button"
                      className={mobileShlokaLayout === 'card' ? 'active' : ''}
                      onClick={() => setMobileShlokaLayout('card')}
                    >
                      {language === 'hi' ? 'कार्ड' : 'Card'}
                    </button>
                    <button
                      type="button"
                      className={mobileShlokaLayout === 'list' ? 'active' : ''}
                      onClick={() => setMobileShlokaLayout('list')}
                    >
                      {language === 'hi' ? 'सूची' : 'List'}
                    </button>
                  </div>
                </div>

                {query.trim() && (
                  <div className="gita-mobile-active-query">
                    <span>{formatNum(filteredVerses.length)} {language === 'hi' ? 'श्लोक मिले' : 'results'}</span>
                    <button type="button" onClick={() => setQuery('')}>
                      {language === 'hi' ? 'खोज हटाएँ ×' : 'Clear ×'}
                    </button>
                  </div>
                )}

                {/* Quick Chapter Selector Strip */}
                <div className="gita-mobile-chapter-strip" role="tablist" aria-label="अध्याय बदलें">
                  <button
                    type="button"
                    className={`gita-mobile-chapter-pill ${chapter === 'all' && !query.trim() ? 'selected' : ''}`}
                    onClick={() => selectChapter('all')}
                  >
                    {language === 'hi' ? 'सभी' : 'All'}
                  </button>
                  {chapters.map((number) => (
                    <button
                      type="button"
                      key={number}
                      className={`gita-mobile-chapter-pill ${!query.trim() && chapter === number ? 'selected' : ''}`}
                      onClick={() => selectChapter(number)}
                    >
                      <strong>{formatNum(padChapter(number))}</strong> · {chapterNames[Number(number) - 1]}
                    </button>
                  ))}
                </div>

                {/* Filter Pills */}
                <div className="gita-filter-tabs" role="tablist">
                  {filterTabsList.map((tab) => (
                    <button
                      type="button"
                      key={tab.id}
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      className={`gita-filter-tab ${activeTab === tab.id ? 'active' : ''}`}
                      onClick={() => selectFilterTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {loadError ? (
                <p className="empty-state">श्लोक लोड नहीं हो पाए। कृपया पेज रीफ़्रेश करें।</p>
              ) : filteredVerses.length === 0 ? (
                <div className="empty-state">
                  <p>
                    {activeTab === 'favorites'
                      ? (language === 'hi' ? 'अभी कोई पसंदीदा श्लोक सहेजा नहीं गया है।' : 'No bookmarked shlokas yet.')
                      : (language === 'hi' ? 'इस खोज या फ़िल्टर से कोई श्लोक नहीं मिला।' : 'No shlokas matched this filter.')}
                  </p>
                  <button type="button" className="gita-reset-btn" onClick={() => { setQuery(''); selectFilterTab('all') }}>
                    {language === 'hi' ? 'सभी श्लोक देखें' : 'Show all shlokas'}
                  </button>
                </div>
              ) : mobileShlokaLayout === 'card' && activeMobileVerse ? (
                <div
                  className="gita-mobile-focus-stage"
                  onTouchStart={(e) => {
                    touchStartXRef.current = e.touches?.[0]?.clientX ?? null
                  }}
                  onTouchEnd={(e) => {
                    const startX = touchStartXRef.current
                    const endX = e.changedTouches?.[0]?.clientX ?? null
                    touchStartXRef.current = null
                    if (startX === null || endX === null) return
                    const diff = endX - startX
                    if (diff < -55 && safeCardIndex < filteredVerses.length - 1) {
                      stopAudio()
                      setMobileCardIndex(safeCardIndex + 1)
                    } else if (diff > 55 && safeCardIndex > 0) {
                      stopAudio()
                      setMobileCardIndex(safeCardIndex - 1)
                    }
                  }}
                >
                  <div className="gita-mobile-card-progress">
                    <div className="gita-mobile-card-progress-meta">
                      <span>{language === 'hi' ? 'कार्ड रीडर (स्वाइप करें)' : 'Focus Card (Swipe)'}</span>
                      <strong>{formatNum(safeCardIndex + 1)} / {formatNum(filteredVerses.length)}</strong>
                    </div>
                    <div className="reader-progress">
                      <span style={{ width: `${((safeCardIndex + 1) / filteredVerses.length) * 100}%` }} />
                    </div>
                  </div>

                  {renderShlokaCard(activeMobileVerse, { isFocusCard: true })}

                  <div className="gita-mobile-card-pager">
                    <button
                      type="button"
                      disabled={safeCardIndex === 0}
                      onClick={() => {
                        stopAudio()
                        setMobileCardIndex((prev) => Math.max(prev - 1, 0))
                      }}
                    >
                      ← {language === 'hi' ? 'पिछला' : 'Prev'}
                    </button>
                    <span>
                      {formatNum(safeCardIndex + 1)} / {formatNum(filteredVerses.length)}
                    </span>
                    <button
                      type="button"
                      disabled={safeCardIndex >= filteredVerses.length - 1}
                      onClick={() => {
                        stopAudio()
                        setMobileCardIndex((prev) => Math.min(prev + 1, filteredVerses.length - 1))
                      }}
                    >
                      {language === 'hi' ? 'अगला' : 'Next'} →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="gita-shloka-stack">
                  {filteredVerses.map((verse, idx) => (
                    <div key={verse.ID} className="gita-mobile-list-item-wrap">
                      {renderShlokaCard(verse)}
                      <button
                        type="button"
                        className="gita-mobile-open-in-card-btn"
                        onClick={() => {
                          setMobileCardIndex(idx)
                          setMobileShlokaLayout('card')
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                      >
                        {language === 'hi' ? 'कार्ड मोड में खोलें →' : 'Focus in Card →'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {mobileView === 'stories' && (
            <section className="gita-library-section gita-mobile-view-section">
              <div className="gita-mobile-view-header">
                <div>
                  <h2>{language === 'hi' ? 'कथा संग्रह' : 'Gita Story Collection'}</h2>
                  <p>
                    {language === 'hi'
                      ? `अध्याय ${formatNum(padChapter(chapter === 'all' ? '1' : chapter))} · ${chapterNames[Number(chapter === 'all' ? '1' : chapter) - 1]}`
                      : `Chapter ${chapter === 'all' ? '1' : chapter}`}
                  </p>
                </div>
                {activeStoryChapter && (
                  <span className="gita-total-pill">
                    {formatNum(activeStoryChapter.scenes?.length || 0)} {language === 'hi' ? 'प्रसंग' : 'Scenes'}
                  </span>
                )}
              </div>

              <div className="gita-mobile-chapter-strip" role="tablist" aria-label="कथा अध्याय चुनें">
                {chapters.map((number) => (
                  <button
                    type="button"
                    key={number}
                    className={`gita-mobile-chapter-pill ${chapter === number ? 'selected' : ''}`}
                    onClick={() => selectChapter(number)}
                  >
                    <strong>{formatNum(padChapter(number))}</strong> · {chapterNames[Number(number) - 1]}
                  </button>
                ))}
              </div>

              {activeStoryChapter ? (
                renderStoryList()
              ) : (
                <div className="empty-state">
                  <p>{language === 'hi' ? 'कथा प्रसंग लोड हो रहे हैं...' : 'Loading story scenes...'}</p>
                </div>
              )}
            </section>
          )}
        </>
      ) : (
        <>
          {/* Desktop View (>= 1024px) — Unchanged 2-Column Layout */}
          {/* Hero Banner with Search + Chapter 2 Framed Artwork */}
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
                        onClick={() => selectChapter(number)}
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
                  {filterTabsList.map((tab) => (
                    <button
                      type="button"
                      key={tab.id}
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      className={`gita-filter-tab ${activeTab === tab.id ? 'active' : ''}`}
                      onClick={() => selectFilterTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Story Bunches View OR Shloka Cards View */}
                {loadError ? (
                  <p className="empty-state">श्लोक लोड नहीं हो पाए। कृपया पेज रीफ़्रेश करें।</p>
                ) : activeTab === 'story' && activeStoryChapter ? (
                  renderStoryList()
                ) : filteredVerses.length ? (
                  <div className="gita-shloka-stack">
                    {filteredVerses.map((verse) => renderShlokaCard(verse))}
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
                      onClick={() => { setQuery(''); selectFilterTab('all') }}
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

      {/* Fixed Mobile Bottom Navigation Bar */}
      {isMobileViewport && (
        <nav className="gita-mobile-bottom-nav" aria-label="मोबाइल मुख्य नेविगेशन">
          <button
            type="button"
            className={!selected && mobileView === 'home' ? 'active' : ''}
            onClick={() => switchMobileTab('home')}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 3.2 3.2 10.6a1 1 0 0 0 .64 1.77H6v7.43c0 .66.54 1.2 1.2 1.2h3.4v-5.2h2.8V21h3.4c.66 0 1.2-.54 1.2-1.2v-7.43h2.16a1 1 0 0 0 .64-1.77L12 3.2Z" />
            </svg>
            <span>{language === 'hi' ? 'गृह' : 'Home'}</span>
          </button>

          <button
            type="button"
            className={!selected && mobileView === 'chapters' ? 'active' : ''}
            onClick={() => switchMobileTab('chapters')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v17H4.5A2.5 2.5 0 0 0 2 22V5.5Z" />
              <path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v17h7.5a2.5 2.5 0 0 1 2.5 2V5.5Z" />
            </svg>
            <span>{language === 'hi' ? 'अध्याय' : 'Chapters'}</span>
          </button>

          <button
            type="button"
            className={selected || mobileView === 'shlokas' ? 'active' : ''}
            onClick={() => switchMobileTab('shlokas')}
          >
            <span className="gita-bottom-om" aria-hidden="true">ॐ</span>
            <span>{language === 'hi' ? 'श्लोक' : 'Shlokas'}</span>
          </button>

          <button
            type="button"
            className={!selected && mobileView === 'stories' ? 'active' : ''}
            onClick={() => switchMobileTab('stories')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
              <path d="M14 3v5h5" />
              <path d="M9 13h6M9 17h4" />
            </svg>
            <span>{language === 'hi' ? 'कथा संग्रह' : 'Stories'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/chat')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3Z" />
              <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
            </svg>
            <span>{language === 'hi' ? 'कृष्ण AI' : 'Krishna AI'}</span>
          </button>
        </nav>
      )}
    </main>
  )
}

export default GitaLibrary
