import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
export const OWNER_EMAIL = 'libinvarghese16@gmail.com';
export const SESSION_MS = 15 * 60 * 1000;
export const PIN_DIGITS = 4;
/** The app re-checks access about once a minute while it is open; a gap longer than this means offline. */
export const ONLINE_WINDOW_MS = 150 * 1000;
const PIN_PURPOSES = ['management'];
/** Owner notification feed: newest first, capped. */
export const NOTIFY_LIMIT = 100;
/** A pending access request can be updated after this long. */
export const REQUEST_UPDATE_MS = 10 * 60 * 1000;
/** After a decline, a new request can be sent after this long. */
export const REQUEST_RETRY_MS = 24 * 60 * 60 * 1000;
/** Sign-ins older than this when first seen are recorded without a notification (sessions that existed before tracking). */
export const LOGIN_BASELINE_MS = 10 * 60 * 1000;
const REQUEST_INDEX_LIMIT = 300;
/** A PIN record saved before the 4-digit format (8-12 digits) must be replaced, not unlocked. */
const isCurrentPin = record => record?.digits === PIN_DIGITS;
export class AccessError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function assertOwner(user, ownerUid) {
  if (!ownerUid || user.uid !== ownerUid || user.email?.toLowerCase() !== OWNER_EMAIL || !user.emailVerified || user.disabled) {
    throw new AccessError(403, 'This section is restricted to the verified owner account.');
  }
}
export function validatePin(pin) {
  if (typeof pin !== 'string' || !/^\d{4}$/.test(pin)) throw new AccessError(400, 'Use a 4-digit PIN.');
}
export async function hashPin(pin) {
  validatePin(pin);
  const salt = randomBytes(16).toString('hex');
  const hash = (await scrypt(pin, salt, 64)).toString('hex');
  return { salt, hash };
}
export async function verifyPin(pin, record) {
  validatePin(pin);
  const actual = await scrypt(pin, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export const tokenHash = token => createHash('sha256').update(token).digest('hex');
export const newToken = () => randomBytes(32).toString('hex');
export function assertRecentLogin(decoded, now, message = 'Sign out and sign in again before setting or changing your PIN.') {
  if (!Number.isFinite(decoded.auth_time) || now / 1000 - decoded.auth_time > 300 || decoded.auth_time > now / 1000 + 30) {
    throw new AccessError(401, message);
  }
}
/** A display name: trimmed, single-spaced, no control characters, 1-80 characters. */
export function normalizeDisplayName(value) {
  if (typeof value !== 'string') throw new AccessError(400, 'Enter a name.');
  const name = value.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();
  if (!name || name.length > 80) throw new AccessError(400, 'Use a name of 1 to 80 characters.');
  return name;
}
/** Optional free text: control characters removed, spaces collapsed, length limited. Messages keep line breaks. */
export function cleanText(value, max, label, multiline = false) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string') throw new AccessError(400, `${label} must be text.`);
  let text = value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ');
  text = multiline ? text.split('\n').map(line => line.replace(/ +/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim() : text.replace(/\s+/g, ' ').trim();
  if (text.length > max) throw new AccessError(400, `${label} must be ${max} characters or fewer.`);
  return text;
}
/** What a requester may see of their own access request. */
export function publicRequest(record) {
  if (!record || typeof record !== 'object') return null;
  return { status: record.status, requestedAt: record.requestedAt ?? null, updatedAt: record.updatedAt ?? null, decidedAt: record.decidedAt ?? null,
    note: record.note ?? '', company: record.company ?? '', role: record.role ?? '', message: record.message ?? '' };
}
export function publicUser(user, lastSeenAt = null, time = Date.now()) {
  const seen = Number.isFinite(lastSeenAt) ? lastSeenAt : null;
  return { uid: user.uid, email: user.email ?? '', name: user.displayName ?? '', disabled: user.disabled,
    lastSeenAt: seen, online: seen !== null && !user.disabled && time - seen <= ONLINE_WINDOW_MS,
    paidAccess: typeof user.customClaims?.paidAccess === 'boolean' ? user.customClaims.paidAccess : null,
    createdAt: user.metadata?.creationTime ?? '', lastSignInAt: user.metadata?.lastSignInTime ?? '' };
}

/** All state is in the private server database; none is trusted from the browser. */
/**
 * deleteUserData(uid) removes everything stored online for an account (its projects).
 * The HTTP handler supplies a Firestore recursive delete; tests supply a stub.
 */
export function createAdminService({ auth, db, ownerUid, now = Date.now, deleteUserData = async () => {} }) {
  const collection = db.collection('security');
  const pinRef = () => collection.doc(`pin_${ownerUid}`);
  const limiterRef = () => collection.doc(`attempts_${ownerUid}`);
  async function reserveAttempt() {
    await db.runTransaction(async tx => {
      const ref = limiterRef(); const data = (await tx.get(ref)).data(); const time = now();
      if (data?.until > time && data.count >= 5) throw new AccessError(429, 'Too many PIN attempts. Try again in 15 minutes.');
      tx.set(ref, { count: data?.until > time ? data.count + 1 : 1, until: data?.until > time ? data.until : time + SESSION_MS });
    });
  }
  async function session(token, uid, purpose) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw new AccessError(401, 'Enter your PIN to unlock this section.');
    const ref = collection.doc(`session_${tokenHash(token)}`);
    const [saved, pin] = await Promise.all([ref.get(), pinRef().get()]);
    const data = saved.data();
    if (!data || !isCurrentPin(pin.data()) || data.uid !== uid || data.purpose !== purpose || data.expiresAt <= now() || data.version !== pin.data()?.version) {
      throw new AccessError(401, 'Your PIN session expired. Unlock again.');
    }
    return ref;
  }
  const presenceRef = uid => db.collection('presence').doc(uid);
  const feedRef = () => collection.doc('notifications_feed');
  const requestRef = uid => collection.doc(`request_${uid}`);
  const requestIndexRef = () => collection.doc('request_index');
  const feedItems = data => (Array.isArray(data?.items) ? data.items : []);
  const unreadCount = data => feedItems(data).filter(item => item.createdAt > (data?.lastReadAt ?? 0)).length;
  async function notify(item) {
    await db.runTransaction(async tx => {
      const ref = feedRef(); const data = (await tx.get(ref)).data() ?? {};
      const entry = { id: newToken().slice(0, 16), createdAt: now(), ...item };
      tx.set(ref, { items: [entry, ...feedItems(data)].slice(0, NOTIFY_LIMIT), lastReadAt: data.lastReadAt ?? 0 });
    });
  }
  async function indexRequest(uid, record) {
    await db.runTransaction(async tx => {
      const ref = requestIndexRef(); const data = (await tx.get(ref)).data() ?? {};
      const requests = { ...(data.requests ?? {}) };
      if (record) requests[uid] = record; else delete requests[uid];
      const decided = Object.values(requests).filter(item => item.status !== 'pending').sort((a, b) => (b.decidedAt ?? 0) - (a.decidedAt ?? 0));
      for (const old of decided.slice(Math.max(0, REQUEST_INDEX_LIMIT - (Object.keys(requests).length - decided.length)))) delete requests[old.uid];
      tx.set(ref, { requests });
    });
  }
  async function decideRequest(uid, status, note = '') {
    const ref = requestRef(uid); const record = (await ref.get()).data();
    if (!record) return null;
    const updated = { ...record, status, note, decidedAt: now(), updatedAt: now() };
    await ref.set(updated); await indexRequest(uid, updated);
    return updated;
  }
  /** Records each new sign-in (a new auth_time) and notifies the owner about sign-ins by other accounts. */
  async function trackSignIn(user, decoded) {
    const authTime = Number(decoded.auth_time);
    if (!Number.isFinite(authTime)) return;
    const ref = presenceRef(user.uid);
    const previous = (await ref.get()).data();
    const last = Number.isFinite(previous?.lastAuthTime) ? previous.lastAuthTime : null;
    if (last !== null && authTime <= last) return;
    await ref.set({ lastAuthTime: authTime }, { merge: true });
    if (user.uid === ownerUid) return;
    const signedInAt = authTime * 1000;
    if (last === null && now() - signedInAt > LOGIN_BASELINE_MS) return;
    const created = Date.parse(user.metadata?.creationTime ?? '');
    const joined = last === null && Number.isFinite(created) && Math.abs(signedInAt - created) <= LOGIN_BASELINE_MS;
    await notify({ type: joined ? 'new-account' : 'sign-in', uid: user.uid, email: user.email ?? '', name: user.displayName ?? '',
      provider: typeof decoded.firebase?.sign_in_provider === 'string' ? decoded.firebase.sign_in_provider : '', at: signedInAt });
  }
  async function withPresence(users) {
    const time = now();
    const seen = await Promise.all(users.map(async account => {
      try { const value = (await presenceRef(account.uid).get()).data()?.lastSeenAt; return Number.isFinite(value) ? value : null; }
      catch { return null; }
    }));
    return users.map((account, index) => publicUser(account, seen[index], time));
  }
  async function removeAccount(targetUid) {
    await deleteUserData(targetUid);
    try { await presenceRef(targetUid).delete(); } catch { /* presence is best effort */ }
    try { await requestRef(targetUid).delete(); await indexRequest(targetUid, null); } catch { /* request cleanup is best effort */ }
    await auth.deleteUser(targetUid);
  }
  async function audit(uid, action, targetUid, status, id = newToken()) {
    await collection.doc(`audit_${id}`).set({ uid, action, targetUid, status, at: now() }, { merge: true });
    return id;
  }
  return async function execute({ action, body = {}, idToken, sessionToken }) {
    const decoded = await auth.verifyIdToken(idToken, true);
    const user = await auth.getUser(decoded.uid);
    if (user.disabled) throw new AccessError(403, 'This account is disabled.');
    if (action === 'access') {
      // Presence heartbeat: the app calls this about every minute while it is open.
      try { await presenceRef(user.uid).set({ lastSeenAt: now() }, { merge: true }); } catch { /* presence is best effort */ }
      try { await trackSignIn(user, decoded); } catch { /* sign-in notices are best effort */ }
    }
    if (action === 'delete-self') {
      // Any signed-in account may delete itself, except the owner account (it runs account management).
      if (user.uid === ownerUid) throw new AccessError(400, 'The owner account cannot be deleted.');
      if (body.confirm !== 'DELETE') throw new AccessError(400, 'Type DELETE to confirm.');
      assertRecentLogin(decoded, now(), 'For your security, sign out and sign in again, then delete your account within 5 minutes.');
      const id = await audit(user.uid, 'delete-self', user.uid, 'requested');
      try { await removeAccount(user.uid); }
      catch (error) { await audit(user.uid, 'delete-self', user.uid, 'failed-or-partial', id); throw error; }
      await audit(user.uid, 'delete-self', user.uid, 'completed', id);
      return { ok: true };
    }
    if (action === 'access') {
      const owner = user.uid === ownerUid && user.email?.toLowerCase() === OWNER_EMAIL && user.emailVerified;
      const result = { enabled: true, owner, paidAccess: typeof user.customClaims?.paidAccess === 'boolean' ? user.customClaims.paidAccess : null };
      if (owner) {
        try { result.notifications = { unread: unreadCount((await feedRef().get()).data()) }; } catch { result.notifications = { unread: 0 }; }
      } else {
        try { result.request = publicRequest((await requestRef(user.uid).get()).data()); } catch { result.request = null; }
      }
      return result;
    }
    if (action === 'request-access') {
      if (user.uid === ownerUid) throw new AccessError(400, 'The owner account already has full access.');
      if (user.customClaims?.paidAccess === true) throw new AccessError(409, 'This account already has full access.');
      const company = cleanText(body.company, 120, 'Company');
      const role = cleanText(body.role, 80, 'Role');
      const message = cleanText(body.message, 500, 'Message', true);
      const time = now(); const ref = requestRef(user.uid); const existing = (await ref.get()).data();
      if (existing?.status === 'pending' && time - existing.updatedAt < REQUEST_UPDATE_MS) throw new AccessError(429, 'Your request was sent a moment ago. You can update it in a few minutes.');
      if (existing?.status === 'declined' && time - existing.decidedAt < REQUEST_RETRY_MS) throw new AccessError(429, 'Your last request was declined. You can send a new request 24 hours after that decision.');
      const record = { uid: user.uid, email: user.email ?? '', name: user.displayName ?? '', company, role, message, status: 'pending',
        requestedAt: existing?.status === 'pending' ? existing.requestedAt : time, updatedAt: time, decidedAt: null, note: '' };
      await ref.set(record);
      await indexRequest(user.uid, record);
      if (existing?.status !== 'pending') await notify({ type: 'access-request', uid: user.uid, email: record.email, name: record.name, company, role, at: time });
      await audit(user.uid, 'request-access', user.uid, 'completed');
      return { request: publicRequest(record) };
    }
    assertOwner(user, ownerUid);
    // Notifications are owner-only (verified UID and email); reviewing requests still needs the PIN below.
    if (action === 'notifications') {
      const data = (await feedRef().get()).data() ?? {};
      const lastReadAt = data.lastReadAt ?? 0;
      return { items: feedItems(data).slice(0, 50).map(item => ({ ...item, read: item.createdAt <= lastReadAt })), unread: unreadCount(data), lastReadAt };
    }
    if (action === 'notifications-read' || action === 'notifications-clear') {
      await db.runTransaction(async tx => {
        const ref = feedRef(); const data = (await tx.get(ref)).data() ?? {};
        tx.set(ref, { items: action === 'notifications-clear' ? [] : feedItems(data), lastReadAt: now() });
      });
      return { ok: true, unread: 0 };
    }
    if (action === 'status') return { configured: isCurrentPin((await pinRef().get()).data()) };
    if (action === 'setup') {
      assertRecentLogin(decoded, now());
      const credential = await hashPin(body.pin);
      await db.runTransaction(async tx => {
        if (isCurrentPin((await tx.get(pinRef())).data())) throw new AccessError(409, 'A PIN is already configured. Unlock with your existing PIN.');
        tx.set(pinRef(), { ...credential, digits: PIN_DIGITS, version: newToken(), createdAt: now() });
      });
      await audit(user.uid, 'setup-pin', user.uid, 'completed');
      return { ok: true };
    }
    if (action === 'unlock') {
      if (!PIN_PURPOSES.includes(body.purpose)) throw new AccessError(400, 'Choose the section to unlock.');
      validatePin(body.pin);
      const pin = (await pinRef().get()).data();
      if (!isCurrentPin(pin)) throw new AccessError(409, 'Create your 4-digit PIN first.');
      await reserveAttempt();
      if (!await verifyPin(body.pin, pin)) throw new AccessError(401, 'Incorrect PIN.');
      const token = newToken(); const expiresAt = now() + SESSION_MS;
      await collection.doc(`session_${tokenHash(token)}`).set({ uid: user.uid, purpose: body.purpose, version: pin.version, expiresAt });
      await limiterRef().delete();
      return { token, expiresAt };
    }
    if (action === 'lock') {
      if (!PIN_PURPOSES.includes(body.purpose)) throw new AccessError(400, 'Invalid section.');
      await (await session(sessionToken, user.uid, body.purpose)).delete();
      return { ok: true };
    }
    await session(sessionToken, user.uid, 'management');
    if (action === 'change-pin') {
      assertRecentLogin(decoded, now());
      await reserveAttempt();
      const saved = await pinRef().get();
      if (!isCurrentPin(saved.data()) || !await verifyPin(body.currentPin, saved.data())) throw new AccessError(401, 'Incorrect current PIN.');
      const credential = await hashPin(body.pin);
      await db.runTransaction(async tx => {
        if ((await tx.get(pinRef())).data()?.version !== saved.data().version) throw new AccessError(409, 'PIN changed. Sign in again.');
        tx.set(pinRef(), { ...credential, digits: PIN_DIGITS, version: newToken(), createdAt: now() });
      });
      await audit(user.uid, 'change-pin', user.uid, 'completed');
      return { ok: true };
    }
    if (action === 'users') {
      if (body.email) {
        if (typeof body.email !== 'string' || body.email.length > 254) throw new AccessError(400, 'Enter a valid email.');
        try { return { users: await withPresence([await auth.getUserByEmail(body.email.trim())]), nextPage: null }; }
        catch (error) { if (error.code === 'auth/user-not-found') return { users: [], nextPage: null }; throw error; }
      }
      if (body.pageToken && (typeof body.pageToken !== 'string' || body.pageToken.length > 2000)) throw new AccessError(400, 'Invalid page.');
      const page = await auth.listUsers(50, body.pageToken || undefined);
      return { users: await withPresence(page.users), nextPage: page.pageToken ?? null };
    }
    if (action === 'requests') {
      const data = (await requestIndexRef().get()).data() ?? {};
      const requests = Object.values(data.requests ?? {}).sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1)
        || (b.status === 'pending' ? b.updatedAt - a.updatedAt : (b.decidedAt ?? 0) - (a.decidedAt ?? 0)));
      return { requests: requests.slice(0, 100) };
    }
    if (action === 'approve-request' || action === 'decline-request') {
      if (typeof body.uid !== 'string' || !body.uid || body.uid.length > 128 || body.uid === ownerUid) throw new AccessError(400, 'Choose a request.');
      const record = (await requestRef(body.uid).get()).data();
      if (!record) throw new AccessError(404, 'That request no longer exists.');
      const note = action === 'decline-request' ? cleanText(body.note, 300, 'Note', true) : '';
      const id = await audit(user.uid, action, body.uid, 'requested');
      try {
        if (action === 'approve-request') {
          const target = await auth.getUser(body.uid);
          await auth.setCustomUserClaims(target.uid, { ...target.customClaims, paidAccess: true });
        }
        const updated = await decideRequest(body.uid, action === 'approve-request' ? 'approved' : 'declined', note);
        await audit(user.uid, action, body.uid, 'completed', id);
        return { ok: true, request: updated };
      } catch (error) { await audit(user.uid, action, body.uid, 'failed-or-partial', id); throw error; }
    }
    if (action === 'update-name') {
      if (typeof body.uid !== 'string' || !body.uid || body.uid.length > 128) throw new AccessError(400, 'Choose an account.');
      const name = normalizeDisplayName(body.name);
      const target = await auth.getUser(body.uid);
      const id = await audit(user.uid, 'update-name', target.uid, 'requested');
      try { await auth.updateUser(target.uid, { displayName: name }); }
      catch (error) { await audit(user.uid, 'update-name', target.uid, 'failed-or-partial', id); throw error; }
      await audit(user.uid, 'update-name', target.uid, 'completed', id);
      return { ok: true, name };
    }
    if (!['enable', 'disable', 'revoke-sessions', 'grant-paid', 'revoke-paid', 'delete-account'].includes(action)) throw new AccessError(400, 'Unsupported action.');
    if (typeof body.uid !== 'string' || !body.uid || body.uid.length > 128 || body.uid === ownerUid) throw new AccessError(400, 'Choose another account. Owner access cannot be changed here.');
    const target = await auth.getUser(body.uid);
    const id = await audit(user.uid, action, target.uid, 'requested');
    try {
      if (action === 'enable' || action === 'disable') await auth.updateUser(target.uid, { disabled: action === 'disable' });
      if (action === 'grant-paid' || action === 'revoke-paid') await auth.setCustomUserClaims(target.uid, { ...target.customClaims, paidAccess: action === 'grant-paid' });
      if (action === 'grant-paid' && (await requestRef(target.uid).get()).data()?.status === 'pending') await decideRequest(target.uid, 'approved');
      if (['disable', 'revoke-sessions', 'revoke-paid'].includes(action)) await auth.revokeRefreshTokens(target.uid);
      if (action === 'delete-account') await removeAccount(target.uid);
      await audit(user.uid, action, target.uid, 'completed', id);
      return { ok: true };
    } catch (error) {
      await audit(user.uid, action, target.uid, 'failed-or-partial', id);
      throw error;
    }
  };
}
