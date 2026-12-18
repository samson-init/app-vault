import { useLayoutEffect, useState } from 'react'

export type Appearance = 'light' | 'dark'

const STORAGE_KEY = 'devvault-appearance'

function readAppearance(): Appearance {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') {
      return saved
    }
  } catch (error) {
    console.error('Could not read the saved appearance preference.', error)
  }

  return 'light'
}

export function useAppearance() {
  const [appearance, setAppearance] = useState<Appearance>(readAppearance)

  useLayoutEffect(() => {
    document.documentElement.dataset.appearance = appearance
    document.documentElement.dataset.theme = appearance
    document.documentElement.style.colorScheme = appearance

    const themeColor = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )
    themeColor?.setAttribute(
      'content',
      appearance === 'dark' ? '#0c0e13' : '#f5f7f6',
    )

    try {
      window.localStorage.setItem(STORAGE_KEY, appearance)
    } catch (error) {
      console.error('Could not save the appearance preference.', error)
    }
  }, [appearance])

  return { appearance, setAppearance }
}
