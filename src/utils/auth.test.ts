import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findUserByIdentifier,
  hashPassword,
  toPublicUser,
  verifyPassword,
} from './auth';
import type { User } from '../types';

test('hashPassword and verifyPassword validate matching and non-matching secrets', async () => {
  const { salt, hash } = await hashPassword('PapuaTest#2026');
  assert.equal(salt.length, 32);
  assert.equal(hash.length, 64);

  assert.equal(await verifyPassword('PapuaTest#2026', salt, hash), true);
  assert.equal(await verifyPassword('WrongPass', salt, hash), false);
  assert.equal(await verifyPassword('', salt, hash), false);
  assert.equal(await verifyPassword('PapuaTest#2026', undefined, hash), false);
});

test('findUserByIdentifier matches username or email case-insensitively', () => {
  const users: User[] = [
    {
      id: 1,
      name: 'Super Admin',
      username: 'travelerspapua',
      email: 'admin@travelerspapua.com',
      phone: '+62 821-4959-955',
      role: 'super_admin',
      avatarInitials: 'SA',
      createdAt: '2026-12-30T00:00:00Z',
    },
  ];

  assert.equal(findUserByIdentifier(users, 'travelerspapua')?.id, 1);
  assert.equal(findUserByIdentifier(users, 'TravelersPapua')?.id, 1);
  assert.equal(findUserByIdentifier(users, 'ADMIN@TRAVELERSPAPUA.COM')?.id, 1);
  assert.equal(findUserByIdentifier(users, 'unknown'), undefined);
});

test('toPublicUser removes passwordHash and passwordSalt', () => {
  const user: User = {
    id: 1,
    name: 'Admin',
    username: 'travelerspapua',
    email: 'admin@travelerspapua.com',
    phone: '+62 821-4959-955',
    role: 'super_admin',
    avatarInitials: 'SA',
    passwordHash: 'abc',
    passwordSalt: 'def',
    createdAt: '2026-12-30T00:00:00Z',
  };
  const safe = toPublicUser(user);
  assert.equal('passwordHash' in safe, false);
  assert.equal('passwordSalt' in safe, false);
  assert.equal(safe.username, 'travelerspapua');
});
