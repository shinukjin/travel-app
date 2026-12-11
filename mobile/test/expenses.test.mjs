import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as e from '../src/expenses.js';

/** 메모리 저장소와 켜고 끌 수 있는 가짜 서버 */
function setup() {
  let local = [];
  const server = new Map();
  const net = { up: true, onSave: null };
  const need = () => {
    if (!net.up) throw new Error('offline');
  };
  const store = e.createExpenseStore({
    load: async () => structuredClone(local),
    persist: async (list) => {
      local = structuredClone(list);
    },
    remote: {
      list: async (tripId) => {
        need();
        return [...server.values()].filter((x) => x.tripId === tripId);
      },
      save: async (x) => {
        need();
        await net.onSave?.(x);
        server.set(x.clientId, structuredClone(x));
      },
      remove: async (id) => {
        need();
        server.delete(id);
      }
    }
  });
  return { store, server, net, local: () => local };
}

const tart = { clientId: 'a', tripId: 1, amount: 12.8, currency: 'EUR', category: 'FOOD', memo: '에그타르트', date: '2027-01-10', time: '12:48' };

test('금액 입력: 0·빈 값·글자는 받지 않는다', () => {
  assert.equal(e.parseAmount('1,234.5'), 1234.5);
  for (const bad of ['', '0', 'abc', '-3', '1.2.3']) assert.equal(e.parseAmount(bad), null, bad);
});

test('오프라인에서 적어도 남고, 연결되면 올라간다', async () => {
  const s = setup();
  s.net.up = false;
  await s.store.put(tart);
  await s.store.sync(1);
  assert.equal(s.local()[0].syncStatus, 'pending');
  assert.equal(s.server.size, 0);
  s.net.up = true;
  await s.store.sync(1);
  assert.equal(s.local()[0].syncStatus, 'synced');
  assert.equal(s.server.get('a').memo, '에그타르트');
});

test('올리는 도중에 고치면 고친 내용이 남는다', async () => {
  const s = setup();
  await s.store.put(tart);
  s.net.onSave = async () => {
    s.net.onSave = null;
    await s.store.put({ ...tart, amount: 20 });
  };
  await s.store.sync(1);
  assert.equal(s.local()[0].amount, 20);
  assert.equal(s.local()[0].syncStatus, 'pending');
  await s.store.sync(1);
  assert.equal(s.server.get('a').amount, 20);
});

test('지우면 목록에서 바로 빠지고, 서버에서는 연결될 때 지워진다', async () => {
  const s = setup();
  await s.store.put(tart);
  await s.store.sync(1);
  s.net.up = false;
  await s.store.remove('a');
  await s.store.sync(1);
  assert.deepEqual(await s.store.list(1), []);
  assert.equal(s.server.size, 1);
  s.net.up = true;
  await s.store.sync(1);
  assert.equal(s.server.size, 0);
  assert.deepEqual(s.local(), []);
});

test('다른 폰에서 지우거나 더한 것은 동기화 때 반영된다', async () => {
  const s = setup();
  await s.store.put(tart);
  await s.store.sync(1);
  s.server.delete('a');
  s.server.set('b', { ...tart, clientId: 'b' });
  await s.store.sync(1);
  assert.deepEqual((await s.store.list(1)).map((x) => x.clientId), ['b']);
});

test('저장 데이터 비우기: 못 올린 지출은 남긴다', async () => {
  const s = setup();
  await s.store.put(tart);
  await s.store.sync(1);
  s.net.up = false;
  await s.store.put({ ...tart, clientId: 'c' });
  await s.store.dropSynced();
  assert.deepEqual(s.local().map((x) => x.clientId), ['c']);
});

test('합계: 원화와 현지 통화를 섞어도 원화로 모은다', () => {
  const rateOf = (c) => ({ KRW: 1, EUR: 1500 })[c];
  const list = [tart, { ...tart, clientId: 'b', amount: 3000, currency: 'KRW', category: 'TRANSPORT', date: '2027-01-11' }];
  const sum = e.summarize(list, rateOf);
  assert.equal(sum.krw, 22200);
  assert.deepEqual(sum.byDate, [
    { date: '2027-01-11', krw: 3000, count: 1 },
    { date: '2027-01-10', krw: 19200, count: 1 }
  ]);
  assert.deepEqual(sum.byCategory.map((c) => [c.id, c.krw]), [['FOOD', 19200], ['TRANSPORT', 3000]]);
});

test('금액 표시', () => {
  assert.equal(e.formatMoney(48.5, 'EUR'), '€48.50');
  assert.equal(e.formatMoney(12000, 'KRW'), '12,000원');
  assert.equal(e.formatKrw(72340.4), '72,340원');
  assert.deepEqual(e.totalLabels(15000, 'EUR', 1500), { main: '€10.00', sub: '약 15,000원' });
  assert.deepEqual(e.totalLabels(15000, 'KRW', 1), { main: '15,000원', sub: '' });
  assert.deepEqual(e.totalLabels(15000, 'EUR', null), { main: '15,000원', sub: '' });
});
