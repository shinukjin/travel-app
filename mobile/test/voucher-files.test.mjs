/** 티켓에 붙인 PDF — 원본은 폰에만 (2026-12-11 요청) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createVoucherFiles, fileSizeLabel, isPdf, safeName } from '../src/voucherFiles.js';

const DIR = 'file:///docs/vouchers/';

function setup() {
  const disk = new Set();
  let map = {};
  let seq = 0;
  const fs = {
    makeDirectoryAsync: async () => {},
    copyAsync: async ({ from, to }) => {
      if (from === 'file:///broken') throw new Error('복사 실패');
      disk.add(to);
    },
    deleteAsync: async (uri) => {
      for (const f of disk) if (f.startsWith(uri)) disk.delete(f);
    }
  };
  const store = createVoucherFiles({
    fs,
    dir: DIR,
    load: async () => structuredClone(map),
    persist: async (next) => {
      map = next;
    },
    newId: () => `id${++seq}`
  });
  return { store, disk };
}

const pdf = (name, uri = `file:///cache/${name}`) => ({ uri, name, mimeType: 'application/pdf', size: 2048 });

test('PDF 만 받고, 이름의 위험한 글자는 지운다', () => {
  assert.ok(isPdf({ name: 'a.PDF' }));
  assert.ok(isPdf({ name: 'noext', mimeType: 'application/pdf' }));
  assert.ok(!isPdf({ name: 'a.png', mimeType: 'image/png' }));
  assert.equal(safeName('../e티켓 #1?.pdf'), '..e티켓 1.pdf');
  assert.equal(safeName(''), '파일.pdf');
  assert.equal(safeName('noext'), 'noext.pdf');
  assert.equal(fileSizeLabel(2048), '2KB');
  assert.equal(fileSizeLabel(1.5 * 1024 * 1024), '1.5MB');
  assert.equal(fileSizeLabel(0), '');
});

test('한 티켓에 여러 장을 붙이고, 원래 이름으로 보관한다', async () => {
  const { store, disk } = setup();
  await store.attach(7, pdf('내 항공권.pdf'));
  await store.attach(7, pdf('배우자 항공권.pdf'));
  const list = (await store.all())[7];
  assert.deepEqual(list.map((f) => f.name), ['내 항공권.pdf', '배우자 항공권.pdf']);
  assert.equal(store.uri(list[0]), `${DIR}id1/${encodeURIComponent('내 항공권.pdf')}`);
  assert.equal(disk.size, 2);
});

test('동시에 붙여도 하나가 사라지지 않는다', async () => {
  const { store } = setup();
  await Promise.all([store.attach(1, pdf('a.pdf')), store.attach(1, pdf('b.pdf'))]);
  assert.equal((await store.all())[1].length, 2);
});

test('복사에 실패하면 목록에 남기지 않고, 다음 작업은 계속된다', async () => {
  const { store } = setup();
  await assert.rejects(store.attach(1, pdf('x.pdf', 'file:///broken')));
  await assert.rejects(store.attach(1, { uri: 'file:///a.png', name: 'a.png', mimeType: 'image/png' }), /PDF/);
  assert.deepEqual(await store.all(), {});
  await store.attach(1, pdf('ok.pdf'));
  assert.equal((await store.all())[1].length, 1);
});

test('지우면 파일과 목록에서 함께 사라진다', async () => {
  const { store, disk } = setup();
  await store.attach(3, pdf('a.pdf'));
  const [file] = (await store.all())[3];
  await store.detach(3, file.id);
  assert.deepEqual(await store.all(), {});
  assert.equal(disk.size, 0);
});

test('서버로 올리지 않고, 티켓 화면에서 열기·공유·삭제한다', () => {
  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  assert.doesNotMatch(read('voucherFiles.js') + read('pdfDevice.js'), /supabase|from '\.\/api'/);
  assert.match(read('pdfDevice.js'), /android\.intent\.action\.VIEW/);
  assert.match(read('pdfDevice.js'), /flags: 1/);
  assert.match(read('pdfDevice.web.js'), /supported = false/);
  const parts = read('components/voucher/VoucherFiles.js');
  for (const label of ['열기', '공유', '삭제']) assert.match(parts, new RegExp(label));
  assert.match(read('screens/VoucherScreen.js'), /<VoucherFiles/);
  // 티켓은 저장됐는데 파일만 실패하면 다시 만들게 하지 않는다
  assert.match(read('screens/VoucherScreen.js'), /PDF를 붙이지 못했어요/);
});
