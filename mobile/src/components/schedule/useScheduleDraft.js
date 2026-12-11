import { useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { api } from '../../api';
import { confirm } from '../../confirm';
import { useToast } from '../../Toast';

/** 숫자만 입력해도 09:30 형태로 만든다 */
export function formatTimeInput(text) {
  const d = String(text ?? '').replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
}

export function validTime(value) {
  if (!value) return true;
  const m = /^(\d{2}):(\d{2})$/.exec(value);
  return !!m && Number(m[1]) < 24 && Number(m[2]) < 60;
}

/** 마지막 일정 1시간 뒤 (없으면 09:00) */
function nextSlot(value) {
  if (!value || !validTime(value)) return '09:00';
  const [h, m] = value.split(':').map(Number);
  return `${String(Math.min(h + 1, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const toDraft = (item) => ({
  key: String(item.id),
  place: item.place,
  startTime: item.startTime ? String(item.startTime).slice(0, 5) : '',
  note: item.note || ''
});

let draftSeq = 0;
const newDraft = (place, startTime) => ({ key: `new-${++draftSeq}`, place, startTime, note: '' });

const signature = (list) => JSON.stringify(list.map((d) => [d.place?.id, d.startTime, d.note]));

/**
 * 하루 일정 편집. 편집을 시작한 날(editDayId)에 저장하므로,
 * 편집 중에 날짜가 바뀌어도(자정 등) 다른 날을 덮어쓰지 않는다.
 */
export function useScheduleDraft({ trip, days, refresh }) {
  const toast = useToast();
  const [editDayId, setEditDayId] = useState(null);
  const [draft, setDraft] = useState([]);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(() => new Set());
  // 장소 추가 화면에서 지운 내 장소: 일정을 저장할 때 한 번만 확인하고 실제로 삭제한다
  const [pendingDel, setPendingDel] = useState(() => new Map());
  const [addedCount, setAddedCount] = useState(0);

  const day = days.find((d) => d.id === editDayId) || null;
  const editing = Boolean(day);

  useEffect(() => {
    setEditDayId(null);
    setPickerOpen(false);
  }, [trip?.id]);

  const addedIds = useMemo(() => new Set(draft.map((d) => d.place?.id).filter(Boolean)), [draft]);
  const pendingIds = useMemo(() => new Set(pendingDel.keys()), [pendingDel]);
  const dirty = editing && (pendingDel.size > 0 || signature(draft) !== signature((day.items || []).map(toDraft)));

  function start(target) {
    setPendingDel(new Map());
    setNotesOpen(new Set());
    setDraft((target.items || []).map(toDraft));
    setEditDayId(target.id);
  }

  function openPicker() {
    setAddedCount(0);
    setPickerOpen(true);
  }

  function startWithPicker(target) {
    start(target);
    openPicker();
  }

  function cancel() {
    if (!dirty) {
      setEditDayId(null);
      return;
    }
    confirm('변경 사항을 버릴까요?', '저장하지 않은 수정 내용이 사라져요.', () => setEditDayId(null), '버리기');
  }

  const patch = (key, change) => setDraft((list) => list.map((d) => (d.key === key ? { ...d, ...change } : d)));
  const remove = (key) => setDraft((list) => list.filter((d) => d.key !== key));
  const openNote = (key) => setNotesOpen((set) => new Set(set).add(key));

  function move(index, delta) {
    setDraft((list) => {
      const next = [...list];
      const to = index + delta;
      if (to < 0 || to >= next.length) return list;
      [next[index], next[to]] = [next[to], next[index]];
      return next;
    });
  }

  function sortByTime() {
    setDraft((list) =>
      list
        .map((d, i) => ({ d, i }))
        .sort((a, b) => {
          if (!a.d.startTime && !b.d.startTime) return a.i - b.i;
          if (!a.d.startTime) return 1;
          if (!b.d.startTime) return -1;
          return a.d.startTime.localeCompare(b.d.startTime) || a.i - b.i;
        })
        .map((x) => x.d)
    );
  }

  /** 장소 추가 화면에서 내 장소 삭제: 목록에서만 숨기고, 저장할 때 실제로 지운다 */
  function stageDelete(place) {
    setPendingDel((m) => new Map(m).set(place.id, place));
    setDraft((list) => list.filter((d) => d.place?.id !== place.id));
  }

  function pickPlace(place) {
    setDraft((list) => [...list, newDraft(place, nextSlot(list[list.length - 1]?.startTime))]);
    setAddedCount((n) => n + 1);
  }

  async function doSave() {
    setSaving(true);
    try {
      await api.replaceScheduleItems(
        day.id,
        draft.map((d, i) => ({ placeId: d.place.id, sortOrder: i, startTime: d.startTime || null, note: d.note.trim() || null }))
      );
      for (const id of pendingDel.keys()) await api.deletePlace(id);
      setPendingDel(new Map());
      await refresh();
      setEditDayId(null);
      toast.show('일정을 저장했어요');
    } catch (e) {
      Alert.alert('저장 실패', e.message || '네트워크 연결을 확인해 주세요.');
    } finally {
      setSaving(false);
    }
  }

  /** 저장: 삭제 예정 장소가 있으면 그때 한 번만 확인한다 */
  function save() {
    if (draft.some((d) => !validTime(d.startTime))) {
      Alert.alert('시간 형식을 확인해 주세요', '예: 09:30 (24시간제)');
      return;
    }
    if (pendingDel.size) {
      const names = [...pendingDel.values()].map((p) => p.name);
      const shown = names.slice(0, 3).join(', ') + (names.length > 3 ? ` 외 ${names.length - 3}곳` : '');
      confirm(
        `내 장소 ${names.length}곳을 삭제하고 저장할까요?`,
        `${shown}\n삭제한 장소는 다른 날짜 일정에서도 사라져요.`,
        doSave,
        '삭제하고 저장'
      );
      return;
    }
    doSave();
  }

  return {
    editing,
    editDayId,
    day,
    draft,
    dirty,
    saving,
    notesOpen,
    start,
    startWithPicker,
    cancel,
    save,
    patch,
    move,
    remove,
    sortByTime,
    openNote,
    openPicker,
    picker: {
      visible: pickerOpen,
      onClose: () => setPickerOpen(false),
      onPick: pickPlace,
      onDelete: stageDelete,
      onUndoDelete: () => setPendingDel(new Map()),
      addedCount,
      addedIds,
      pendingDelete: pendingIds,
      tripCountry: trip?.country || '',
      focusCountry: day?.country || '',
      focusCity: day?.city || ''
    }
  };
}
