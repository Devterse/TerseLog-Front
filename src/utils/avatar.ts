export function avatarInitial(name: string | null | undefined): string {
  const trimmed = (name ?? '').trim()
  if (!trimmed) return '?'
  return trimmed.charAt(0).toUpperCase()
}
