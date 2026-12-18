import type { StorageMode } from '../shared/api'
import type { VaultProject, VaultSecret } from './vault'

export type ExportFormat = 'env' | 'json' | 'docker'

export function newId(): string {
  return crypto.randomUUID()
}

export function buildProject(
  name: string,
  description: string,
  storageMode: StorageMode,
  ownerId?: string,
): VaultProject {
  return {
    id: newId(),
    ...(ownerId ? { ownerId } : {}),
    name,
    description,
    createdAt: new Date().toISOString(),
    storageMode,
    environments: [],
  }
}

export function getEnvironmentColor(name: string): string {
  const normalized = name.toLowerCase()
  if (normalized.includes('prod')) return 'prod'
  if (normalized.includes('stag')) return 'stage'
  return 'dev'
}

export function getDaysRemaining(expiresAt: string): number {
  return Math.ceil(
    (new Date(`${expiresAt}T23:59:59`).getTime() - Date.now()) / 86_400_000,
  )
}

export function generateSecret(kind: 'password' | 'hex' | 'uuid' | 'jwt'): string {
  if (kind === 'uuid') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  if (kind === 'hex') {
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  }
  const base64 = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
  if (kind === 'jwt') return base64
  const alphabet =
    'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*+-_'
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')
}

export function parseEnv(text: string): Array<{ name: string; value: string }> {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .flatMap((line) => {
      const withoutExport = line.startsWith('export ') ? line.slice(7).trim() : line
      const separator = withoutExport.indexOf('=')
      if (separator <= 0) return []
      const name = withoutExport.slice(0, separator).trim()
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return []
      let value = withoutExport.slice(separator + 1).trim()
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      } else {
        value = value.replace(/\s+#.*$/, '').trim()
      }
      return [{ name, value }]
    })
}

export function makeExport(secrets: VaultSecret[], format: ExportFormat): string {
  const values = secrets
    .filter((secret) => secret.kind === 'variable')
    .map((secret) => [secret.name, secret.value] as const)
  if (format === 'json') {
    return JSON.stringify(Object.fromEntries(values), null, 2)
  }
  if (format === 'docker') {
    return values.map(([name, value]) => `-e ${name}=${JSON.stringify(value)}`).join(' ')
  }
  return values.map(([name, value]) => `${name}=${value}`).join('\n')
}
