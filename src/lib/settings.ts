import fs from 'fs'
import path from 'path'
import type { AppSettings } from '@/types'

const SETTINGS_PATH = path.join(process.cwd(), 'settings.json')

const DEFAULTS: AppSettings = {
  band_access_token: '',
  band_post_url: '',
  email_recipients: [],
  auto_send_time: '07:00',
}

export function readSettings(): AppSettings {
  try {
    const raw = fs.readFileSync(SETTINGS_PATH, 'utf-8')
    return { ...DEFAULTS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULTS }
  }
}

export function writeSettings(settings: Partial<AppSettings>): AppSettings {
  const current = readSettings()
  const merged = { ...current, ...settings }
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(merged, null, 2), 'utf-8')
  return merged
}
