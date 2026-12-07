// APP_URL falls back to the address Render gives the service, so a Blueprint needs no guess.
import { afterEach, describe, expect, it } from 'vitest'
import { config, cookieSecure, resetConfig } from '@/server/config'

const saved = { APP_URL: process.env.APP_URL, RENDER_EXTERNAL_URL: process.env.RENDER_EXTERNAL_URL }

afterEach(() => {
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k]
    else process.env[k] = v
  }
  resetConfig()
})

describe('APP_URL', () => {
  it('uses RENDER_EXTERNAL_URL when APP_URL is unset or empty', () => {
    delete process.env.APP_URL
    process.env.RENDER_EXTERNAL_URL = 'https://opennutrition-personal.onrender.com'
    resetConfig()
    expect(config().APP_URL).toBe('https://opennutrition-personal.onrender.com')
    expect(cookieSecure()).toBe(true)
    process.env.APP_URL = ''
    resetConfig()
    expect(config().APP_URL).toBe('https://opennutrition-personal.onrender.com')
  })
  it('keeps an explicit APP_URL, and localhost without either', () => {
    process.env.APP_URL = 'https://food.example.com'
    process.env.RENDER_EXTERNAL_URL = 'https://x.onrender.com'
    resetConfig()
    expect(config().APP_URL).toBe('https://food.example.com')
    delete process.env.APP_URL
    delete process.env.RENDER_EXTERNAL_URL
    resetConfig()
    expect(config().APP_URL).toBe('http://localhost:3000')
  })
})
