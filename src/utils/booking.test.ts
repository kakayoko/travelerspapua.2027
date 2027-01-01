import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_USD_RATE,
  convertIdrToUsd,
  formatDualPrice,
  formatRupiah,
  formatUsd,
} from './booking.ts';

test('formatRupiah formats IDR amounts with dot thousands separators', () => {
  assert.equal(formatRupiah(4700000), 'Rp 4.700.000');
  assert.equal(formatRupiah(0), 'Rp 0');
  assert.equal(formatRupiah(Number.NaN), 'Rp 0');
});

test('convertIdrToUsd converts using provided or default rate safely', () => {
  assert.equal(convertIdrToUsd(1600000, 16000), 100);
  assert.equal(convertIdrToUsd(4700000), Math.round(4700000 / DEFAULT_USD_RATE));
  assert.equal(convertIdrToUsd(1600000, 0), Math.round(1600000 / DEFAULT_USD_RATE));
  assert.equal(convertIdrToUsd(-5000, 16000), 0);
});

test('formatUsd formats USD amounts with comma thousands separators', () => {
  assert.equal(formatUsd(294), '$294');
  assert.equal(formatUsd(1250), '$1,250');
  assert.equal(formatUsd(0), '$0');
});

test('formatDualPrice switches primary and secondary currencies by language', () => {
  const idView = formatDualPrice(4800000, 'id', 16000);
  assert.equal(idView.idr, 'Rp 4.800.000');
  assert.equal(idView.usd, '$300');
  assert.equal(idView.primary, 'Rp 4.800.000');
  assert.equal(idView.secondary, '$300');

  const enView = formatDualPrice(4800000, 'en', 16000);
  assert.equal(enView.primary, '$300');
  assert.equal(enView.secondary, 'Rp 4.800.000');
});

test('formatDualPrice respects positive custom USD override', () => {
  const custom = formatDualPrice(4800000, 'en', 16000, 325);
  assert.equal(custom.usdAmount, 325);
  assert.equal(custom.usd, '$325');
  assert.equal(custom.primary, '$325');
  assert.equal(custom.secondary, 'Rp 4.800.000');

  const zeroOverride = formatDualPrice(4800000, 'en', 16000, 0);
  assert.equal(zeroOverride.usdAmount, 300);
});
