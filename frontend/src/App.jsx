import { useEffect, useRef, useState } from 'react'
import {
  checkBackendHealth,
  detectLanguage,
  fetchLanguages,
} from './services/api.js'
import './App.css'

const DETECT_LANGUAGE = 'detect'

const navigation = [
  { id: 'text', label: 'Text Translation', icon: 'text' },
  { id: 'webpage', label: 'Webpage Translation', icon: 'webpage' },
  { id: 'file', label: 'File Translation', icon: 'file' },
  { id: 'history', label: 'Translation History', icon: 'history' },
]

const modes = [
  {
    id: 'text',
    label: 'Text',
    description: 'Translate words and sentences',
    icon: 'text',
  },
  {
    id: 'webpage',
    label: 'Webpage',
    description: 'Translate a page from a URL',
    icon: 'webpage',
  },
  {
    id: 'file',
    label: 'File',
    description: 'Translate a document',
    icon: 'file',
  },
]

const iconPaths = {
  sparkle:
    'M12 3l1.6 6.4L20 12l-6.4 2.6L12 21l-1.6-6.4L4 12l6.4-2.6L12 3z',
  text: 'M5 4h14v16H5z M8 8h8 M8 12h8 M8 16h5',
  webpage:
    'M3 5.5A2.5 2.5 0 0 1 5.5 3h13A2.5 2.5 0 0 1 21 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5v-13z M3 8h18 M7 5.5h.01 M10 5.5h.01 M13 5.5h.01',
  file: 'M6 3h8l5 5v13H6z M14 3v5h5 M9 13h7 M9 17h7',
  history:
    'M3 12a9 9 0 1 0 2.6-6.4L3 8 M3 3v5h5 M12 7v5l3 2',
  chevron: 'M9 18l6-6-6-6',
  swap: 'M7 7h13l-3-3 M17 17H4l3 3',
  download: 'M12 3v12 M7 10l5 5 5-5 M4 19v2h16v-2',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  upload: 'M12 16V4 M7 9l5-5 5 5 M4 16v4h16v-4',
  globe:
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3a14 14 0 0 1 0 18 M12 3a14 14 0 0 0 0 18',
  clock: 'M12 8v4l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
}

function Icon({ name, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d={iconPaths[name]}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  )
}

function LanguageSelect({
  label,
  value,
  onChange,
  languages,
  disabledLanguageCode,
  className = '',
  isSource = false,
}) {
  return (
    <label className={`language-select ${className}`}>
      <span className="language-label">{label}</span>
      <span className="select-wrap">
        <select value={value} onChange={(event) => onChange(event.target.value)}>
          {isSource && (
            <option value={DETECT_LANGUAGE}>Detect Language</option>
          )}
          {languages.map((language) => (
            <option
              disabled={language.code === disabledLanguageCode}
              key={language.code}
              value={language.code}
            >
              {language.name}
            </option>
          ))}
        </select>
        <span className="select-chevron" aria-hidden="true" />
      </span>
    </label>
  )
}

function App() {
  const [activeMode, setActiveMode] = useState('text')
  const [activePage, setActivePage] = useState('text')
  const [languages, setLanguages] = useState([])
  const [languageStatus, setLanguageStatus] = useState('loading')
  const [languageError, setLanguageError] = useState('')
  const [languageFetchVersion, setLanguageFetchVersion] = useState(0)
  const [languageValidationError, setLanguageValidationError] = useState('')
  const [sourceLanguage, setSourceLanguage] = useState(DETECT_LANGUAGE)
  const [targetLanguage, setTargetLanguage] = useState('')
  const [sourceText, setSourceText] = useState('')
  const [selectedFile, setSelectedFile] = useState('')
  const [detectionStatus, setDetectionStatus] = useState('idle')
  const [detectionMessage, setDetectionMessage] = useState('')
  const [backendStatus, setBackendStatus] = useState('checking')
  const [healthCheckVersion, setHealthCheckVersion] = useState(0)
  const detectionController = useRef(null)

  const showHistory = activePage === 'history'
  const activeModeDetails = modes.find((mode) => mode.id === activeMode)
  const sourceLanguageName = languages.find(
    (language) => language.code === sourceLanguage,
  )?.name
  const targetLanguageName = languages.find(
    (language) => language.code === targetLanguage,
  )?.name

  useEffect(() => {
    const controller = new AbortController()

    async function checkConnection() {
      try {
        await checkBackendHealth(controller.signal)
        setBackendStatus('connected')
      } catch {
        if (!controller.signal.aborted) {
          setBackendStatus('disconnected')
        }
      }
    }

    checkConnection()
    return () => controller.abort()
  }, [healthCheckVersion])

  useEffect(() => {
    const controller = new AbortController()

    async function loadLanguages() {
      setLanguageStatus('loading')

      try {
        const availableLanguages = await fetchLanguages(controller.signal)
        if (controller.signal.aborted) {
          return
        }

        setLanguages(availableLanguages)
        setSourceLanguage(DETECT_LANGUAGE)
        const hindi = availableLanguages.find(
          (language) => language.name.toLowerCase() === 'hindi',
        )
        setTargetLanguage((hindi ?? availableLanguages[0]).code)
        setLanguageError('')
        setLanguageValidationError('')
        setLanguageStatus('loaded')
      } catch (error) {
        if (!controller.signal.aborted) {
          setLanguages([])
          setSourceLanguage(DETECT_LANGUAGE)
          setTargetLanguage('')
          setLanguageError(
            error instanceof Error ? error.message : 'Unknown request error',
          )
          setLanguageStatus('error')
        }
      }
    }

    loadLanguages()
    return () => controller.abort()
  }, [languageFetchVersion])

  useEffect(
    () => () => detectionController.current?.abort(),
    [],
  )

  function selectNavigation(itemId) {
    setActivePage(itemId)
    if (itemId !== 'history') {
      setActiveMode(itemId)
    }
  }

  function checkConnectionAgain() {
    setBackendStatus('checking')
    setHealthCheckVersion((version) => version + 1)
  }

  function retryLanguageLoad() {
    setLanguageStatus('loading')
    setLanguageFetchVersion((version) => version + 1)
  }

  function resetDetectionMessage() {
    detectionController.current?.abort()
    detectionController.current = null
    setDetectionStatus('idle')
    setDetectionMessage('')
  }

  function changeSourceText(text) {
    setSourceText(text)
    resetDetectionMessage()
  }

  async function detectSourceLanguage() {
    if (!sourceText.trim()) {
      setDetectionStatus('error')
      setDetectionMessage('Enter text before detecting its language.')
      return
    }

    const controller = new AbortController()
    detectionController.current = controller
    setDetectionStatus('loading')
    setDetectionMessage('Detecting language...')

    try {
      const result = await detectLanguage(sourceText, controller.signal)
      if (controller.signal.aborted) {
        return
      }

      if (result.is_uncertain || !result.language_code) {
        setDetectionStatus('uncertain')
        setDetectionMessage(
          'Language detection is uncertain. Please select the source language manually.',
        )
        return
      }

      const existingLanguage = languages.find(
        (language) => language.code === result.language_code,
      )
      const detectedLanguage = existingLanguage ?? {
        code: result.language_code,
        name: result.language_name,
      }
      const availableLanguages = existingLanguage
        ? languages
        : [...languages, detectedLanguage]

      if (!existingLanguage) {
        setLanguages(availableLanguages)
      }

      let message = `Detected ${detectedLanguage.name}`
      if (typeof result.confidence === 'number') {
        message += ` with ${Math.round(result.confidence * 100)}% confidence`
      }
      message += '.'

      if (targetLanguage === detectedLanguage.code) {
        const alternativeTarget = availableLanguages.find(
          (language) => language.code !== detectedLanguage.code,
        )

        if (!alternativeTarget) {
          setDetectionStatus('error')
          setDetectionMessage(
            `Detected ${detectedLanguage.name}, but no different target language is available. Select another target language first.`,
          )
          return
        }

        setTargetLanguage(alternativeTarget.code)
        message += ` Target changed to ${alternativeTarget.name} so the source and target are different.`
      }

      setSourceLanguage(detectedLanguage.code)
      setLanguageValidationError('')
      setDetectionStatus('success')
      setDetectionMessage(message)
    } catch (error) {
      if (!controller.signal.aborted) {
        setDetectionStatus('error')
        setDetectionMessage(
          `Could not detect the language. ${
            error instanceof Error ? error.message : 'Please try again.'
          }`,
        )
      }
    } finally {
      if (detectionController.current === controller) {
        detectionController.current = null
      }
    }
  }

  function changeSourceLanguage(languageCode) {
    if (
      languageCode !== DETECT_LANGUAGE &&
      languageCode === targetLanguage
    ) {
      setLanguageValidationError(
        'Source and target languages must be different.',
      )
      return
    }

    resetDetectionMessage()
    setLanguageValidationError('')
    setSourceLanguage(languageCode)
  }

  function changeTargetLanguage(languageCode) {
    if (languageCode === sourceLanguage) {
      setLanguageValidationError(
        'Source and target languages must be different.',
      )
      return
    }

    resetDetectionMessage()
    setLanguageValidationError('')
    setTargetLanguage(languageCode)
  }

  function swapLanguages() {
    resetDetectionMessage()

    if (sourceLanguage === DETECT_LANGUAGE) {
      const nextTarget =
        languages.find(
          (language) =>
            language.code !== targetLanguage &&
            language.name.toLowerCase() === 'english',
        ) ?? languages.find((language) => language.code !== targetLanguage)

      if (!nextTarget) {
        setLanguageValidationError(
          'At least two languages are required to swap languages.',
        )
        return
      }

      setLanguageValidationError('')
      setSourceLanguage(targetLanguage)
      setTargetLanguage(nextTarget.code)
      return
    }

    setLanguageValidationError('')
    setSourceLanguage(targetLanguage)
    setTargetLanguage(sourceLanguage)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#dashboard" aria-label="AI Translate home">
          <span className="brand-mark">
            <Icon name="sparkle" />
          </span>
          <span>
            AI <strong>Translate</strong>
          </span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              aria-current={activePage === item.id ? 'page' : undefined}
              className={`nav-link ${activePage === item.id ? 'is-active' : ''}`}
              key={item.id}
              onClick={() => selectNavigation(item.id)}
              type="button"
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {activePage === item.id && (
                <span className="nav-indicator" aria-hidden="true" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-icon">
              <Icon name="sparkle" />
            </div>
            <p className="plan-title">Your words go further</p>
            <p className="plan-description">
              Translate naturally across languages.
            </p>
            <span className="plan-badge">Translation workspace</span>
          </div>
          <button className="profile-button" type="button">
            <span className="avatar">JD</span>
            <span className="profile-copy">
              <strong>Jordan Davis</strong>
              <small>Personal workspace</small>
            </span>
            <span className="profile-menu" aria-hidden="true">•••</span>
          </button>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <Icon name="chevron" />
            <strong>{showHistory ? 'Translation History' : 'Translator'}</strong>
          </div>
          <div className="backend-status">
            <span
              aria-live="polite"
              className={`backend-status-label backend-status-label-${backendStatus}`}
              role="status"
            >
              <span className="status-dot" />
              {backendStatus === 'connected'
                ? 'Backend Connected'
                : backendStatus === 'disconnected'
                  ? 'Backend Disconnected'
                  : 'Checking backend...'}
            </span>
            <button
              className="backend-check-button"
              disabled={backendStatus === 'checking'}
              onClick={checkConnectionAgain}
              type="button"
            >
              {backendStatus === 'checking' ? 'Checking...' : 'Check again'}
            </button>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <p className="eyebrow">YOUR MULTILINGUAL WORKSPACE</p>
              <h1>AI Translation Platform</h1>
              <p className="page-description">
                Break language barriers with clear, natural translations.
              </p>
            </div>
            <div className="heading-decoration" aria-hidden="true">
              <span className="decoration-orb orb-one" />
              <span className="decoration-orb orb-two" />
              <Icon name="globe" />
            </div>
          </section>

          {showHistory ? (
            <section className="history-panel">
              <div className="section-heading">
                <div>
                  <h2>Translation History</h2>
                  <p>Your recent translations will appear here.</p>
                </div>
              </div>
              <div className="history-empty">
                <span className="empty-icon">
                  <Icon name="clock" />
                </span>
                <h3>No translations yet</h3>
                <p>
                  Translations you create will be saved here for quick access.
                </p>
                <button
                  className="secondary-button"
                  onClick={() => selectNavigation('text')}
                  type="button"
                >
                  Start translating
                </button>
              </div>
            </section>
          ) : (
            <>
              <section className="mode-section" aria-label="Translation mode">
                <div className="section-heading">
                  <div>
                    <h2>What would you like to translate?</h2>
                    <p>Choose a translation mode to get started.</p>
                  </div>
                  <span className="mode-count">3 modes</span>
                </div>
                <div className="mode-grid">
                  {modes.map((mode) => (
                    <button
                      aria-pressed={activeMode === mode.id}
                      className={`mode-card ${activeMode === mode.id ? 'is-selected' : ''}`}
                      key={mode.id}
                      onClick={() => selectNavigation(mode.id)}
                      type="button"
                    >
                      <span className={`mode-icon mode-icon-${mode.id}`}>
                        <Icon name={mode.icon} />
                      </span>
                      <span className="mode-copy">
                        <strong>{mode.label}</strong>
                        <small>{mode.description}</small>
                      </span>
                      <Icon name="chevron" className="mode-chevron" />
                    </button>
                  ))}
                </div>
              </section>

              <section className="translator-panel" aria-label={`${activeModeDetails.label} translator`}>
                <div className="translator-heading">
                  <div>
                    <h2>{activeModeDetails.label} translation</h2>
                    <p>
                      {activeMode === 'text'
                        ? 'Enter your text and choose the languages.'
                        : activeMode === 'webpage'
                          ? 'Add a webpage URL and choose the languages.'
                          : 'Select a document and choose the languages.'}
                    </p>
                  </div>
                  <span className="secure-note">
                    <span className="secure-dot" />
                    Frontend preview
                  </span>
                </div>

                {languageStatus === 'loaded' ? (
                  <>
                    <div className="language-toolbar">
                      <div className="source-language-group">
                        <LanguageSelect
                          className="source-language-select"
                          disabledLanguageCode={targetLanguage}
                          isSource
                          label="Translate from"
                          languages={languages}
                          onChange={changeSourceLanguage}
                          value={sourceLanguage}
                        />
                        {sourceLanguage === DETECT_LANGUAGE && (
                          <button
                            aria-label="Detect language from text"
                            aria-busy={detectionStatus === 'loading'}
                            className="detect-language-button"
                            disabled={detectionStatus === 'loading'}
                            onClick={detectSourceLanguage}
                            type="button"
                          >
                            {detectionStatus === 'loading' ? (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="detect-spinner"
                                />
                                Detecting...
                              </>
                            ) : (
                              'Detect'
                            )}
                          </button>
                        )}
                      </div>
                      <button
                        aria-label="Swap source and target languages"
                        className="swap-button"
                        onClick={swapLanguages}
                        type="button"
                      >
                        <Icon name="swap" />
                      </button>
                      <LanguageSelect
                        className="target-language-select"
                        disabledLanguageCode={sourceLanguage}
                        label="Translate to"
                        languages={languages}
                        onChange={changeTargetLanguage}
                        value={targetLanguage}
                      />
                      <span className="language-hint">
                        <Icon name="globe" />
                        Multiple languages
                      </span>
                    </div>
                    {detectionMessage && (
                      <p
                        aria-live="polite"
                        className={`language-detection-message language-detection-${detectionStatus}`}
                        role={
                          detectionStatus === 'error' ||
                          detectionStatus === 'uncertain'
                            ? 'alert'
                            : 'status'
                        }
                      >
                        {detectionMessage}
                      </p>
                    )}
                    <p
                      className={
                        languageValidationError
                          ? 'language-validation-error'
                          : 'language-validation-hint'
                      }
                      role={languageValidationError ? 'alert' : undefined}
                    >
                      {languageValidationError ||
                        'Source and target languages must be different.'}
                    </p>
                  </>
                ) : (
                  <div
                    aria-live="polite"
                    className={`language-load-state language-load-state-${languageStatus}`}
                    role={languageStatus === 'error' ? 'alert' : 'status'}
                  >
                    <span>
                      {languageStatus === 'loading'
                        ? 'Loading available languages...'
                        : `Could not load languages. ${languageError}`}
                    </span>
                    {languageStatus === 'error' && (
                      <button
                        className="language-retry-button"
                        onClick={retryLanguageLoad}
                        type="button"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}

                <div className="translation-columns">
                  <div className="translation-card input-card">
                    <div className="card-header">
                      <div>
                        <span className="card-kicker">SOURCE</span>
                        <h3>
                          {activeMode === 'text'
                            ? 'Your text'
                            : activeMode === 'webpage'
                              ? 'Webpage URL'
                              : 'Your document'}
                        </h3>
                      </div>
                      <span className="language-chip">
                        {sourceLanguage === DETECT_LANGUAGE
                          ? 'Detect Language'
                          : sourceLanguageName ?? 'Unavailable'}
                      </span>
                    </div>

                    {activeMode === 'text' ? (
                      <textarea
                        aria-label="Text to translate"
                        className="source-textarea"
                        maxLength={5000}
                        onChange={(event) => changeSourceText(event.target.value)}
                        placeholder="Type or paste your text here..."
                        value={sourceText}
                      />
                    ) : activeMode === 'webpage' ? (
                      <div className="mode-input-content">
                        <span className="large-input-icon">
                          <Icon name="webpage" />
                        </span>
                        <label className="field-label" htmlFor="webpage-url">
                          Paste a webpage link
                        </label>
                        <input
                          className="url-input"
                          id="webpage-url"
                          placeholder="https://example.com/page"
                          type="url"
                        />
                        <p className="field-help">
                          Enter the address of the page you want to translate.
                        </p>
                      </div>
                    ) : (
                      <div className="mode-input-content file-content">
                        <span className="large-input-icon">
                          <Icon name="upload" />
                        </span>
                        <input
                          accept=".pdf,.docx,.txt"
                          className="visually-hidden"
                          id="file-upload"
                          onChange={(event) =>
                            setSelectedFile(event.target.files?.[0]?.name ?? '')
                          }
                          type="file"
                        />
                        <label className="field-label" htmlFor="file-upload">
                          Choose a document to translate
                        </label>
                        <p className="field-help">
                          Select a supported document from your device.
                        </p>
                        <label className="upload-button" htmlFor="file-upload">
                          <Icon name="upload" />
                          Choose a file
                        </label>
                        <span className="file-types">
                          {selectedFile || 'PDF, DOCX, and TXT documents'}
                        </span>
                      </div>
                    )}

                    <div className="input-footer">
                      {activeMode === 'text' ? (
                        <>
                          <span>{sourceText.length.toLocaleString()} / 5,000</span>
                          <span className="input-footer-note">
                            Translation service not connected
                          </span>
                        </>
                      ) : (
                        <>
                          <span>
                            {activeMode === 'webpage'
                              ? 'Webpage content will be translated'
                              : 'Supported document formats'}
                          </span>
                          <span className="input-footer-note">Files are not uploaded</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="translation-card output-card">
                    <div className="card-header">
                      <div>
                        <span className="card-kicker">TRANSLATION</span>
                        <h3>Translated text</h3>
                      </div>
                      <div className="output-actions">
                        <span className="language-chip target-chip">
                          {targetLanguageName ?? 'Unavailable'}
                        </span>
                        <button
                          className="download-button"
                          disabled
                          type="button"
                        >
                          <Icon name="download" />
                          Download
                        </button>
                      </div>
                    </div>
                    <div className="translation-output" aria-live="polite">
                      <div className="output-placeholder">
                        <span className="output-placeholder-icon">
                          <Icon name="sparkle" />
                        </span>
                        <p>Your translation will appear here</p>
                        <span>
                          This preview shows where translated text will appear.
                        </span>
                      </div>
                    </div>
                    <div className="input-footer output-footer">
                      <span>Ready when you are</span>
                      <span className="output-status">
                        <span className="status-dot" />
                        Preview only
                      </span>
                    </div>
                  </div>
                </div>

                <div className="translate-footer">
                  <span className="translate-tip">
                    <Icon name="sparkle" />
                    Translation engine not connected yet
                  </span>
                  <button className="translate-button" type="button">
                    Translate {activeModeDetails.label.toLowerCase()}
                    <Icon name="arrow" />
                  </button>
                </div>
              </section>

              <div className="bottom-note">
                <span>Built for clear communication, everywhere.</span>
                <span>AI Translate | 2026</span>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
