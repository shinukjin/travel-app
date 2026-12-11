<template>
  <section class="insights-page">
    <div class="page-head">
      <span class="muted">사용 현황 합계·분포 (최근 30일 · 한국 시간, 개별 여행 내용 비공개)</span>
      <button type="button" class="ghost sm" :disabled="loading" @click="load">{{ loading ? '불러오는 중…' : '새로고침' }}</button>
    </div>

    <p v-if="error" class="login-error">{{ error }}</p>

    <template v-if="d">
      <!-- 1행: 핵심 지표 -->
      <div class="kpis">
        <article class="kpi" :class="{ warn: d.dormantUsers > 0 }">
          <span>휴면 사용자</span>
          <div class="kpi-val">
            <b>{{ n(d.dormantUsers) }}</b>
            <RouterLink to="/users?status=dormant">30일 미접속 · 보기</RouterLink>
          </div>
        </article>
        <article class="kpi">
          <span>최근 7일 재방문</span>
          <div class="kpi-val">
            <b>{{ n(d.returningUsers7d) }}</b>
            <small>가입 7일 후 재접속</small>
          </div>
        </article>
        <article class="kpi">
          <span>가입자당 평균 여행</span>
          <div class="kpi-val">
            <b>{{ d.avgTripsPerUser }}</b>
            <small>전체 {{ n(d.content.trips) }}개</small>
          </div>
        </article>
        <article class="kpi">
          <span>추천 관광지</span>
          <div class="kpi-val">
            <b>{{ n(d.catalog.active) }}</b>
            <small>{{ d.catalog.countries }}개국 · 가져감 {{ n(d.catalog.imports) }}회</small>
          </div>
        </article>
      </div>

      <!-- 2행: 사용 단계 · 시간대별 · 요일별 -->
      <div class="insight-grid-3">
        <div class="panel insight-panel">
          <div class="toolbar"><strong>사용 단계</strong><span class="count">가입자 대비</span></div>
          <ul class="funnel">
            <li v-for="s in funnel" :key="s.label">
              <span class="funnel-label">{{ s.label }}</span>
              <div class="funnel-track"><div class="funnel-fill" :style="{ width: s.pct + '%' }"></div></div>
              <span class="funnel-num">{{ n(s.value) }} <small>{{ s.pct }}%</small></span>
            </li>
          </ul>
        </div>

        <div class="panel chart-panel">
          <div class="toolbar">
            <strong>시간대별 접속</strong>
            <span v-if="hoverHour !== null" class="chart-hover">{{ hoverHour }}시 · <b>{{ n(d.hourly[hoverHour]) }}회</b></span>
            <span class="count">최대 {{ n(maxHourlyRaw) }}회</span>
          </div>
          <div class="chart" role="img" aria-label="시간대별 접속 막대 그래프" @mouseleave="hoverHour = null">
            <div
              v-for="(v, h) in d.hourly"
              :key="h"
              class="bar-col"
              :title="`${h}시 · ${v}회`"
              @mouseenter="hoverHour = h"
            >
              <div class="bar" :style="{ height: barHeight(v, maxHourly) }"></div>
            </div>
          </div>
          <div class="chart-axis chart-axis-hours"><span>0시</span><span>6시</span><span>12시</span><span>18시</span><span>23시</span></div>
        </div>

        <div class="panel chart-panel">
          <div class="toolbar">
            <strong>접속 추이</strong>
            <div class="seg-tabs" role="tablist" aria-label="접속 통계 기간">
              <button type="button" role="tab" :aria-selected="periodTab === 'daily'" :class="{ on: periodTab === 'daily' }" @click="periodTab = 'daily'; hoverPeriod = null">일별</button>
              <button type="button" role="tab" :aria-selected="periodTab === 'weekday'" :class="{ on: periodTab === 'weekday' }" @click="periodTab = 'weekday'; hoverPeriod = null">요일별</button>
              <button type="button" role="tab" :aria-selected="periodTab === 'weekly'" :class="{ on: periodTab === 'weekly' }" @click="periodTab = 'weekly'; hoverPeriod = null">주간</button>
              <button type="button" role="tab" :aria-selected="periodTab === 'monthly'" :class="{ on: periodTab === 'monthly' }" @click="periodTab = 'monthly'; hoverPeriod = null">월별</button>
            </div>
            <span v-if="hoverPeriod" class="chart-hover">{{ hoverPeriod.label }} · <b>{{ n(hoverPeriod.value) }}{{ periodUnit }}</b></span>
            <span class="count">최대 {{ n(maxPeriodRaw) }}{{ periodUnit }}</span>
          </div>
          <div
            class="chart"
            :class="{ 'chart-wide': periodTab !== 'daily' }"
            role="img"
            :aria-label="`${periodTitle} 막대 그래프`"
            @mouseleave="hoverPeriod = null"
          >
            <div
              v-for="item in periodSeries"
              :key="item.label"
              class="bar-col"
              :class="{ 'bar-col-labeled': periodTab !== 'daily' }"
              :title="`${item.label} · ${item.value}${periodUnit}`"
              @mouseenter="hoverPeriod = item"
            >
              <div class="bar-wrap">
                <div class="bar alt" :style="{ height: barHeight(item.value, maxPeriod) }"></div>
              </div>
              <span v-if="periodTab !== 'daily'" class="bar-label">{{ item.short || item.label }}</span>
            </div>
          </div>
          <div v-if="periodTab === 'daily'" class="chart-axis">
            <span v-for="t in dailyTicks" :key="t">{{ t }}</span>
          </div>
        </div>
      </div>

      <!-- 3행: 기기별 + 콘텐츠 총량 · 인기 국가 · 인기 목적지 -->
      <div class="insight-grid-3">
        <div class="panel insight-panel">
          <div class="toolbar"><strong>기기별 접속 · 콘텐츠 총량</strong><span class="count">최근 30일</span></div>
          <ul class="rank">
            <li v-for="p in platforms" :key="p.platform">
              <span class="rank-name">{{ PLATFORM_LABELS[p.platform] || p.platform }}</span>
              <div class="rank-track"><div class="rank-fill" :style="{ width: p.pct + '%' }"></div></div>
              <span class="rank-num">{{ n(p.count) }} <small>{{ p.pct }}%</small></span>
            </li>
            <li v-if="!platforms.length" class="muted">접속 기록이 없습니다.</li>
          </ul>
          <dl class="totals totals-inline">
            <div v-for="t in totals" :key="t.label"><dt>{{ t.label }}</dt><dd>{{ n(t.value) }}</dd></div>
          </dl>
        </div>

        <div class="panel insight-panel">
          <div class="toolbar">
            <strong>인기 여행 국가 Top 10</strong>
            <RouterLink class="count" to="/catalog">카탈로그 관리</RouterLink>
          </div>
          <ul class="rank">
            <li v-for="c in countries" :key="c.country">
              <span class="rank-name">{{ countryFlag(c.country) }} {{ countryLabel(c.country) }}</span>
              <div class="rank-track"><div class="rank-fill alt" :style="{ width: c.pct + '%' }"></div></div>
              <span class="rank-num">{{ n(c.count) }}</span>
            </li>
            <li v-if="!countries.length" class="muted">아직 여행이 없습니다.</li>
          </ul>
        </div>

        <div class="panel insight-panel">
          <div class="toolbar"><strong>인기 목적지 Top 10</strong><span class="count">도시·지역</span></div>
          <ul class="rank">
            <li v-for="c in destinations" :key="c.destination">
              <span class="rank-name">{{ c.destination }}</span>
              <div class="rank-track"><div class="rank-fill alt" :style="{ width: c.pct + '%' }"></div></div>
              <span class="rank-num">{{ n(c.count) }}</span>
            </li>
            <li v-if="!destinations.length" class="muted">아직 목적지 정보가 없습니다.</li>
          </ul>
        </div>
      </div>
    </template>
    <p v-else-if="loading" class="empty">불러오는 중…</p>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { adminApi } from '../adminApi';
import { PLATFORM_LABELS } from '../adminFormat';
import { countryFlag, countryLabel } from '../countries';

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const d = ref(null);
const dash = ref(null);
const loading = ref(false);
const error = ref('');
const hoverHour = ref(null);
const hoverPeriod = ref(null);
const periodTab = ref('weekday');

const n = (v) => Number(v || 0).toLocaleString('ko-KR');
const barHeight = (v, max) => `${v ? Math.max(6, Math.round((v / max) * 100)) : 2}%`;
const maxHourlyRaw = computed(() => Math.max(0, ...(d.value?.hourly || [0])));
const maxHourly = computed(() => Math.max(1, maxHourlyRaw.value));

function weekStart(dateStr) {
  const dt = new Date(`${dateStr}T00:00:00`);
  const diff = (dt.getDay() + 6) % 7; // 월요일 시작
  dt.setDate(dt.getDate() - diff);
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${mm}/${dd}`;
}

const periodSeries = computed(() => {
  const daily = dash.value?.activeDaily || [];
  if (periodTab.value === 'daily') {
    return daily.map((row) => ({ label: (row.date || '').slice(5), value: Number(row.count || 0) }));
  }
  if (periodTab.value === 'weekday') {
    return (d.value?.weekday || []).map((v, i) => ({ label: `${DAYS[i]}요일`, short: DAYS[i], value: v }));
  }
  if (periodTab.value === 'weekly') {
    const map = new Map();
    for (const row of daily) {
      const k = weekStart(row.date);
      map.set(k, (map.get(k) || 0) + Number(row.count || 0));
    }
    return [...map.entries()].map(([k, value]) => ({ label: `${k} 주`, short: k, value }));
  }
  const map = new Map();
  for (const row of daily) {
    const k = (row.date || '').slice(0, 7);
    if (!k) continue;
    map.set(k, (map.get(k) || 0) + Number(row.count || 0));
  }
  return [...map.entries()].map(([k, value]) => ({ label: `${k} (30일 내)`, short: k.slice(2), value }));
});

const dailyTicks = computed(() => {
  const rows = dash.value?.activeDaily || [];
  if (!rows.length) return [];
  if (rows.length <= 5) return rows.map((r) => (r.date || '').slice(5));
  const out = [];
  for (let i = 0; i < 5; i++) {
    const idx = Math.round((i * (rows.length - 1)) / 4);
    out.push((rows[idx]?.date || '').slice(5));
  }
  return out;
});

const periodUnit = computed(() => (periodTab.value === 'weekday' ? '회' : '명'));
const periodTitle = computed(() => ({ daily: '일별 접속', weekday: '요일별 접속', weekly: '주간 접속', monthly: '월별 접속' }[periodTab.value]));
const maxPeriodRaw = computed(() => Math.max(0, ...periodSeries.value.map((x) => x.value)));
const maxPeriod = computed(() => Math.max(1, maxPeriodRaw.value));

const pctOf = (v, base) => (base ? Math.round((v / base) * 100) : 0);

const funnel = computed(() => {
  const f = d.value.funnel;
  const base = f.signedUp;
  return [
    { label: '가입', value: f.signedUp },
    { label: '이메일 인증', value: f.confirmed },
    { label: '여행 만들기', value: f.createdTrip },
    { label: '일정 등록', value: f.addedSchedule },
    { label: '준비물 사용', value: f.usedPacking },
    { label: '메모 작성', value: f.wroteMemo }
  ].map((s) => ({ ...s, pct: pctOf(s.value, base) }));
});

const platforms = computed(() => {
  const list = d.value.platforms;
  const sum = list.reduce((s, p) => s + p.count, 0);
  return list.map((p) => ({ ...p, pct: pctOf(p.count, sum) }));
});
const countries = computed(() => {
  const list = d.value.countries;
  const max = Math.max(1, ...list.map((c) => c.count));
  return list.map((c) => ({ ...c, pct: pctOf(c.count, max) }));
});
const destinations = computed(() => {
  const list = d.value.destinations;
  const max = Math.max(1, ...list.map((c) => c.count));
  return list.map((c) => ({ ...c, pct: pctOf(c.count, max) }));
});
const totals = computed(() => {
  const c = d.value.content;
  return [
    { label: '여행', value: c.trips },
    { label: '장소', value: c.places },
    { label: '일정', value: c.scheduleItems },
    { label: '티켓', value: c.vouchers },
    { label: '회화', value: c.phrases },
    { label: '준비물', value: c.packingItems },
    { label: '메모', value: c.memos },
    { label: '사진', value: c.mediaLogs }
  ];
});

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const [ins, db] = await Promise.all([adminApi.insights(), adminApi.dashboard().catch(() => null)]);
    d.value = ins;
    dash.value = db;
  } catch (e) {
    error.value = /admin_insights|function/i.test(e.message)
      ? '인사이트 함수가 없습니다. supabase/migrations/0004_catalog_insights.sql 을 실행해 주세요.'
      : e.message;
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>
