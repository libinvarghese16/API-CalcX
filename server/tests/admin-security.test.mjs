import test from 'node:test';
import assert from 'node:assert/strict';
import { createAdminService, hashPin, verifyPin, normalizeDisplayName, SESSION_MS, OWNER_EMAIL, ONLINE_WINDOW_MS, tokenHash } from '../admin-security.mjs';

const owner = { uid: 'owner-uid', email: OWNER_EMAIL, emailVerified: true, disabled: false };
function fixture() {
  const records = new Map(); const calls = [];
  const accounts = new Map([[owner.uid, structuredClone(owner)], ['customer', { uid: 'customer', email: 'customer@example.com', disabled: false, emailVerified: true, customClaims: { unrelated: 'preserved' } }]]);
  let time = 1000000; let current = owner.uid; let revoked = false; let authTime = time / 1000;
  const ref = id => ({ id, async get() { return { exists: records.has(id), data: () => structuredClone(records.get(id)) }; }, async set(value, options) { records.set(id, options?.merge ? { ...records.get(id), ...value } : structuredClone(value)); }, async delete() { records.delete(id); } });
  const db = { collection: () => ({ doc: ref }), async runTransaction(fn) { return fn({ get: r => r.get(), set: (r, data) => r.set(data) }); } };
  const auth = {
    async verifyIdToken(token, checkRevoked) { assert.equal(checkRevoked, true); if (token !== 'valid' || revoked) throw new Error('invalid token'); return { uid: current, auth_time: authTime }; },
    async getUser(uid) { if (!accounts.has(uid)) throw new Error('not found'); return structuredClone(accounts.get(uid)); },
    async getUserByEmail(email) { const user = [...accounts.values()].find(x => x.email === email); if (!user) { const e = new Error(); e.code = 'auth/user-not-found'; throw e; } return structuredClone(user); },
    async listUsers(limit, page) { assert.equal(limit, 50); return { users: [...accounts.values()], pageToken: 'next' }; },
    async updateUser(uid, change) { calls.push(['update', uid, change]); Object.assign(accounts.get(uid), change); },
    async setCustomUserClaims(uid, claims) { calls.push(['claims', uid, claims]); accounts.get(uid).customClaims = claims; },
    async revokeRefreshTokens(uid) { calls.push(['revoke', uid]); },
    async deleteUser(uid) { calls.push(['delete', uid]); accounts.delete(uid); },
  };
  const deleted = [];
  const execute = createAdminService({ auth, db, ownerUid: owner.uid, now: () => time, deleteUserData: async uid => { deleted.push(uid); } });
  const request = (action, body = {}, sessionToken) => execute({ action, body, sessionToken, idToken: 'valid' });
  const setup = () => request('setup', { pin: '8246' });
  const unlock = (purpose = 'management') => request('unlock', { pin: '8246', purpose });
  return { request, setup, unlock, records, accounts, calls, deleted, setUser: uid => { current = uid; }, advance: ms => { time += ms; }, expireLogin: () => { authTime -= 301; }, signInNow: () => { authTime = time / 1000; }, setAuthTime: seconds => { authTime = seconds; }, revoke: () => { revoked = true; }, now: () => time };
}
test('PIN hashing is salted and verifies without storing the PIN', async () => {
  const a = await hashPin('8246'); const b = await hashPin('8246');
  assert.notEqual(a.hash, b.hash); assert.equal(JSON.stringify(a).includes('8246'), false);
  assert.equal(await verifyPin('8246', a), true); assert.equal(await verifyPin('1111', a), false);
  for (const bad of ['123', '12345', '82461937', 'abcd', 1234]) await assert.rejects(hashPin(bad), /4-digit/);
});
test('only pinned UID AND verified owner email may administer', async () => {
  const f = fixture(); f.setUser('customer');
  for (const action of ['status', 'setup', 'unlock', 'users', 'grant-paid']) await assert.rejects(f.request(action), /restricted/);
  f.accounts.get('customer').email = OWNER_EMAIL;
  await assert.rejects(f.request('status'), /restricted/);
  f.setUser(owner.uid); f.accounts.get(owner.uid).emailVerified = false;
  await assert.rejects(f.request('status'), /restricted/);
});
test('first PIN setup requires recent login and cannot replace existing PIN', async () => {
  const f = fixture(); await f.setup(); await assert.rejects(f.setup(), /already configured/);
  const stale = fixture(); stale.expireLogin(); await assert.rejects(stale.setup(), /Sign out/);
});
test('wrong PIN attempts lock out for 15 minutes', async () => {
  const f = fixture(); await f.setup();
  for (let i = 0; i < 5; i++) await assert.rejects(f.request('unlock', { pin: '1111', purpose: 'management' }), /Incorrect/);
  await assert.rejects(f.unlock(), error => error.status === 429);
  f.advance(SESSION_MS + 1); assert.ok((await f.unlock()).token);
});
test('PIN is only for account management; there is no login PIN; expired sessions fail', async () => {
  const f = fixture(); await f.setup();
  await assert.rejects(f.unlock('login'), /Choose the section/);
  await assert.rejects(f.request('login-check'), /Enter your PIN/);
  assert.deepEqual(await f.request('access'), { enabled: true, owner: true, paidAccess: null, notifications: { unread: 0 } });
  const admin = await f.unlock(); assert.equal((await f.request('users', {}, admin.token)).users.length, 2);
  assert.equal(f.records.has(`session_${admin.token}`), false);
  assert.ok(f.records.has(`session_${tokenHash(admin.token)}`));
  f.advance(SESSION_MS + 1); await assert.rejects(f.request('users', {}, admin.token), /expired/);
});
test('paid access changes preserve unrelated claims and audit each action', async () => {
  const f = fixture(); await f.setup(); const { token } = await f.unlock();
  await f.request('grant-paid', { uid: 'customer' }, token);
  assert.deepEqual(f.accounts.get('customer').customClaims, { unrelated: 'preserved', paidAccess: true });
  await f.request('revoke-paid', { uid: 'customer' }, token);
  assert.equal(f.accounts.get('customer').customClaims.paidAccess, false);
  assert.ok(f.calls.some(call => call[0] === 'revoke' && call[1] === 'customer'));
  assert.equal([...f.records.values()].filter(x => x.status === 'completed').length, 3);
  for (const action of ['disable', 'revoke-sessions', 'revoke-paid', 'grant-paid']) await assert.rejects(f.request(action, { uid: owner.uid }, token), /another account/);
});
test('enable, disable and revoke sessions work; revoked identity is rejected', async () => {
  const f = fixture(); await f.setup(); const { token } = await f.unlock();
  await f.request('disable', { uid: 'customer' }, token); assert.equal(f.accounts.get('customer').disabled, true);
  await f.request('enable', { uid: 'customer' }, token); assert.equal(f.accounts.get('customer').disabled, false);
  await f.request('revoke-sessions', { uid: 'customer' }, token);
  f.revoke(); await assert.rejects(f.request('users', {}, token), /invalid token/);
});
test('PIN change invalidates management sessions; explicit lock revokes token', async () => {
  const f = fixture(); await f.setup(); const a = await f.unlock(); const b = await f.unlock();
  await f.request('change-pin', { currentPin: '8246', pin: '9162' }, a.token);
  await assert.rejects(f.request('users', {}, a.token), /expired/);
  await assert.rejects(f.request('users', {}, b.token), /expired/);
  await assert.rejects(f.request('unlock', { pin: '8246', purpose: 'management' }), /Incorrect/);
  const c = await f.request('unlock', { pin: '9162', purpose: 'management' });
  await f.request('lock', { purpose: 'management' }, c.token);
  await assert.rejects(f.request('users', {}, c.token), /expired/);
});
test('user listing excludes secrets and access reflects server claims', async () => {
  const f = fixture(); f.accounts.get('customer').passwordHash = 'secret'; await f.setup(); const { token } = await f.unlock();
  const list = await f.request('users', { email: 'customer@example.com' }, token);
  assert.equal(JSON.stringify(list).includes('secret'), false);
  f.setUser('customer'); assert.deepEqual(await f.request('access'), { enabled: true, owner: false, paidAccess: null, request: null });
  f.accounts.get('customer').customClaims.paidAccess = false;
  assert.equal((await f.request('access')).paidAccess, false);
});
test('invalid management tokens and unsupported operations fail closed', async () => {
  const f = fixture(); await f.setup();
  await assert.rejects(f.request('users'), /Enter your PIN/);
  await assert.rejects(f.request('users', {}, '0'.repeat(64)), /expired/);
  const { token } = await f.unlock(); await assert.rejects(f.request('delete-everyone', {}, token), /Unsupported/);
});
test('an older 8-12 digit PIN cannot unlock and is replaced by a new 4-digit PIN after recent sign-in', async () => {
  const f = fixture(); const legacy = await (async () => { const { scrypt, randomBytes } = await import('node:crypto'); const salt = randomBytes(16).toString('hex');
    const hash = await new Promise((ok, fail) => scrypt('82461937', salt, 64, (e, k) => e ? fail(e) : ok(k.toString('hex')))); return { salt, hash, version: 'old' }; })();
  f.records.set('pin_owner-uid', legacy); f.records.set('session_' + tokenHash('a'.repeat(64)), { uid: owner.uid, purpose: 'management', version: 'old', expiresAt: 9e15 });
  assert.deepEqual(await f.request('status'), { configured: false });
  await assert.rejects(f.request('unlock', { pin: '8246', purpose: 'management' }), /Create your 4-digit PIN/);
  await assert.rejects(f.request('users', {}, 'a'.repeat(64)), /expired/);
  f.expireLogin(); await assert.rejects(f.setup(), /Sign out/);
  const g = fixture(); g.records.set('pin_owner-uid', legacy); await g.setup();
  assert.deepEqual(await g.request('status'), { configured: true });
  assert.equal(g.records.get('pin_owner-uid').digits, 4); assert.ok((await g.unlock()).token);
  await assert.rejects(g.setup(), /already configured/);
});
test('access checks record presence; the owner list shows who is online', async () => {
  const f = fixture(); await f.setup(); const { token } = await f.unlock();
  let list = await f.request('users', {}, token);
  assert.deepEqual(list.users.map(u => [u.uid, u.online, u.lastSeenAt]), [['owner-uid', false, null], ['customer', false, null]]);
  f.setUser('customer'); await f.request('access'); f.setUser('owner-uid');
  list = await f.request('users', {}, token);
  assert.equal(list.users.find(u => u.uid === 'customer').online, true);
  assert.equal(typeof list.users.find(u => u.uid === 'customer').lastSeenAt, 'number');
  assert.equal((await f.request('users', { email: 'customer@example.com' }, token)).users[0].online, true);
  f.advance(ONLINE_WINDOW_MS + 1); const { token: fresh } = await f.unlock();
  assert.equal((await f.request('users', {}, fresh)).users.find(u => u.uid === 'customer').online, false);
  f.setUser('customer'); await f.request('access'); f.accounts.get('customer').disabled = true; f.setUser('owner-uid');
  assert.equal((await f.request('users', {}, fresh)).users.find(u => u.uid === 'customer').online, false);
});
test('display names are cleaned and limited', () => {
  assert.equal(normalizeDisplayName('  Test\u0007   Inspector  '), 'Test Inspector');
  for (const bad of ['', '   ', 'x'.repeat(81), 42, null]) assert.throws(() => normalizeDisplayName(bad), /name/);
});
test('owner can rename any account, including the owner, with a PIN session', async () => {
  const f = fixture(); await f.setup();
  await assert.rejects(f.request('update-name', { uid: 'customer', name: 'New' }), /Enter your PIN/);
  const { token } = await f.unlock();
  assert.deepEqual(await f.request('update-name', { uid: 'customer', name: '  Site   Inspector ' }, token), { ok: true, name: 'Site Inspector' });
  assert.equal(f.accounts.get('customer').displayName, 'Site Inspector');
  await f.request('update-name', { uid: owner.uid, name: 'Libin V' }, token);
  assert.equal(f.accounts.get(owner.uid).displayName, 'Libin V');
  await assert.rejects(f.request('update-name', { uid: 'customer', name: '' }, token), /1 to 80/);
  f.setUser('customer'); await assert.rejects(f.request('update-name', { uid: 'customer', name: 'Me' }), /restricted to the verified owner/);
});
test('owner can delete another account and its online projects, never the owner account', async () => {
  const f = fixture(); await f.setup(); const { token } = await f.unlock();
  await assert.rejects(f.request('delete-account', { uid: owner.uid }, token), /another account/);
  await f.request('delete-account', { uid: 'customer' }, token);
  assert.deepEqual(f.deleted, ['customer']);
  assert.equal(f.accounts.has('customer'), false);
  assert.ok(f.calls.some(c => c[0] === 'delete' && c[1] === 'customer'));
  assert.ok([...f.records.values()].some(r => r.action === 'delete-account' && r.status === 'completed'));
});
test('users can delete their own account after a recent sign-in and typed confirmation', async () => {
  const f = fixture(); f.setUser('customer');
  await assert.rejects(f.request('delete-self', {}), /Type DELETE/);
  f.expireLogin(); await assert.rejects(f.request('delete-self', { confirm: 'DELETE' }), /sign out and sign in again, then delete/);
  const g = fixture(); g.setUser('customer');
  assert.deepEqual(await g.request('delete-self', { confirm: 'DELETE' }), { ok: true });
  assert.deepEqual(g.deleted, ['customer']); assert.equal(g.accounts.has('customer'), false);
  const o = fixture(); await assert.rejects(o.request('delete-self', { confirm: 'DELETE' }), /owner account cannot be deleted/);
  assert.equal(o.accounts.has(owner.uid), true);
});

test('sign-ins by other accounts notify the owner once per sign-in; the owner can read and clear them', async () => {
  const f = fixture(); await f.setup();
  f.setUser('customer'); await f.request('access'); await f.request('access'); f.setUser('owner-uid');
  let feed = await f.request('notifications');
  assert.equal(feed.unread, 1); assert.equal(feed.items.length, 1);
  assert.equal(feed.items[0].type, 'sign-in'); assert.equal(feed.items[0].email, 'customer@example.com'); assert.equal(feed.items[0].read, false);
  assert.equal((await f.request('access')).notifications.unread, 1);
  // The owner's own sign-ins are not listed.
  f.advance(60000); f.signInNow(); await f.request('access');
  assert.equal((await f.request('notifications')).items.length, 1);
  // A new sign-in (new auth time) by the customer is a new notice.
  f.setUser('customer'); f.advance(60000); f.signInNow(); await f.request('access'); f.setUser('owner-uid');
  assert.equal((await f.request('notifications')).unread, 2);
  assert.deepEqual(await f.request('notifications-read'), { ok: true, unread: 0 });
  feed = await f.request('notifications'); assert.equal(feed.unread, 0); assert.ok(feed.items.every(item => item.read));
  await f.request('notifications-clear'); assert.equal((await f.request('notifications')).items.length, 0);
  f.setUser('customer'); await assert.rejects(f.request('notifications'), /restricted to the verified owner/);
});
test('sessions that existed before tracking are recorded silently; new accounts are flagged as joiners', async () => {
  const f = fixture(); await f.setup();
  f.setUser('customer'); f.setAuthTime(f.now() / 1000 - 3600); await f.request('access'); f.setUser('owner-uid');
  assert.equal((await f.request('notifications')).items.length, 0);
  f.accounts.set('joiner', { uid: 'joiner', email: 'new@example.com', displayName: 'New Joiner', disabled: false, emailVerified: true, customClaims: {}, metadata: { creationTime: new Date(f.now()).toUTCString() } });
  f.setUser('joiner'); f.signInNow(); await f.request('access'); f.setUser('owner-uid');
  const [item] = (await f.request('notifications')).items;
  assert.equal(item.type, 'new-account'); assert.equal(item.name, 'New Joiner');
});
test('free users can request access; the owner reviews with the PIN and approval grants full access', async () => {
  const f = fixture(); await f.setup();
  f.setUser('customer');
  await assert.rejects(f.request('request-access', { message: 'x'.repeat(501) }), /500 characters/);
  const sent = await f.request('request-access', { company: '  Acme\u0000 Refinery ', role: 'Inspector', message: 'Line one\r\n\r\n\r\nLine two' });
  assert.deepEqual([sent.request.status, sent.request.company, sent.request.message], ['pending', 'Acme Refinery', 'Line one\n\nLine two']);
  assert.equal((await f.request('access')).request.status, 'pending');
  await assert.rejects(f.request('request-access', { message: 'again' }), /a moment ago/);
  f.advance(10 * 60 * 1000); await f.request('request-access', { message: 'Updated' });
  f.setUser('owner-uid');
  const feed = await f.request('notifications');
  assert.equal(feed.items.filter(item => item.type === 'access-request').length, 1, 'an update does not notify again');
  await assert.rejects(f.request('requests'), /Enter your PIN/);
  const { token } = await f.unlock();
  const { requests } = await f.request('requests', {}, token);
  assert.deepEqual(requests.map(r => [r.uid, r.status, r.message]), [['customer', 'pending', 'Updated']]);
  await f.request('approve-request', { uid: 'customer' }, token);
  assert.deepEqual(f.accounts.get('customer').customClaims, { unrelated: 'preserved', paidAccess: true });
  f.setUser('customer');
  const access = await f.request('access');
  assert.equal(access.paidAccess, true); assert.equal(access.request.status, 'approved');
  await assert.rejects(f.request('request-access', {}), /already has full access/);
  f.setUser('owner-uid'); await assert.rejects(f.request('request-access', {}), /owner account already/);
  assert.ok([...f.records.values()].some(r => r.action === 'approve-request' && r.status === 'completed'));
});
test('declined requests show the note and can be sent again after 24 hours', async () => {
  const f = fixture(); await f.setup();
  f.setUser('customer'); await f.request('request-access', { message: 'Please' }); f.setUser('owner-uid');
  const { token } = await f.unlock();
  await f.request('decline-request', { uid: 'customer', note: 'Company email needed' }, token);
  assert.equal(f.accounts.get('customer').customClaims.paidAccess, undefined);
  f.setUser('customer');
  const { request } = await f.request('access');
  assert.deepEqual([request.status, request.note], ['declined', 'Company email needed']);
  await assert.rejects(f.request('request-access', {}), /24 hours/);
  f.advance(24 * 60 * 60 * 1000); assert.equal((await f.request('request-access', {})).request.status, 'pending');
  f.setUser('owner-uid'); const fresh = (await f.unlock()).token;
  await assert.rejects(f.request('approve-request', { uid: 'nobody' }, fresh), /no longer exists/);
  await assert.rejects(f.request('approve-request', { uid: 'owner-uid' }, fresh), /Choose a request/);
});
test('granting paid access closes a pending request; deleting the account removes it', async () => {
  const f = fixture(); await f.setup();
  f.setUser('customer'); await f.request('request-access', {}); f.setUser('owner-uid');
  const { token } = await f.unlock();
  await f.request('grant-paid', { uid: 'customer' }, token);
  assert.equal((await f.request('requests', {}, token)).requests[0].status, 'approved');
  await f.request('delete-account', { uid: 'customer' }, token);
  assert.deepEqual((await f.request('requests', {}, token)).requests, []);
  assert.equal(f.records.has('request_customer'), false);
});
