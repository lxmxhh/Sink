import type { Link } from '#shared/schemas/link'
import type { SocialLinkCandidate, SocialLinkInput } from '#shared/utils/social-links'
import { computed, ref } from 'vue'
import { buildSocialLinks } from '#shared/utils/social-links'
import { useAPI } from '@/utils/api'

export interface SocialLinkResult extends SocialLinkCandidate {
  status: 'pending' | 'running' | 'success' | 'failed'
  error?: 'conflict' | 'request_failed'
}

export function useSocialLinkBatch(options: {
  create?: (candidate: SocialLinkCandidate) => Promise<Link>
  onCreated?: (link: Link) => void
} = {}) {
  const rows = ref<SocialLinkResult[]>([])
  const running = ref(false)
  const submitted = computed(() => rows.value.length > 0)
  const successCount = computed(() => rows.value.filter(row => row.status === 'success').length)
  const failedCount = computed(() => rows.value.filter(row => row.status === 'failed').length)
  const create = options.create ?? (async (candidate: SocialLinkCandidate) => {
    const { link } = await useAPI<{ link: Link }>('/api/link/create', {
      method: 'POST',
      body: { url: candidate.url, slug: candidate.slug },
      retry: 0,
      timeout: 30_000,
    })
    return link
  })

  async function run(targets: SocialLinkResult[]) {
    running.value = true
    try {
      for (const row of targets) {
        row.status = 'running'
        row.error = undefined
        let created: Link
        try {
          created = await create({ platform: row.platform, name: row.name, slug: row.slug, url: row.url })
          row.status = 'success'
        }
        catch (error) {
          const status = error && typeof error === 'object'
            ? ('status' in error ? error.status : 'statusCode' in error ? error.statusCode : undefined)
            : undefined
          row.status = 'failed'
          row.error = status === 409 ? 'conflict' : 'request_failed'
          continue
        }
        options.onCreated?.(created)
      }
    }
    finally {
      running.value = false
    }
  }

  async function start(input: SocialLinkInput) {
    if (running.value || submitted.value)
      return
    rows.value = buildSocialLinks(input).map(candidate => ({ ...candidate, status: 'pending' }))
    await run(rows.value)
  }

  async function retry() {
    if (running.value)
      return
    await run(rows.value.filter(row => row.status === 'failed'))
  }

  function reset() {
    if (!running.value)
      rows.value = []
  }

  return { rows, running, submitted, successCount, failedCount, start, retry, reset }
}
