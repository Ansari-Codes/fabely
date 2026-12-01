export interface ColorSwatch {
  name: string
  color: string
}

export const THEME_SWATCHES: ColorSwatch[] = [
  { name: 'Sky Blue', color: '#59AFFF' },
  { name: 'Azure', color: '#3798F5' },
  { name: 'Indigo', color: '#6366F1' },
  { name: 'Violet', color: '#7868E6' },
  { name: 'Purple', color: '#A855F7' },
  { name: 'Pink', color: '#EC4899' },
  { name: 'Rose', color: '#F43F5E' },
  { name: 'Red', color: '#EF4444' },
  { name: 'Orange', color: '#F97316' },
  { name: 'Amber', color: '#F59E0B' },
  { name: 'Emerald', color: '#10B981' },
  { name: 'Teal', color: '#14B8A6' },
  { name: 'Cyan', color: '#06B6D4' },
  { name: 'Slate', color: '#64748B' },
  { name: 'Charcoal', color: '#334155' },
  { name: 'Black', color: '#111827' },
  { name: 'Mint', color: '#34D399' },
  { name: 'Coral', color: '#FB7185' },
]

export function formatHexColor(raw: string): string {
  const cleaned = raw.trim().replace(/[^0-9a-fA-F]/g, '')
  if (cleaned.length === 3) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('')
    return `#${expanded.toUpperCase()}`
  }
  if (cleaned.length >= 6) {
    return `#${cleaned.slice(0, 6).toUpperCase()}`
  }
  return '#59AFFF'
}
