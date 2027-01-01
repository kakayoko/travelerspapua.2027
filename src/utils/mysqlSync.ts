import type { PlatformSettings } from '../types';
import { mergeSettingsWithDefaults } from './cms';

export interface MysqlHealthInfo {
  ok: boolean;
  engine?: string;
  initialized?: boolean;
  revision?: number;
  lastUpdatedAt?: string | null;
  serverTime?: string;
}

export type MysqlSyncState = 'disconnected' | 'checking' | 'synced' | 'syncing' | 'error';

export interface SyncStoreLike {
  users: Array<Record<string, unknown>>;
  destinations: Array<Record<string, unknown>>;
  tripCategories: Array<Record<string, unknown>>;
  operators: Array<Record<string, unknown>>;
  packages: Array<Record<string, unknown>>;
  bookings: Array<Record<string, unknown>>;
  commissions: Array<Record<string, unknown>>;
  articles: Array<Record<string, unknown>>;
  faqs: Array<Record<string, unknown>>;
  settings: PlatformSettings;
  auditLogs: Array<Record<string, unknown>>;
  contactSubmissions: Array<Record<string, unknown>>;
}

/**
 * Determines the cPanel MySQL REST API base URL.
 * - Uses VITE_API_BASE_URL whenever explicitly configured.
 * - Automatically uses same-domain `/api/v1` on deployed custom cPanel domains.
 * - Returns empty string on local/preview hosts so no noisy 404 requests fire.
 */
export function resolveApiBaseUrl(
  envApiBaseUrl: string | undefined,
  hostname: string | undefined
): string {
  const trimmed = (envApiBaseUrl ?? '').trim().replace(/\/+$/, '');
  if (trimmed) {
    return trimmed;
  }
  const host = (hostname ?? '').trim().toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.local') ||
    host.endsWith('.run.app') ||
    host.endsWith('.usercontent.goog')
  ) {
    return '';
  }
  return '/api/v1';
}

/**
 * Safely merges a remote MySQL snapshot into the current local store state.
 * Preserves local defaults for any keys absent in a public (sanitized) snapshot.
 */
export function mergeRemoteStore<T extends { settings: PlatformSettings }>(
  local: T,
  remote: Partial<T> | null | undefined
): T {
  if (!remote || typeof remote !== 'object') {
    return local;
  }
  const next = { ...local };
  const recordKeys = Object.keys(remote) as Array<keyof T>;
  for (const key of recordKeys) {
    if (key === 'settings') continue;
    const val = remote[key];
    if (Array.isArray(val)) {
      next[key] = val as T[keyof T];
    }
  }
  if (remote.settings && typeof remote.settings === 'object') {
    next.settings = mergeSettingsWithDefaults(local.settings, remote.settings);
  }
  return next;
}

/**
 * Escapes a string literal for safe MySQL INSERT statements in phpMyAdmin backups.
 */
export function escapeSqlString(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/\u0000/g, '\\0')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\x1a/g, '\\Z');
}

/**
 * Builds a complete, UTF-8 MySQL dump file ready for 1-click import in phpMyAdmin.
 */
export function buildSqlBackup<T extends SyncStoreLike>(
  store: T,
  updatedBy = 'admin_export'
): string {
  const safeStore = {
    ...store,
    users: store.users.map((u) => {
      const copy = { ...u };
      delete copy.password;
      return copy;
    }),
  };

  const jsonPayload = JSON.stringify(safeStore);
  const nowSql = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const lines: string[] = [
    '-- TravelersPapua MySQL Backup / Seed Dump',
    `-- Generated at: ${nowSql} UTC`,
    '-- Import melalui phpMyAdmin di cPanel (Flaz Cloud)',
    '',
    'SET NAMES utf8mb4;',
    "SET time_zone = '+00:00';",
    '',
    'CREATE TABLE IF NOT EXISTS app_state_snapshots (',
    '  state_key VARCHAR(64) PRIMARY KEY,',
    '  payload_json LONGTEXT NOT NULL,',
    '  revision INT UNSIGNED NOT NULL DEFAULT 1,',
    '  updated_by VARCHAR(160) NULL,',
    '  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
    'INSERT INTO app_state_snapshots (state_key, payload_json, revision, updated_by, updated_at)',
    `VALUES ('primary_store', '${escapeSqlString(jsonPayload)}', 1, '${escapeSqlString(updatedBy)}', '${nowSql}')`,
    'ON DUPLICATE KEY UPDATE',
    '  payload_json = VALUES(payload_json),',
    '  revision = revision + 1,',
    '  updated_by = VALUES(updated_by),',
    '  updated_at = VALUES(updated_at);',
    '',
    'CREATE TABLE IF NOT EXISTS settings (',
    '  setting_key VARCHAR(100) PRIMARY KEY,',
    '  setting_value LONGTEXT NOT NULL,',
    '  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;',
    '',
  ];

  const scalarSettings: Array<[string, string]> = [
    ['platform_name', store.settings.platformName ?? 'TravelersPapua'],
    ['whatsapp_number', store.settings.whatsappNumber ?? ''],
    ['support_email', store.settings.supportEmail ?? ''],
    ['address', store.settings.address ?? ''],
    ['instagram_handle', store.settings.instagramHandle ?? ''],
    ['payment_deadline_hours', String(store.settings.paymentDeadlineHours ?? 24)],
    ['default_commission_rate_percent', String(store.settings.defaultCommissionRatePercent ?? 5)],
    ['usd_exchange_rate', String(store.settings.usdExchangeRate ?? 16000)],
  ];

  for (const [k, v] of scalarSettings) {
    lines.push(
      `INSERT INTO settings (setting_key, setting_value, updated_at) VALUES ('${escapeSqlString(k)}', '${escapeSqlString(v)}', '${nowSql}') ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = VALUES(updated_at);`
    );
  }

  lines.push('');
  return lines.join('\n');
}
