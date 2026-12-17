import { describe, expect, it } from 'vitest'
import { cameraPermissionHelp, detectBrowser } from '../browser'

const UA = {
  chromeWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  edge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0',
  firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  safariMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  android:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
}

describe('detectBrowser', () => {
  it.each([
    [UA.chromeWindows, 0, 'chromium'],
    [UA.edge, 0, 'chromium'],
    [UA.firefox, 0, 'firefox'],
    [UA.safariMac, 0, 'safari'],
    [UA.safariMac, 5, 'ios'],
    [UA.iphone, 5, 'ios'],
    [UA.android, 5, 'android'],
    ['Browser Lain', 0, 'other'],
  ])('%s (touch %i) dikenali sebagai %s', (userAgent, touch, family) => {
    expect(detectBrowser(userAgent, touch)).toBe(family)
  })
})

describe('cameraPermissionHelp', () => {
  it('setiap browser punya petunjuk yang diakhiri Coba Lagi', () => {
    for (const family of ['ios', 'android', 'firefox', 'safari', 'chromium', 'other'] as const) {
      expect(cameraPermissionHelp(family)).toMatch(/Coba Lagi\.$/)
    }
  })
})
