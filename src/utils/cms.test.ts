import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessSuperAdminCMS,
  canDeleteUser,
  sanitizeSlug,
  splitBrandName,
  validateBrandImageFile,
} from './cms';
import type { User } from '../types';

test('splitBrandName splits CamelCase and spaced brand names', () => {
  assert.deepEqual(splitBrandName('TravelersPapua'), ['Travelers', 'Papua']);
  assert.deepEqual(splitBrandName('Papua Explore'), ['Papua ', 'Explore']);
  assert.deepEqual(splitBrandName('Cenderawasih'), ['Cenderawasih', '']);
  assert.deepEqual(splitBrandName('   '), ['Travelers', 'Papua']);
});

test('validateBrandImageFile accepts valid raster/SVG images and rejects invalid/oversized files', () => {
  assert.deepEqual(validateBrandImageFile({ type: 'image/png', size: 1024 }), { valid: true });
  assert.deepEqual(validateBrandImageFile({ type: 'image/svg+xml', size: 4096 }), { valid: true });
  assert.deepEqual(validateBrandImageFile({ type: 'application/pdf', size: 1024 }), {
    valid: false,
    error: 'invalid_type',
  });
  assert.deepEqual(validateBrandImageFile({ type: 'image/jpeg', size: 5 * 1024 * 1024 }), {
    valid: false,
    error: 'too_large',
  });
});

test('canAccessSuperAdminCMS strictly allows only super_admin role', () => {
  assert.equal(canAccessSuperAdminCMS('super_admin'), true);
  assert.equal(canAccessSuperAdminCMS('admin'), false);
  assert.equal(canAccessSuperAdminCMS('operator'), false);
  assert.equal(canAccessSuperAdminCMS('customer'), false);
});

test('canDeleteUser prevents self-deletion and deleting the last super_admin', () => {
  const superAdmin: User = {
    id: 4,
    name: 'Markus',
    email: 'super@demo.id',
    phone: '0812',
    role: 'super_admin',
    avatarInitials: 'MK',
    createdAt: '2026-01-01',
  };
  const customer: User = {
    id: 1,
    name: 'Rina',
    email: 'rina@demo.id',
    phone: '0813',
    role: 'customer',
    avatarInitials: 'RL',
    createdAt: '2026-01-01',
  };
  const otherAdmin: User = {
    id: 3,
    name: 'Nadia',
    email: 'nadia@demo.id',
    phone: '0814',
    role: 'admin',
    avatarInitials: 'NK',
    createdAt: '2026-01-01',
  };

  assert.deepEqual(canDeleteUser(superAdmin, superAdmin, [superAdmin, customer]), {
    allowed: false,
    reason: 'self',
  });
  assert.deepEqual(canDeleteUser(otherAdmin, superAdmin, [superAdmin, otherAdmin]), {
    allowed: false,
    reason: 'last_super_admin',
  });
  assert.deepEqual(canDeleteUser(superAdmin, customer, [superAdmin, customer]), {
    allowed: true,
  });
});

test('sanitizeSlug creates clean URL slugs', () => {
  assert.equal(sanitizeSlug('Raja Ampat & Wayag 5H4M!'), 'raja-ampat-wayag-5h4m');
  assert.ok(sanitizeSlug('   ').startsWith('item-'));
});
