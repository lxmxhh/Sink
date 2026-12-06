import { afterAll, describe, expect, it, vi } from 'vitest'
import { buildSocialLinks, SOCIAL_PLATFORMS } from '../../shared/utils/social-links'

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
afterAll(() => {
  for (const [key, descriptor] of Object.entries(globals)) {
    if (descriptor)
      Object.defineProperty(globalThis, key, descriptor)
    else
      Reflect.deleteProperty(globalThis, key)
  }
})

const input = {
  url: 'https://esportspulse.com/worlds-preview/',
  slug: ' worlds ',
  campaign: '',
  platforms: SOCIAL_PLATFORMS.map(platform => platform.id),
}

describe('social link candidates', () => {
  it('maps four platform suffixes and campaign fallback', () => {
    const links = buildSocialLinks(input)
    expect(links.map(link => link.slug)).toEqual(['worlds-x', 'worlds-fb', 'worlds-ig', 'worlds-li'])
    for (const link of links) {
      const url = new URL(link.url)
      expect(url.searchParams.get('utm_source')).toBe(link.platform)
      expect(url.searchParams.get('utm_medium')).toBe('social')
      expect(url.searchParams.get('utm_campaign')).toBe('worlds')
    }
  })

  it('replaces managed UTM keys but preserves other parameters and fragments', () => {
    const [link] = buildSocialLinks({
      ...input,
      platforms: ['linkedin'],
      url: `${input.url}?a=1&a=2&utm_source=old&utm_source=duplicate&utm_medium=email&utm_campaign=old&utm_content=hero&utm_term=final#overview`,
      campaign: ' Worlds & 总决赛 ',
    })
    const url = new URL(link!.url)
    expect(url.searchParams.getAll('a')).toEqual(['1', '2'])
    expect(url.searchParams.getAll('utm_source')).toEqual(['linkedin'])
    expect(url.searchParams.get('utm_medium')).toBe('social')
    expect(url.searchParams.get('utm_campaign')).toBe('Worlds & 总决赛')
    expect(url.searchParams.get('utm_content')).toBe('hero')
    expect(url.searchParams.get('utm_term')).toBe('final')
    expect(url.hash).toBe('#overview')
  })

  it('deduplicates platform selections and uses canonical order', () => {
    expect(buildSocialLinks({ ...input, platforms: ['linkedin', 'x', 'x'] }).map(link => link.platform)).toEqual(['x', 'linkedin'])
  })

  it.each(['', 'not-url', 'ftp://example.com/file', 'javascript:alert(1)'])('rejects article URL %s', (url) => {
    expect(() => buildSocialLinks({ ...input, url })).toThrow('Invalid social link url')
  })

  it.each(['', ' ', 'bad--slug', '../path', 'bad slug', 'a'.repeat(2047)])('rejects an invalid or oversized final slug', (slug) => {
    expect(() => buildSocialLinks({ ...input, slug })).toThrow('Invalid social link slug')
  })

  it('rejects an empty platform selection', () => {
    expect(() => buildSocialLinks({ ...input, platforms: [] })).toThrow('Invalid social link platforms')
  })

  it('validates URL size after adding encoded UTM parameters', () => {
    expect(() => buildSocialLinks({ ...input, campaign: '总'.repeat(300) })).toThrow('Invalid social link url')
  })
})
