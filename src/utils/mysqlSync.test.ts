import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSqlBackup,
  escapeSqlString,
  mergeRemoteStore,
  resolveApiBaseUrl,
} from './mysqlSync';
import { SEED_SETTINGS } from '../data/seedData';

describe('mysqlSync utilities', () => {
  it('uses explicit VITE_API_BASE_URL without trailing slash', () => {
    assert.equal(
      resolveApiBaseUrl('https://travelerspapua.com/api/v1///', 'localhost'),
      'https://travelerspapua.com/api/v1'
    );
  });

  it('auto-detects /api/v1 on production cPanel domain', () => {
    assert.equal(resolveApiBaseUrl('', 'travelerspapua.com'), '/api/v1');
    assert.equal(resolveApiBaseUrl(undefined, 'www.travelerspapua.id'), '/api/v1');
  });

  it('stays disabled on localhost and preview hosts when env is empty', () => {
    assert.equal(resolveApiBaseUrl('', 'localhost'), '');
    assert.equal(resolveApiBaseUrl('', '127.0.0.1'), '');
    assert.equal(resolveApiBaseUrl('', 'ais-dev-demo.asia-east1.run.app'), '');
  });

  it('merges remote public snapshot without wiping local private lists', () => {
    const local = {
      packages: [{ id: 1 }],
      bookings: [{ id: 99 }],
      users: [{ id: 1 }],
      settings: { ...SEED_SETTINGS, platformName: 'LocalBrand' },
    };
    const merged = mergeRemoteStore(local, {
      packages: [{ id: 1 }, { id: 2 }],
      settings: { ...SEED_SETTINGS, platformName: 'MySQLBrand', usdExchangeRate: 16500 },
    });
    assert.equal(merged.packages.length, 2);
    assert.equal(merged.bookings.length, 1);
    assert.equal(merged.users.length, 1);
    assert.equal(merged.settings.platformName, 'MySQLBrand');
    assert.equal(merged.settings.usdExchangeRate, 16500);
  });

  it('escapes dangerous SQL characters safely', () => {
    const raw = "O'Brien \\ Papua\nLine2 \"quoted\"";
    const escaped = escapeSqlString(raw);
    assert.equal(escaped, "O\\'Brien \\\\ Papua\\nLine2 \\\"quoted\\\"");
  });

  it('generates valid phpMyAdmin SQL dump containing snapshot and settings', () => {
    const sql = buildSqlBackup(
      {
        users: [{ id: 1, name: 'Admin', password: 'should-be-stripped' }],
        destinations: [],
        tripCategories: [],
        operators: [],
        packages: [],
        bookings: [],
        commissions: [],
        articles: [],
        faqs: [],
        settings: { ...SEED_SETTINGS, usdExchangeRate: 16250 },
        auditLogs: [],
        contactSubmissions: [],
      },
      'admin@test.com'
    );
    assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS app_state_snapshots'));
    assert.ok(sql.includes("'primary_store'"));
    assert.ok(sql.includes('16250'));
    assert.ok(!sql.includes('should-be-stripped'));
  });
});
