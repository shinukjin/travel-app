<template>
  <section v-if="loaded" class="packing-page">
    <div class="page-head">
      <div>
        <p class="crumb">콘텐츠 / 준비물</p>
        <h2>준비물</h2>
        <p class="lead">여권·충전기·상비약처럼 여행 전에 챙길 물건을 체크리스트로 관리합니다.</p>
      </div>
      <button type="button" @click="openCreate">+ 상세 등록</button>
    </div>

    <!-- 진행률 요약 카드 -->
    <div class="pack-summary">
      <div class="pack-summary-top">
        <div class="pack-summary-left">
          <select v-if="trips.length > 1" v-model.number="tripFilter" class="pack-trip-select">
            <option :value="0">모든 여행</option>
            <option v-for="trip in trips" :key="trip.id" :value="trip.id">{{ trip.title }}</option>
          </select>
          <span v-else-if="trips.length === 1" class="pack-trip-name">{{ trips[0].title }}</span>
          <div class="pack-metrics">
            <strong>{{ packedCount }} / {{ tripScopedItems.length }}</strong>
            <span class="muted">챙김 완료</span>
            <span v-if="remainingCount > 0" class="pack-remain">남은 준비물 {{ remainingCount }}개</span>
            <span v-else-if="tripScopedItems.length > 0" class="pack-all-done">모두 챙겼어요 ✓</span>
          </div>
        </div>
        <div class="pack-percent" :class="{ complete: progressPercent === 100 && tripScopedItems.length > 0 }">
          {{ progressPercent }}%
        </div>
      </div>
      <div class="pack-progress-track">
        <div
          class="pack-progress-fill"
          :class="{ complete: progressPercent === 100 && tripScopedItems.length > 0 }"
          :style="{ width: `${progressPercent}%` }"
        ></div>
      </div>

      <div class="pack-summary-controls">
        <div class="pack-segments" role="tablist">
          <button
            v-for="seg in packedFilters"
            :key="seg.id"
            type="button"
            class="pack-seg"
            :class="{ active: packed === seg.id }"
            @click="packed = seg.id"
          >
            {{ seg.label }}
            <span class="pack-seg-count">{{ seg.count }}</span>
          </button>
        </div>
        <div class="pack-search-wrap">
          <input v-model="query" class="pack-search" placeholder="준비물 이름, 메모 검색…" />
          <button v-if="query" type="button" class="pack-search-clear" @click="query = ''">✕</button>
        </div>
      </div>
    </div>

    <!-- 빠른 추가 바 -->
    <div v-if="trips.length" class="pack-quick-box">
      <form class="pack-quick-form" @submit.prevent="quickAdd">
        <select v-if="tripFilter === 0 && trips.length > 1" v-model.number="quick.tripId" class="pack-quick-trip">
          <option v-for="trip in trips" :key="trip.id" :value="trip.id">{{ trip.title }}</option>
        </select>
        <select v-model="quick.category" class="pack-quick-cat">
          <option v-for="(label, id) in PACKING" :key="id" :value="id">{{ label }}</option>
        </select>
        <input
          v-model="quick.name"
          class="pack-quick-name"
          required
          placeholder="준비물 입력 후 Enter"
        />
        <input v-model.number="quick.quantity" class="pack-quick-qty" type="number" min="1" title="수량" />
        <input v-model="quick.note" class="pack-quick-note" placeholder="메모 (선택)" />
        <button type="submit" class="sm" :disabled="quickSaving">추가</button>
      </form>
      <div v-if="unusedHints.length" class="pack-hints-row">
        <span class="pack-hints-label">추천</span>
        <button
          v-for="hint in unusedHints"
          :key="hint.name"
          type="button"
          class="pack-hint-chip"
          @click="addHint(hint)"
        >
          + {{ hint.name }}
        </button>
      </div>
    </div>

    <!-- 분류별 체크리스트 카드 그리드 -->
    <div v-if="groupedItems.length" class="pack-grid">
      <section
        v-for="group in groupedItems"
        :key="group.category"
        class="pack-card"
        :class="{ collapsed: collapsed[group.category] }"
      >
        <header class="pack-card-head" :class="group.category.toLowerCase()" @click="toggleGroup(group.category)">
          <div class="pack-card-title">
            <strong class="pack-card-name">{{ packingLabel(group.category) }}</strong>
            <span class="pack-card-stat">
              {{ group.doneCount }}/{{ group.items.length }}
            </span>
          </div>
          <span class="pack-chevron">{{ collapsed[group.category] ? '▸' : '▾' }}</span>
        </header>

        <ul v-show="!collapsed[group.category]" class="pack-list">
          <li
            v-for="item in group.items"
            :key="item.id"
            class="pack-item"
            :class="{ done: item.packed }"
          >
            <label class="pack-item-main">
              <input
                type="checkbox"
                class="pack-checkbox"
                :checked="item.packed"
                @change="togglePacked(item)"
              />
              <span class="pack-item-body">
                <span class="pack-item-line">
                  <strong class="pack-item-name">{{ item.name }}</strong>
                  <span v-if="item.quantity > 1" class="pack-qty-badge">×{{ item.quantity }}</span>
                  <span v-if="tripFilter === 0 && trips.length > 1" class="pack-trip-tag">{{ tripTitle(item.tripId) }}</span>
                </span>
                <span v-if="item.note" class="pack-item-note">{{ item.note }}</span>
              </span>
            </label>
            <div class="pack-item-actions">
              <button type="button" class="pack-icon-btn" title="수정" @click="edit(item)">수정</button>
              <button type="button" class="pack-icon-btn danger" title="삭제" @click="remove(item)">삭제</button>
            </div>
          </li>
        </ul>
      </section>
    </div>

    <!-- 빈 상태 -->
    <div v-else class="pack-empty-card">
      <template v-if="!tripScopedItems.length">
        <h3>아직 등록된 준비물이 없어요</h3>
        <p class="muted">위 입력창에 바로 적거나 추천 준비물 버튼을 눌러 체크리스트를 시작해 보세요.</p>
      </template>
      <template v-else>
        <h3>조건에 맞는 준비물이 없어요</h3>
        <p class="muted">필터나 검색어를 바꾸면 다른 준비물을 볼 수 있습니다.</p>
        <button type="button" class="ghost sm" @click="resetFilters">필터 초기화</button>
      </template>
    </div>

    <!-- 상세 등록/수정 드로어 -->
    <Transition name="backdrop-fade">
      <div v-if="open" class="drawer-backdrop" @click="close"></div>
    </Transition>
    <Transition name="drawer-slide">
      <aside v-if="open" class="drawer">
        <header>
          <h3>{{ form.id ? '준비물 수정' : '준비물 등록' }}</h3>
          <button type="button" class="ghost sm" @click="close">닫기</button>
        </header>
        <form @submit.prevent="save">
          <div class="form-row">
            <label>여행</label>
            <select v-model.number="form.tripId" required>
              <option v-for="trip in trips" :key="trip.id" :value="trip.id">{{ trip.title }}</option>
            </select>
          </div>
          <div class="form-row"><label>이름</label><input v-model="form.name" required placeholder="여권, 충전기…" /></div>
          <div class="form-row">
            <label>분류</label>
            <select v-model="form.category">
              <option v-for="(label, id) in PACKING" :key="id" :value="id">{{ label }}</option>
            </select>
          </div>
          <div class="form-row"><label>수량</label><input v-model.number="form.quantity" type="number" min="1" /></div>
          <div class="form-row"><label>메모</label><input v-model="form.note" placeholder="기내 휴대, 유효기간 확인…" /></div>
          <label class="pack-check">
            <input v-model="form.packed" type="checkbox" />
            이미 챙김
          </label>
          <div class="actions">
            <button type="submit">저장</button>
            <button type="button" class="ghost" @click="close">취소</button>
          </div>
        </form>
      </aside>
    </Transition>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { api } from '../api';
import { PACKING, PACKING_HINTS, packingLabel } from '../labels';

const trips = ref([]);
const items = ref([]);
const loaded = ref(false);
const query = ref('');
const tripFilter = ref(0);
const packed = ref('ALL');
const collapsed = reactive({});
const quickSaving = ref(false);

const quick = reactive({
  tripId: 0,
  category: 'DOCS',
  name: '',
  quantity: 1,
  note: ''
});

const open = ref(false);
const form = reactive(empty());

function empty() {
  return { id: null, tripId: 0, name: '', category: 'DOCS', quantity: 1, note: '', packed: false, sortOrder: 0 };
}

function tripTitle(id) {
  return trips.value.find((trip) => trip.id === id)?.title || '-';
}

const targetTripId = computed(() => {
  if (tripFilter.value) return tripFilter.value;
  return quick.tripId || trips.value[0]?.id || 0;
});

watch(tripFilter, (id) => {
  if (id) quick.tripId = id;
});

const tripScopedItems = computed(() =>
  tripFilter.value ? items.value.filter((item) => item.tripId === tripFilter.value) : items.value
);

const packedCount = computed(() => tripScopedItems.value.filter((item) => item.packed).length);
const remainingCount = computed(() => tripScopedItems.value.length - packedCount.value);
const progressPercent = computed(() =>
  tripScopedItems.value.length ? Math.round((packedCount.value / tripScopedItems.value.length) * 100) : 0
);

const packedFilters = computed(() => [
  { id: 'ALL', label: '전체', count: tripScopedItems.value.length },
  { id: 'OPEN', label: '아직 안 챙김', count: remainingCount.value },
  { id: 'DONE', label: '챙김 완료', count: packedCount.value }
]);

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return tripScopedItems.value.filter((item) => {
    const packedOk = packed.value === 'ALL' || (packed.value === 'DONE') === !!item.packed;
    const text = `${item.name} ${item.note || ''}`.toLowerCase();
    return packedOk && (!q || text.includes(q));
  });
});

const groupedItems = computed(() => {
  const order = Object.keys(PACKING);
  return order
    .map((category) => {
      const list = filtered.value
        .filter((item) => item.category === category)
        .sort((a, b) => Number(!!a.packed) - Number(!!b.packed) || (a.sortOrder || 0) - (b.sortOrder || 0));
      return {
        category,
        items: list,
        doneCount: list.filter((item) => item.packed).length
      };
    })
    .filter((group) => group.items.length > 0);
});

const unusedHints = computed(() => {
  const tid = targetTripId.value;
  const names = new Set(
    items.value.filter((item) => !tid || item.tripId === tid).map((item) => item.name)
  );
  return PACKING_HINTS.filter((hint) => !names.has(hint.name));
});

function toggleGroup(category) {
  collapsed[category] = !collapsed[category];
}

function resetFilters() {
  packed.value = 'ALL';
  query.value = '';
}

function close() {
  open.value = false;
  Object.assign(form, empty(), { tripId: targetTripId.value });
}

function openCreate() {
  close();
  open.value = true;
}

function edit(item) {
  Object.assign(form, item);
  open.value = true;
}

async function load() {
  try {
    const [tripList, itemList] = await Promise.all([api.trips.list(), api.packing.list()]);
    trips.value = tripList;
    if (!quick.tripId && trips.value[0]) quick.tripId = trips.value[0].id;
    if (!form.tripId && trips.value[0]) form.tripId = trips.value[0].id;
    items.value = itemList;
  } finally {
    loaded.value = true;
  }
}

function payload(source) {
  return {
    tripId: source.tripId,
    name: source.name,
    category: source.category,
    quantity: source.quantity || 1,
    note: source.note || '',
    packed: !!source.packed,
    sortOrder: source.sortOrder || 0
  };
}

async function quickAdd() {
  const name = quick.name.trim();
  const tid = targetTripId.value;
  if (!name || !tid || quickSaving.value) return;
  quickSaving.value = true;
  try {
    const created = await api.packing.create(
      payload({
        tripId: tid,
        name,
        category: quick.category,
        quantity: quick.quantity || 1,
        note: quick.note.trim(),
        packed: false,
        sortOrder: items.value.length
      })
    );
    items.value = [...items.value, created];
    quick.name = '';
    quick.note = '';
    quick.quantity = 1;
  } finally {
    quickSaving.value = false;
  }
}

async function addHint(hint) {
  const tid = targetTripId.value;
  if (!tid) return;
  const created = await api.packing.create(
    payload({
      tripId: tid,
      name: hint.name,
      category: hint.category,
      quantity: 1,
      note: '',
      packed: false,
      sortOrder: items.value.length
    })
  );
  items.value = [...items.value, created];
}

async function save() {
  if (form.id) {
    const updated = await api.packing.update(form.id, payload(form));
    items.value = items.value.map((x) => (x.id === form.id ? updated : x));
  } else {
    const created = await api.packing.create(payload(form));
    items.value = [...items.value, created];
  }
  close();
}

async function togglePacked(item) {
  const next = !item.packed;
  item.packed = next;
  try {
    await api.packing.update(item.id, payload({ ...item, packed: next }));
  } catch {
    item.packed = !next;
  }
}

async function remove(item) {
  if (!confirm(`‘${item.name}’ 준비물을 삭제할까요?`)) return;
  await api.packing.remove(item.id);
  items.value = items.value.filter((x) => x.id !== item.id);
}

onMounted(load);
</script>
