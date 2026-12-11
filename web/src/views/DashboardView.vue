<template>
  <section v-if="loaded" class="dash-page">
    <div class="dash-head">
      <div>
        <h2>홈</h2>
      </div>
      <RouterLink class="btn sm" to="/trips/new">새 여행 계획</RouterLink>
    </div>

    <!-- 다가오는 / 진행 중인 대표 여행 -->
    <div v-if="featuredTrip" class="dash-hero">
      <div class="dash-hero-main">
        <div class="dash-hero-info">
          <div class="dash-hero-top">
            <span class="dash-state" :class="tripState(featuredTrip).kind">{{ tripState(featuredTrip).label }}</span>
            <h3>{{ featuredTrip.title }}</h3>
          </div>
          <p class="dash-hero-meta">
            <span>{{ featuredTrip.destination || '도시 미입력' }}</span>
            <span class="dash-sep">·</span>
            <span>{{ countryLabels(featuredTrip.country) }}</span>
            <span class="dash-sep">·</span>
            <span class="num">{{ featuredTrip.startDate }} ~ {{ featuredTrip.endDate }} ({{ featuredTrip.dayCount }}일)</span>
          </p>
        </div>
      </div>

      <div v-if="featuredPacking.total > 0" class="dash-hero-pack">
        <div class="dash-hero-pack-label">
          <span>준비물</span>
          <strong>{{ featuredPacking.done }} / {{ featuredPacking.total }}</strong>
          <span class="num muted">({{ featuredPacking.percent }}%)</span>
        </div>
        <div class="dash-progress-track">
          <div
            class="dash-progress-fill"
            :class="{ complete: featuredPacking.percent === 100 }"
            :style="{ width: `${featuredPacking.percent}%` }"
          ></div>
        </div>
      </div>
    </div>

    <!-- 컴팩트 현황 스트립 (클릭 시 해당 메뉴로 이동) -->
    <div class="dash-strip">
      <RouterLink to="/places" class="dash-strip-item">
        <span class="dash-strip-label">장소</span>
        <strong class="num">{{ places.length }}</strong>
        <span v-if="missingCoordCount > 0" class="dash-strip-warn">좌표 없음 {{ missingCoordCount }}</span>
        <span v-else class="dash-strip-sub">모두 좌표 등록됨</span>
        <span class="dash-strip-arrow" aria-hidden="true">→</span>
      </RouterLink>

      <RouterLink to="/packing" class="dash-strip-item">
        <span class="dash-strip-label">준비물</span>
        <strong class="num">{{ packingDone }}/{{ packing.length }}</strong>
        <span v-if="packingRemaining > 0" class="dash-strip-sub">남은 {{ packingRemaining }}개</span>
        <span v-else-if="packing.length > 0" class="dash-strip-ok">모두 챙김</span>
        <span v-else class="dash-strip-sub">미등록</span>
        <span class="dash-strip-arrow" aria-hidden="true">→</span>
      </RouterLink>

      <RouterLink to="/vouchers" class="dash-strip-item">
        <span class="dash-strip-label">바우처</span>
        <strong class="num">{{ vouchers.length }}</strong>
        <span class="dash-strip-sub">항공·숙소·티켓</span>
        <span class="dash-strip-arrow" aria-hidden="true">→</span>
      </RouterLink>

      <RouterLink to="/phrases" class="dash-strip-item">
        <span class="dash-strip-label">회화</span>
        <strong class="num">{{ phrases.length }}</strong>
        <span class="dash-strip-sub">상황별 문장</span>
        <span class="dash-strip-arrow" aria-hidden="true">→</span>
      </RouterLink>
    </div>

    <!-- 전체 여행 목록 -->
    <div class="dash-trips">
      <div class="dash-trips-head">
        <strong>여행 목록</strong>
        <span class="num muted">{{ trips.length }}건</span>
      </div>

      <ul v-if="sortedTrips.length" class="dash-trip-list">
        <li
          v-for="trip in sortedTrips"
          :key="trip.id"
          class="dash-trip-row"
          :class="{ done: tripState(trip).kind === 'done' }"
          @click="router.push(`/trips/${trip.id}`)"
        >
          <span class="dash-state sm" :class="tripState(trip).kind">{{ tripState(trip).label }}</span>
          <strong class="dash-trip-title">{{ trip.title }}</strong>
          <span class="dash-trip-dest">{{ trip.destination || '-' }} · {{ countryLabels(trip.country) }}</span>
          <span class="dash-trip-dates num">{{ trip.startDate }} ~ {{ trip.endDate }} ({{ trip.dayCount }}일)</span>
          <div class="dash-trip-actions" @click.stop>
            <RouterLink class="dash-action primary" :to="`/trips/${trip.id}`">일정 보기</RouterLink>
            <RouterLink class="dash-action" :to="`/trips/${trip.id}?tab=days`">일정 편집</RouterLink>
            <RouterLink class="dash-action" :to="`/trips/${trip.id}?tab=packing`">준비물</RouterLink>
          </div>
        </li>
      </ul>

      <div v-else class="dash-empty">
        <p class="muted">등록된 여행이 없습니다.</p>
        <RouterLink class="btn sm" to="/trips/new">첫 여행 만들기</RouterLink>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../api';
import { countryLabels } from '../labels';

const router = useRouter();
const trips = ref([]);
const places = ref([]);
const vouchers = ref([]);
const phrases = ref([]);
const packing = ref([]);
const loaded = ref(false);

function todayStr() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function tripState(trip) {
  const today = todayStr();
  if (trip.endDate && trip.endDate < today) return { kind: 'done', label: '완료' };
  if (trip.startDate && trip.startDate <= today) return { kind: 'live', label: '여행 중' };
  if (!trip.startDate) return { kind: 'soon', label: '예정' };
  const days = Math.round((new Date(`${trip.startDate}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000);
  return { kind: 'soon', label: `D-${days}` };
}

const sortedTrips = computed(() => {
  const open = trips.value
    .filter((t) => tripState(t).kind !== 'done')
    .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
  const done = trips.value
    .filter((t) => tripState(t).kind === 'done')
    .sort((a, b) => String(b.endDate).localeCompare(String(a.endDate)));
  return [...open, ...done];
});

const featuredTrip = computed(() => sortedTrips.value[0] || null);

const featuredPacking = computed(() => {
  if (!featuredTrip.value) return { total: 0, done: 0, percent: 0 };
  const list = packing.value.filter((item) => item.tripId === featuredTrip.value.id);
  const done = list.filter((item) => item.packed).length;
  return {
    total: list.length,
    done,
    percent: list.length ? Math.round((done / list.length) * 100) : 0
  };
});

const missingCoordCount = computed(
  () => places.value.filter((p) => p.lat == null || p.lng == null || p.lat === '' || p.lng === '').length
);

const packingDone = computed(() => packing.value.filter((item) => item.packed).length);
const packingRemaining = computed(() => packing.value.length - packingDone.value);

onMounted(async () => {
  try {
    const [tripList, placeList, voucherList, phraseList, packingList] = await Promise.all([
      api.trips.list(),
      api.places.list(),
      api.vouchers.list(),
      api.phrases.list(),
      api.packing.list()
    ]);
    trips.value = tripList;
    places.value = placeList;
    vouchers.value = voucherList;
    phrases.value = phraseList;
    packing.value = packingList;
  } finally {
    loaded.value = true;
  }
});
</script>
