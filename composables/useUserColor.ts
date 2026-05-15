const USER_COLORS = [
  '#2563eb',
  '#16a34a',
  '#dc2626',
  '#7c3aed',
  '#ea580c',
  '#0891b2',
  '#be123c',
  '#4f46e5',
  '#15803d',
  '#9333ea'
]

export function useUserColor() {
  const generateUserColor = (seed?: string | null): string => {
    const safeSeed = String(seed || 'collabnote-user')
    let hash = 0

    for (let i = 0; i < safeSeed.length; i += 1) {
      hash = safeSeed.charCodeAt(i) + ((hash << 5) - hash)
      hash |= 0
    }

    const index = Math.abs(hash) % USER_COLORS.length
    return USER_COLORS[index] || USER_COLORS[0]
  }

  return { generateUserColor }
}
