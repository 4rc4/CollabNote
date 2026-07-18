export function hasValidSupabaseConfig(urlValue: unknown, keyValue: unknown) {
  const url = String(urlValue || '').trim()
  const key = String(keyValue || '').trim()

  if (!url || !key || key === 'your_supabase_anon_or_publishable_key') return false

  try {
    const parsedUrl = new URL(url)
    return (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') && Boolean(parsedUrl.hostname)
  } catch {
    return false
  }
}
