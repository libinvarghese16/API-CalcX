import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextRequestAllowedAt, notificationText, personLabel, providerLabel, timeAgo, takeManagementOpenRequest, requestManagementOpen } from '../src/account/notifications.ts';
import type { OwnerNotification } from '../src/account/notifications.ts';

const item = (type: OwnerNotification['type'], extra: Partial<OwnerNotification> = {}): OwnerNotification => ({ id: 'a', type, uid: 'u', email: 'ali@example.com', name: 'Ali', at: 0, createdAt: 0, read: false, ...extra });

test('owner notifications describe who did what', () => {
 assert.deepEqual(notificationText(item('sign-in', { provider: 'google.com' })), { title: 'Sign-in', detail: 'Ali (ali@example.com) signed in with Google.' });
 assert.deepEqual(notificationText(item('new-account', { provider: 'password' })), { title: 'New account joined', detail: 'Ali (ali@example.com) created an account with email.' });
 assert.deepEqual(notificationText(item('access-request', { role: 'Inspector', company: 'Acme' })), { title: 'Access request', detail: 'Ali (ali@example.com) asked for full access (Inspector, Acme).' });
 assert.equal(personLabel({ email: 'x@y.com' }), 'x@y.com');
 assert.equal(personLabel({}), 'An account');
 assert.equal(providerLabel('apple.com'), 'Apple');
});
test('times read naturally and declined requests show when they can be sent again', () => {
 const now = Date.UTC(2026, 11, 10, 12);
 assert.equal(timeAgo(now - 20_000, now), 'just now');
 assert.equal(timeAgo(now - 5 * 60_000, now), '5 min ago');
 assert.equal(timeAgo(now - 3 * 3600_000, now), '3 h ago');
 assert.equal(timeAgo(now - 2 * 86400_000, now), '2 days ago');
 const declined = { status: 'declined' as const, requestedAt: 1, updatedAt: 1, decidedAt: now, note: '', company: '', role: '', message: '' };
 assert.equal(nextRequestAllowedAt(declined), now + 24 * 3600_000);
 assert.equal(nextRequestAllowedAt({ ...declined, status: 'pending' }), null);
 assert.equal(nextRequestAllowedAt(null), null);
});
test('the bell can open Account management even before the Account page mounts', () => {
 assert.equal(takeManagementOpenRequest(), false);
 requestManagementOpen();
 assert.equal(takeManagementOpenRequest(), true);
 assert.equal(takeManagementOpenRequest(), false);
});
test('the bell is owner-only, reviewing requests stays behind the PIN, and free users get a request form', () => {
 const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
 assert.match(app, /accountAccess\.owner && !isNativeAuthentication \? <NotificationBell/);
 assert.match(app, /<AccessRequestCard compact \/>/);
 const card = readFileSync(new URL('../src/account/AccessRequestCard.tsx', import.meta.url), 'utf8');
 assert.match(card, /access\.owner \|\| access\.tier === "full"\) return null/);
 const management = readFileSync(new URL('../src/account/AccountManagement.tsx', import.meta.url), 'utf8');
 assert.match(management, /adminRequest<\{ requests: ManagedAccessRequest\[\] \}>\("requests", \{\}, activeSession\.token\)/);
 assert.match(management, /adminRequest\(action, \{ uid, note \}, session\.token\)/);
});
