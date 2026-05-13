export function useMenuTheme(theme?: Record<string, unknown>) {
  const accent = computed(() => String(theme?.accent || '#10b981'))
  const background = computed(() => String(theme?.background || '#fff7ed'))
  const text = computed(() => String(theme?.text || '#18181b'))

  const style = computed(() => ({
    '--menu-accent': accent.value,
    '--menu-bg': background.value,
    '--menu-text': text.value
  }))

  return { accent, background, text, style }
}

