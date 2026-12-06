import type { Link } from '../../shared/schemas/link'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { useSocialLinkBatch } from '../../app/composables/useSocialLinkBatch'

const globals = vi.hoisted(() => {
  const descriptors = {
    useAppConfig: Object.getOwnPropertyDescriptor(globalThis, 'useAppConfig'),
    useRuntimeConfig: Object.getOwnPropertyDescriptor(globalThis, 'useRuntimeConfig'),
  }
  Object.assign(globalThis, {
    useAppConfig: () => ({ slugRegex: /^[a-z0-9]+(?:-[a-z0-9]+)*$/i }),
    useRuntimeConfig: () => ({ public: { slugDefaultLength: '6' } }),
  })
  return descriptors
})
const api = vi.hoisted(() => ({ request: vi.fn() }))
vi.mock('@/utils/api', () => ({ useAPI: api.request }))
afterAll(() => {
  for (const [key, descriptor] of Object.entries(globals)) {
    if (descriptor)
      Object.defineProperty(globalThis, key, descriptor)
    else
      Reflect.deleteProperty(globalThis, key)
  }
})

const input = { url: 'https://example.com/article?keep=yes#part', slug: 'worlds', campaign: '', platforms: ['x', 'linkedin'] as const }
function values() {
  return { ...input, platforms: [...input.platforms] }
}
const saved = { id: 'saved', url: input.url, slug: 'worlds-x', createdAt: 1, updatedAt: 1, tags: [] } satisfies Link

describe('social link batch', () => {
  it('uses the authenticated create API without automatic mutation retries', async () => {
    api.request.mockResolvedValue({ link: saved })
    const batch = useSocialLinkBatch()
    await batch.start({ ...values(), platforms: ['x'] })
    expect(api.request).toHaveBeenCalledOnce()
    expect(api.request).toHaveBeenCalledWith('/api/link/create', {
      method: 'POST',
      body: { slug: 'worlds-x', url: 'https://example.com/article?keep=yes&utm_source=x&utm_medium=social&utm_campaign=worlds#part' },
      retry: 0,
      timeout: 30_000,
    })
  })

  it('continues after conflicts and retries only failed rows', async () => {
    const create = vi.fn().mockRejectedValueOnce({ status: 409 }).mockResolvedValueOnce(saved).mockResolvedValueOnce(saved)
    const onCreated = vi.fn()
    const batch = useSocialLinkBatch({ create, onCreated })
    await batch.start(values())
    expect(batch.rows.value.map(row => row.status)).toEqual(['failed', 'success'])
    expect(batch.rows.value[0]?.error).toBe('conflict')
    expect(batch.successCount.value).toBe(1)
    await batch.retry()
    expect(create.mock.calls.map(([candidate]) => candidate.slug)).toEqual(['worlds-x', 'worlds-li', 'worlds-x'])
    expect(batch.successCount.value).toBe(2)
    expect(batch.failedCount.value).toBe(0)
    expect(onCreated).toHaveBeenCalledTimes(2)
    await batch.start(values())
    await batch.retry()
    expect(create).toHaveBeenCalledTimes(3)
  })

  it('freezes the snapshot and locks reset, duplicate start, and retry while pending', async () => {
    let resolve!: (link: Link) => void
    const pending = new Promise<Link>((done) => {
      resolve = done
    })
    const create = vi.fn().mockReturnValueOnce(pending).mockResolvedValueOnce(saved)
    const batch = useSocialLinkBatch({ create })
    const draft = values()
    const running = batch.start(draft)
    draft.slug = 'changed'
    draft.url = 'https://changed.example.com'
    draft.platforms.splice(0)
    batch.reset()
    await batch.start(values())
    await batch.retry()
    expect(batch.running.value).toBe(true)
    expect(create).toHaveBeenCalledTimes(1)
    resolve(saved)
    await running
    expect(create.mock.calls[1]?.[0].slug).toBe('worlds-li')
    expect(create.mock.calls[1]?.[0].url).toContain('keep=yes')
    expect(batch.running.value).toBe(false)
    batch.reset()
    expect(batch.submitted.value).toBe(false)
  })

  it('does not infer success after a lost response and a conflict on retry', async () => {
    const create = vi.fn().mockRejectedValueOnce(new Error('Lost response')).mockResolvedValueOnce(saved).mockRejectedValueOnce({ statusCode: 409 })
    const batch = useSocialLinkBatch({ create })
    await batch.start(values())
    expect(batch.rows.value[0]?.error).toBe('request_failed')
    await batch.retry()
    expect(batch.rows.value[0]?.error).toBe('conflict')
    expect(batch.successCount.value).toBe(1)
  })

  it('rejects invalid input before any request', async () => {
    const create = vi.fn()
    const batch = useSocialLinkBatch({ create })
    await expect(batch.start({ ...values(), platforms: [] })).rejects.toThrow()
    expect(create).not.toHaveBeenCalled()
    expect(batch.running.value).toBe(false)
    expect(batch.rows.value).toEqual([])
  })
})
