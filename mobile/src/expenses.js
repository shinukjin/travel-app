/**
 * 지출 계산과 "폰에 먼저 저장 → 나중에 서버" 저장소. 의존성이 없어 node 로 검사한다.
 * syncStatus: pending(서버에 올릴 것) / synced / deleted(서버에서 지울 것)
 */

export const CATEGORIES = [
  { id: 'FOOD', label: '식사' },
  { id: 'TRANSPORT', label: '교통' },
  { id: 'TICKET', label: '입장료' },
  { id: 'SHOPPING', label: '쇼핑' },
  { id: 'OTHER', label: '기타' }
];

export const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label || '기타';

const SYMBOLS = { EUR: '€', USD: '$', GBP: '£', JPY: '¥' };

/** 쉼표를 뺀 0보다 큰 금액. 아니면 null */
export function parseAmount(text) {
  const n = Number(String(text ?? '').replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

export const formatKrw = (krw) => `${Math.round(krw).toLocaleString('ko-KR')}원`;

export function formatMoney(amount, currency) {
  if (currency === 'KRW') return formatKrw(amount);
  const text = amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return SYMBOLS[currency] ? `${SYMBOLS[currency]}${text}` : `${currency} ${text}`;
}

/** 원화 합계를 여행지 통화로 크게, 원화는 작게. 환율이 없으면 원화만 */
export function totalLabels(krw, currency, rate) {
  if (currency === 'KRW' || !rate) return { main: formatKrw(krw), sub: '' };
  return { main: formatMoney(krw / rate, currency), sub: `약 ${formatKrw(krw)}` };
}

/** rateOf(통화) = 1 단위가 몇 원인지 */
export function summarize(list, rateOf) {
  let krw = 0;
  const dates = new Map();
  const categories = new Map();
  for (const x of list) {
    const value = x.amount * (rateOf(x.currency) || 0);
    krw += value;
    const day = dates.get(x.date) || { date: x.date, krw: 0, count: 0 };
    day.krw += value;
    day.count += 1;
    dates.set(x.date, day);
    categories.set(x.category, (categories.get(x.category) || 0) + value);
  }
  return {
    krw,
    byDate: [...dates.values()].sort((a, b) => b.date.localeCompare(a.date)),
    byCategory: CATEGORIES.filter((c) => categories.has(c.id)).map((c) => ({ ...c, krw: categories.get(c.id) }))
  };
}

/** 서버 목록을 받아들인다. 아직 못 보낸 내 변경이 서버 값보다 우선 */
export function mergeExpenses(local, server, tripId) {
  const waiting = local.filter((x) => x.tripId === tripId && x.syncStatus !== 'synced');
  const held = new Set(waiting.map((x) => x.clientId));
  return [
    ...local.filter((x) => x.tripId !== tripId),
    ...waiting,
    ...server.filter((x) => !held.has(x.clientId)).map((x) => ({ ...x, syncStatus: 'synced' }))
  ];
}

/**
 * load/persist: 폰 저장, remote: { list(tripId), save(지출), remove(clientId) }.
 * 저장 칸의 읽고 쓰기만 순서대로 하고, 서버 요청은 밖에서 해서 입력이 막히지 않게 한다.
 */
export function createExpenseStore({ load, persist, remote }) {
  let queue = Promise.resolve();
  const change = (fn) => {
    const run = queue.then(async () => persist(fn(await load())));
    queue = run.catch(() => {});
    return run;
  };
  let running = Promise.resolve();
  let revision = 0;
  const stamp = () => `${Date.now()}-${(revision += 1)}`;

  async function push(tripId) {
    const waiting = (await load()).filter((x) => x.tripId === tripId && x.syncStatus !== 'synced');
    for (const x of waiting) {
      // 보내는 동안 다시 고쳤으면(rev 가 달라짐) 표시를 바꾸지 않는다
      const same = (y) => y.clientId === x.clientId && y.rev === x.rev;
      if (x.syncStatus === 'deleted') {
        await remote.remove(x.clientId);
        await change((list) => list.filter((y) => !same(y)));
      } else {
        const { syncStatus, rev, ...row } = x;
        await remote.save(row);
        await change((list) => list.map((y) => (same(y) ? { ...y, syncStatus: 'synced' } : y)));
      }
    }
  }

  async function syncOnce(tripId) {
    try {
      await push(tripId);
      const server = await remote.list(tripId);
      await change((list) => mergeExpenses(list, server, tripId));
      return true;
    } catch {
      return false; // 오프라인이거나 테이블이 아직 없다 — 다음에 다시
    }
  }

  return {
    list: async (tripId) => (await load()).filter((x) => x.tripId === tripId && x.syncStatus !== 'deleted'),
    put: (expense) =>
      change((list) => [
        ...list.filter((x) => x.clientId !== expense.clientId),
        { ...expense, syncStatus: 'pending', rev: stamp() }
      ]),
    remove: (clientId) =>
      change((list) => list.map((x) => (x.clientId === clientId ? { ...x, syncStatus: 'deleted', rev: stamp() } : x))),
    /** 동시에 두 번 돌지 않게 이어 붙인다. 성공하면 true */
    sync: (tripId) => {
      running = running.then(() => syncOnce(tripId));
      return running;
    },
    dropSynced: () => change((list) => list.filter((x) => x.syncStatus !== 'synced'))
  };
}
