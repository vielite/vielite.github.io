import type { IconMap, SocialLink, Site } from '@/types'

export const SITE: Site = {
  title: "vielite's blog",
  description: 'Disclosed vulnerability writeups and audit notes.',
  href: 'https://vielite.github.io/',
  author: 'vielite',
  locale: 'en-US',
  featuredPostCount: 3,
  postsPerPage: 6,
}

export const NAV_LINKS: SocialLink[] = [
  { href: '/blog', label: 'blog' },
  { href: '/resume', label: 'resume' },
  { href: '/about', label: 'about' },
  { href: '/tags', label: 'tags' },
]

export const SOCIAL_LINKS: SocialLink[] = []

export const ICON_MAP: IconMap = {
  Website: 'lucide:globe',
  GitHub: 'lucide:github',
  LinkedIn: 'lucide:linkedin',
  Twitter: 'lucide:twitter',
  X: 'lucide:twitter',
  Email: 'lucide:mail',
  RSS: 'lucide:rss',
}
