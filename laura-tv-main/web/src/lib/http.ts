import { API_BASE_URL } from './config'
import { serverStatus } from './status'
import { reportServer } from './health'

export class ApiError extends Error {
  status: number
  code?: string
  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

let pending = 0
let wakeTimer: ReturnType<typeof setTimeout> | undefined

function begin() {
  pending++
  if (pending === 1) {
    wakeTimer = setTimeout(() => {
      serverStatus.waking(true)
      reportServer('ibrax-api', false) // LauraAdmin sees the media server was slow to answer
    }, 3000)
  }
}
function end() {
  pending = Math.max(0, pending - 1)
  if (pending === 0) {
    clearTimeout(wakeTimer)
    serverStatus.waking(false)
  }
}

interface Options { signal?: AbortSignal; timeoutMs?: number; retries?: number }

/**
 * GET against the LauraTV media API with a timeout, retries for network/5xx errors, and a
 * "waking up" signal when the (free-tier) server is slow to answer.
 */
export async function apiGet<T = any>(path: string, opts: Options = {}): Promise<T> {
  const retries = opts.retries ?? 2
  const timeoutMs = opts.timeoutMs ?? 20000
  let lastError: unknown

  begin()
  try {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), timeoutMs)
      const onAbort = () => ctrl.abort()
      opts.signal?.addEventListener('abort', onAbort)
      try {
        const res = await fetch(`${API_BASE_URL}${path}`, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
        if (res.ok) {
          serverStatus.failed(false)
          return (await res.json()) as T
        }
        let code: string | undefined
        let message = `Request failed (${res.status})`
        try {
          const body = await res.json()
          code = body?.error?.code ?? body?.code
          message = body?.error?.message ?? body?.message ?? message
        } catch { /* not json */ }
        const err = new ApiError(message, res.status, code)
        // 4xx are answers, not outages. Don't retry them.
        if (res.status < 500 && res.status !== 429) throw err
        lastError = err
      } catch (e) {
        if (opts.signal?.aborted) throw e
        if (e instanceof ApiError && e.status < 500 && e.status !== 429) throw e
        lastError = e
      } finally {
        clearTimeout(timer)
        opts.signal?.removeEventListener('abort', onAbort)
      }
      if (attempt < retries) await sleep(800 * (attempt + 1))
    }
  } finally {
    end()
  }
  serverStatus.failed(true)
  reportServer('ibrax-api', false)
  throw lastError instanceof Error ? lastError : new Error('Network error')
}

export const isNotFound = (e: unknown) => e instanceof ApiError && e.status === 404

/**
 * Pokes the server as soon as the site opens, so a sleeping free-tier server starts waking before the
 * first real request. The waking toast shows if it takes more than a few seconds.
 */
export function warmUp() {
  const origin = API_BASE_URL.replace(/\/api\/v\d+$/, '')
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 75000)
  begin()
  fetch(`${origin}/health`, { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal })
    .catch(() => {})
    .finally(() => { clearTimeout(t); end() })
}
