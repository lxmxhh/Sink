import { SlugSchema, UrlSchema } from '../schemas/link'

export const SOCIAL_PLATFORMS = [
  { id: 'x', name: 'X', suffix: '-x' },
  { id: 'facebook', name: 'Facebook', suffix: '-fb' },
  { id: 'instagram', name: 'Instagram', suffix: '-ig' },
  { id: 'linkedin', name: 'LinkedIn', suffix: '-li' },
] as const

export type SocialPlatform = typeof SOCIAL_PLATFORMS[number]['id']

export interface SocialLinkInput {
  url: string
  slug: string
  campaign: string
  platforms: SocialPlatform[]
}

export interface SocialLinkCandidate {
  platform: SocialPlatform
  name: string
  slug: string
  url: string
}

export class SocialLinkValidationError extends Error {
  constructor(public field: 'url' | 'slug' | 'platforms') {
    super(`Invalid social link ${field}`)
  }
}

export function buildSocialLinks(input: SocialLinkInput): SocialLinkCandidate[] {
  const parsed = UrlSchema.safeParse(input.url)
  if (!parsed.success || !/^https?:\/\//i.test(parsed.data))
    throw new SocialLinkValidationError('url')

  const slug = input.slug.trim()
  if (!slug || !SlugSchema.safeParse(slug).success)
    throw new SocialLinkValidationError('slug')

  const selected = SOCIAL_PLATFORMS.filter(platform => input.platforms.includes(platform.id))
  if (!selected.length || input.platforms.some(id => !SOCIAL_PLATFORMS.some(platform => platform.id === id)))
    throw new SocialLinkValidationError('platforms')

  return selected.map((platform) => {
    const finalSlug = `${slug}${platform.suffix}`
    if (!SlugSchema.safeParse(finalSlug).success)
      throw new SocialLinkValidationError('slug')

    const url = new URL(parsed.data)
    url.searchParams.set('utm_source', platform.id)
    url.searchParams.set('utm_medium', 'social')
    url.searchParams.set('utm_campaign', input.campaign.trim() || slug)
    if (!UrlSchema.safeParse(url.href).success)
      throw new SocialLinkValidationError('url')

    return { platform: platform.id, name: platform.name, slug: finalSlug, url: url.href }
  })
}
