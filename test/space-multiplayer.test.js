import assert from 'node:assert/strict';
import test from 'node:test';
import { handleSpaceMpRequest, MAX_ROOM_PLAYERS, SpaceDogfightRoom } from '../server/space-mp-room.js';
import { createMultiplayerManager } from '../src/space-sim/multiplayer.js';

const origin = 'https://wowcosmos.com/api/space-mp';
const state = { pos: [1, 2, 3], vel: [0, 0, 0], quat: [0, 0, 0, 1] };
const key = '0123456789abcdef'.repeat(3);

function sync(room, pilot = {}, env) {
  return handleSpaceMpRequest(new Request(`${origin}/sync`, {
    method: 'POST',
    body: JSON.stringify({ room, state, ...pilot }),
  }), env);
}

class TestSocket {
  messages = [];
  attachment = null;
  send(raw) { this.messages.push(JSON.parse(raw)); }
  close() {}
  serializeAttachment(data) { this.attachment = structuredClone(data); }
  deserializeAttachment() { return structuredClone(this.attachment); }
}

function joinSocket(room, ws, playerId, sessionKey = key) {
  if (!room.sockets.has(ws)) room.sockets.set(ws, null);
  return room.webSocketMessage(ws, JSON.stringify({
    type: 'join', playerId, sessionKey, callsign: 'WebSocket pilot', state,
  }));
}

test('configured room shares pilot membership, emotes and capacity across transports', async () => {
  const rooms = new Map();
  const env = {
    SPACE_ROOMS: {
      idFromName: slug => slug,
      get: slug => {
        if (!rooms.has(slug)) rooms.set(slug, new SpaceDogfightRoom(null, null));
        return rooms.get(slug);
      },
    },
  };
  const slug = 'azeroth-system';
  const room = env.SPACE_ROOMS.get(slug);
  const ws = new TestSocket();
  await joinSocket(room, ws, 'socket-pilot');
  const relay = { playerId: 'relay-pilot', callsign: 'Relay pilot' };
  const first = await (await sync(slug, relay, env)).json();
  assert.deepEqual(first.players.map(p => p.id), ['socket-pilot']);
  assert.equal(first.authoritative, true);
  assert.deepEqual(first.events, []);
  await (await sync(slug, { ...relay, events: [{ type: 'emote', text: 'Good flight' }] }, env)).json();
  assert.ok(ws.messages.some(msg => msg.type === 'emote' && msg.fromId === relay.playerId));
  room.webSocketMessage(ws, JSON.stringify({ type: 'emote', text: 'Good flight to you' }));
  const second = await (await sync(slug, { ...relay, eventSince: first.serverTime }, env)).json();
  assert.ok(second.events.some(msg => msg.type === 'emote' && msg.fromId === 'socket-pilot'));
  const list = await (await handleSpaceMpRequest(new Request(`${origin}/rooms`), env)).json();
  assert.equal(list.rooms.find(entry => entry.roomId === slug).pilotCount, 2);

  for (let i = 2; i < MAX_ROOM_PLAYERS; i++) {
    assert.equal((await sync(slug, { playerId: `other-pilot-${i}` }, env)).status, 200);
  }
  assert.equal((await sync(slug, { playerId: 'excess-pilot' }, env)).status, 409);
  const excess = new TestSocket();
  await joinSocket(room, excess, 'excess-pilot');
  assert.equal(excess.messages[0].code, 'room-full');
});

test('socket ownership survives an old close and a Durable Object wake', async () => {
  const old = new TestSocket();
  const fresh = new TestSocket();
  const room = new SpaceDogfightRoom(null, null);
  room.roomSlug = 'argus-system';
  await joinSocket(room, old, 'pilot-rejoining');
  room.players.get('pilot-rejoining').score = 17;
  await joinSocket(room, fresh, 'pilot-rejoining');
  room.webSocketClose(old);
  assert.equal(room.players.get('pilot-rejoining').score, 17);
  assert.equal(old.attachment, null);

  const restored = new SpaceDogfightRoom({ getWebSockets: () => [fresh] }, null);
  assert.equal(restored.roomSlug, 'argus-system');
  assert.equal(restored.players.get('pilot-rejoining').score, 17);
  fresh.messages = [];
  restored.webSocketMessage(fresh, JSON.stringify({ type: 'state', pos: [4, 5, 6] }));
  assert.ok(fresh.messages.some(msg => msg.type === 'snapshot' && msg.players[0].pos[0] === 4));
});

test('relay keeps background pilots, skips old events on join and remembers a quick departure', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1900000000000 });
  const slug = 'space-test-background-room';
  const ada = { playerId: 'background-pilot', sessionKey: key, background: true };
  await sync(slug, { ...ada, events: [{ type: 'emote', text: 'Hello' }] });
  t.mock.timers.tick(15000);
  const first = await (await sync(slug, { playerId: 'visiting-pilot' })).json();
  assert.deepEqual(first.players.map(p => p.id), [ada.playerId]);
  assert.deepEqual(first.events, []);
  assert.ok(!JSON.stringify(first).includes('sessionHash'));

  await sync(slug, { ...ada, events: [{ type: 'emote', text: 'Still here' }] });
  const afterJoin = await (await sync(slug, { playerId: 'visiting-pilot', eventSince: first.serverTime })).json();
  assert.equal(afterJoin.events.filter(event => event.type === 'emote').length, 1);
  assert.ok(afterJoin.events[0].eventId);
  assert.equal((await sync(slug, { playerId: ada.playerId, leave: true })).status, 403);
  assert.equal((await sync(slug, { ...ada, leave: true })).status, 200);
  assert.equal((await sync(slug, ada)).status, 410);
});

test('relay merges distinct event IDs with equal sequences and skips stale cached members', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1900000000000 });
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'caches');
  const cache = new Map();
  Object.defineProperty(globalThis, 'caches', {
    configurable: true,
    value: { default: {
      async match(req) { return cache.get(req.url)?.clone(); },
      async put(req, res) { cache.set(req.url, res.clone()); },
    } },
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'caches', descriptor);
    else delete globalThis.caches;
  });

  const slug = 'relay-cache-snapshot-test';
  const leaving = { playerId: 'leaving-pilot', sessionKey: key };
  const observer = { playerId: 'observer-pilot' };
  await sync(slug, leaving);
  const entry = await (await sync(slug, observer)).json();
  await sync(slug, { ...leaving, events: [{ type: 'emote', text: 'First event' }] });
  const keyUrl = [...cache.keys()].find(url => url.endsWith(slug));
  assert.ok(keyUrl);
  await sync(slug, { ...leaving, leave: true });
  const latest = await cache.get(keyUrl).clone().json();
  const emote = latest.events.find(event => event.type === 'emote');
  assert.ok(emote);

  cache.set(keyUrl, Response.json({
    ...latest,
    retiredPlayers: [],
    players: [...latest.players, entry.players[0]],
    events: [{ ...emote, text: 'Other event', eventId: 'another-isolate:1' }],
  }));
  t.mock.timers.tick(500);
  const merged = await (await sync(slug, { ...observer, eventSince: entry.serverTime })).json();
  assert.deepEqual(merged.players, []);
  assert.deepEqual(
    merged.events.filter(event => event.type === 'emote').map(event => event.text),
    ['First event', 'Other event'],
  );
});

const flush = () => new Promise(resolve => setImmediate(resolve));

test('room switch leaves a pending response behind, including a second join to the same room', async t => {
  const oldSyncs = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/rooms')) return Response.json({ ok: true, wsEnabled: false, rooms: [] });
    const payload = JSON.parse(options.body);
    if (payload.leave) return Response.json({ ok: true, left: true });
    return new Promise(resolve => oldSyncs.push({ resolve, payload, signal: options.signal }));
  });
  const manager = createMultiplayerManager();
  t.after(() => manager.dispose());

  const first = manager.joinRoom({ roomId: 'same-room', fillBots: false });
  await flush();
  assert.equal(oldSyncs.length, 1);
  const second = manager.joinRoom({ roomId: 'same-room', fillBots: false });
  assert.notEqual(first.playerId, second.playerId);
  assert.equal(oldSyncs[0].signal.aborted, true);
  assert.equal(oldSyncs.length, 2);
  oldSyncs[0].resolve(Response.json({ ok: true, self: { score: 37 } }));
  oldSyncs[1].resolve(Response.json({ ok: true, self: { score: 12 } }));
  await flush();
  assert.equal(manager.getState().matchScore, 12);
  assert.equal(manager.getState().connected, true);
  manager.leaveRoom();
  assert.deepEqual(manager.getState().scoreboard, []);
});

test('visibility changes sync promptly even while another relay request is pending', async t => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const doc = new EventTarget();
  doc.hidden = false;
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true });
  const pending = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/rooms')) return Response.json({ ok: true, wsEnabled: false });
    const payload = JSON.parse(options.body);
    if (payload.leave) return Response.json({ ok: true });
    return new Promise(resolve => pending.push({ resolve, payload }));
  });
  const manager = createMultiplayerManager();
  t.after(() => {
    manager.dispose();
    if (descriptor) Object.defineProperty(globalThis, 'document', descriptor);
    else delete globalThis.document;
  });
  manager.joinRoom({ fillBots: false });
  await flush();
  assert.equal(pending[0].payload.background, false);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  pending[0].resolve(Response.json({ ok: true }));
  await flush();
  assert.equal(pending[1].payload.background, true);
  pending[1].resolve(Response.json({ ok: true }));
  await flush();
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(pending[2].payload.background, false);
  pending[2].resolve(Response.json({ ok: true }));
});

test('relay reports a full room separately from first-attempt connection failure', async t => {
  let status = 409;
  const changes = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('/rooms')) return Response.json({ ok: true, wsEnabled: false, rooms: [] });
    if (JSON.parse(options.body).leave) return Response.json({ ok: true });
    return Response.json({ ok: false }, { status });
  });
  const manager = createMultiplayerManager({ onStateChange: change => changes.push(change.transport) });
  t.after(() => manager.dispose());
  manager.joinRoom({ fillBots: false });
  await flush();
  assert.equal(changes.at(-1), 'full');
  status = 503;
  manager.joinRoom({ fillBots: false });
  await flush();
  assert.equal(changes.at(-1), 'offline-arena');
});
