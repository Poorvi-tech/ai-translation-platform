const API_BASE_URL = 'http://localhost:8000'

async function getJson(path, signal) {
  const response = await fetch(`${API_BASE_URL}${path}`, { signal })

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }

  return response.json()
}

// Check that the backend health endpoint responds with a healthy status.
export async function checkBackendHealth(signal) {
  const health = await getJson('/health', signal)
  if (health.status !== 'healthy') {
    throw new Error('Backend reported an unhealthy status')
  }

  return health
}

// Load languages in the { code, name } format provided by the backend.
export async function fetchLanguages(signal) {
  const languages = await getJson('/api/v1/languages', signal)
  const hasValidLanguages =
    Array.isArray(languages) &&
    languages.length > 0 &&
    languages.every(
      (language) =>
        language &&
        typeof language.code === 'string' &&
        language.code.trim() &&
        typeof language.name === 'string' &&
        language.name.trim(),
    )

  if (!hasValidLanguages) {
    throw new Error('The language list response is invalid or empty')
  }

  const languageCodes = languages.map((language) => language.code)
  if (new Set(languageCodes).size !== languageCodes.length) {
    throw new Error('The language list contains duplicate language codes')
  }

  return languages
}

// Ask the backend to identify the language of text entered by the user.
export async function detectLanguage(text, signal) {
  const response = await fetch(`${API_BASE_URL}/api/v1/detect-language`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal,
  })

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }

  const result = await response.json()
  const hasValidConfidence =
    result?.confidence === null ||
    (typeof result?.confidence === 'number' &&
      Number.isFinite(result.confidence))
  const hasValidLanguageCode =
    result?.language_code === null || typeof result?.language_code === 'string'

  if (
    !result ||
    typeof result !== 'object' ||
    !hasValidConfidence ||
    !hasValidLanguageCode ||
    typeof result.language_name !== 'string' ||
    typeof result.is_uncertain !== 'boolean'
  ) {
    throw new Error('The language detection response is invalid')
  }

  return result
}
