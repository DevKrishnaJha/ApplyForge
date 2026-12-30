
import type { Insight, InsightStatus } from '../types/insight'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

const SESSION_KEY = 'applyforge_session_token'

let sessionPromise: Promise<string> | null = null

type SessionResponse = {
  session_token: string
  token_type: string
}

async function createSession(): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error('Could not create an ApplyForge session.')
  }

  const data: SessionResponse = await response.json()
  localStorage.setItem(SESSION_KEY, data.session_token)

  return data.session_token
}

export async function getSessionToken(): Promise<string> {
  const existingToken = localStorage.getItem(SESSION_KEY)

  if (existingToken) return existingToken

  if (!sessionPromise) {
    sessionPromise = createSession().finally(() => {
      sessionPromise = null
    })
  }

  return sessionPromise
}

async function readError(response: Response): Promise<string> {
  let message = `Request failed (${response.status}).`

  try {
    const errorData = await response.json()

    if (typeof errorData.detail === 'string') {
      message = errorData.detail
    }
  } catch {
    // Keep the default message.
  }

  return message
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let token = await getSessionToken()

  const sendRequest = (sessionToken: string) =>
    fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
        Authorization: `Bearer ${sessionToken}`,
      },
    })

  let response = await sendRequest(token)

  if (response.status === 401) {
    localStorage.removeItem(SESSION_KEY)
    token = await createSession()
    response = await sendRequest(token)
  }

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export async function apiUpload<T>(
  path: string,
  file: File,
  consentToAiProcessing: boolean,
): Promise<T> {
  const formData = new FormData()

  formData.append('file', file)
  formData.append(
    'consent_to_ai_processing',
    String(consentToAiProcessing),
  )

  let token = await getSessionToken()

  const sendRequest = (sessionToken: string) =>
    fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
      body: formData,
    })

  let response = await sendRequest(token)

  if (response.status === 401) {
    localStorage.removeItem(SESSION_KEY)
    token = await createSession()
    response = await sendRequest(token)
  }

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  return response.json() as Promise<T>
}

// ==========================================
// HIDDEN INSIGHTS API
// ==========================================

export function getInsights(): Promise<Insight[]> {
  return apiRequest<Insight[]>('/api/insights')
}

export function generateInsights(): Promise<Insight[]> {
  return apiRequest<Insight[]>('/api/insights/generate', {
    method: 'POST',
  })
}

export function updateInsightStatus(
  id: number,
  status: InsightStatus,
): Promise<Insight> {
  return apiRequest<Insight>(`/api/insights/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function correctInsight(
  id: number,
  corrected_description: string,
): Promise<Insight> {
  return apiRequest<Insight>(`/api/insights/${id}/correction`, {
    method: 'PATCH',
    body: JSON.stringify({ corrected_description }),
  })
}
