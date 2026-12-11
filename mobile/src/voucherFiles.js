/**
 * 티켓에 붙인 PDF. 원본은 이 폰의 앱 전용 폴더에만 두고 서버에는 올리지 않는다.
 * 파일 시스템과 저장소를 넘겨받아 node 로 바로 검사한다.
 */

export function isPdf({ name, mimeType } = {}) {
  return mimeType === 'application/pdf' || /\.pdf$/i.test(name || '');
}

/** 폴더를 벗어나거나 주소를 끊는 글자를 지운 파일 이름 */
export function safeName(name) {
  const clean = String(name || '').replace(/[\\/:*?"<>|#%]/g, '').trim();
  if (!clean) return '파일.pdf';
  return /\.pdf$/i.test(clean) ? clean : `${clean}.pdf`;
}

export function fileSizeLabel(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

/** 목록은 { 티켓 id: [{ id, name, size }] }. 파일은 dir/<id>/<이름> — 공유할 때 원래 이름이 보인다 */
export function createVoucherFiles({ fs, dir, load, persist, newId }) {
  // 읽고 고쳐 쓰는 동안 다른 작업이 끼어들면 목록이 덮이므로 한 줄로 세운다
  let queue = Promise.resolve();
  const inOrder = (job) => {
    const run = queue.then(job);
    queue = run.catch(() => {});
    return run;
  };

  return {
    all: () => load(),
    uri: (file) => `${dir}${file.id}/${encodeURIComponent(file.name)}`,

    attach(voucherId, asset) {
      return inOrder(async () => {
        if (!isPdf(asset)) throw new Error('PDF 파일만 붙일 수 있어요.');
        const file = { id: newId(), name: safeName(asset.name), size: asset.size || 0 };
        await fs.makeDirectoryAsync(`${dir}${file.id}/`, { intermediates: true });
        await fs.copyAsync({ from: asset.uri, to: this.uri(file) });
        const map = await load();
        await persist({ ...map, [voucherId]: [...(map[voucherId] || []), file] });
      });
    },

    detach(voucherId, fileId) {
      return inOrder(async () => {
        await fs.deleteAsync(`${dir}${fileId}/`, { idempotent: true });
        const map = await load();
        const rest = (map[voucherId] || []).filter((f) => f.id !== fileId);
        if (rest.length) map[voucherId] = rest;
        else delete map[voucherId];
        await persist(map);
      });
    }
  };
}
