<template>
  <section class="dash">
    <div class="page-head">
      <span class="muted">가입자·접속 현황 (한국 시간 기준)</span>
      <button type="button" class="ghost sm" :disabled="loading" @click="load">{{ loading ? '불러오는 중…' : '새로고침' }}</button>
    </div>

    <p v-if="error" class="login-error">{{ error }}</p>

    <template v-if="data">
      <div v-if="data.bannedUsers > 0 || data.unconfirmedUsers > 0" class="action-banner" role="status">
        <strong>주의 필요</strong>
        <RouterLink v-if="data.bannedUsers > 0" to="/users?status=banned">정지 계정 {{ n(data.bannedUsers) }}건 확인</RouterLink>
        <RouterLink v-if="data.unconfirmedUsers > 0" to="/users?status=unconfirmed">이메일 미인증 {{ n(data.unconfirmedUsers) }}건 확인</RouterLink>
      </div>

      <div class="kpis kpis-8">
        <article class="kpi">
          <span>전체 가입자</span>
          <div class="kpi-val">
            <b>{{ n(data.totalUsers) }}</b>
            <small>오늘 +{{ n(data.newToday) }}</small>
          </div>
        </article>
        <article class="kpi">
          <span>최근 7일 가입</span>
          <div class="kpi-val">
            <b>{{ n(data.new7d) }}</b>
            <small>30일 {{ n(data.new30d) }}명</small>
          </div>
        </article>
        <article class="kpi">
          <span>오늘 접속자</span>
          <div class="kpi-val">
            <b>{{ n(data.activeToday) }}</b>
            <small>고유 사용자</small>
          </div>
        </article>
        <article class="kpi">
          <span>최근 7일 접속자</span>
          <div class="kpi-val">
            <b>{{ n(data.active7d) }}</b>
            <small>30일 {{ n(data.active30d) }}명</small>
          </div>
        </article>
        <article class="kpi" :class="{ warn: data.bannedUsers > 0 }">
          <span>정지 계정</span>
          <div class="kpi-val">
            <b>{{ n(data.bannedUsers) }}</b>
            <RouterLink to="/users?status=banned">보기</RouterLink>
          </div>
        </article>
        <article class="kpi" :class="{ warn: data.unconfirmedUsers > 0 }">
          <span>이메일 미인증</span>
          <div class="kpi-val">
            <b>{{ n(data.unconfirmedUsers) }}</b>
            <RouterLink to="/users?status=unconfirmed">보기</RouterLink>
          </div>
        </article>
        <article class="kpi">
          <span>전체 여행 수</span>
          <div class="kpi-val">
            <b>{{ n(data.totalTrips) }}</b>
            <small>본인만 열람</small>
          </div>
        </article>
        <article class="kpi">
          <span>관리자</span>
          <div class="kpi-val">
            <b>{{ n(data.admins) }}</b>
            <RouterLink to="/users?status=admin">보기</RouterLink>
          </div>
        </article>
      </div>

      <div class="sys-bar" aria-label="시스템 상태">
        <span class="sys-item">
          <span class="sys-dot" :class="{ err: !!error }"></span>
          <strong>Supabase</strong> {{ error ? '오류' : '정상' }} ({{ isLocal ? 'LOCAL' : 'LIVE' }})
        </span>
        <span class="sys-item">API <strong>{{ latencyMs != null ? `${latencyMs}ms` : '-' }}</strong></span>
        <span v-if="heapMb" class="sys-item">브라우저 힙 <strong>{{ heapMb }}</strong></span>
        <span class="sys-item">갱신 <strong>{{ updatedAt }}</strong></span>
        <span class="sys-note">DB CPU·메모리는 Supabase 콘솔에서 확인</span>
      </div>

      <div class="chart-grid">
        <div class="panel chart-panel">
          <div class="toolbar">
            <strong>일별 가입자</strong>
            <span v-if="hoverSignup" class="chart-hover">{{ hoverSignup.date.slice(5) }} · <b>{{ n(hoverSignup.count) }}명</b></span>
            <span class="count">최근 30일 · 최대 {{ n(maxSignupsRaw) }}명</span>
          </div>
          <div class="chart" role="img" aria-label="일별 가입자 막대 그래프" @mouseleave="hoverSignup = null">
            <div
              v-for="d in data.signupsDaily"
              :key="d.date"
              class="bar-col"
              :title="`${d.date} · ${d.count}명`"
              @mouseenter="hoverSignup = d"
            >
              <div class="bar" :style="{ height: barHeight(d.count, maxSignups) }"></div>
            </div>
          </div>
          <div class="chart-axis">
            <span v-for="t in axisTicks(data.signupsDaily)" :key="t">{{ t }}</span>
          </div>
        </div>

        <div class="panel chart-panel">
          <div class="toolbar">
            <strong>일별 접속자</strong>
            <span v-if="hoverActive" class="chart-hover">{{ hoverActive.date.slice(5) }} · <b>{{ n(hoverActive.count) }}명</b></span>
            <span class="count">최근 30일 · 최대 {{ n(maxActiveRaw) }}명</span>
          </div>
          <div class="chart" role="img" aria-label="일별 접속자 막대 그래프" @mouseleave="hoverActive = null">
            <div
              v-for="d in data.activeDaily"
              :key="d.date"
              class="bar-col"
              :title="`${d.date} · ${d.count}명`"
              @mouseenter="hoverActive = d"
            >
              <div class="bar alt" :style="{ height: barHeight(d.count, maxActive) }"></div>
            </div>
          </div>
          <div class="chart-axis">
            <span v-for="t in axisTicks(data.activeDaily)" :key="t">{{ t }}</span>
          </div>
        </div>
      </div>

      <div class="chart-grid dash-tables">
        <div class="panel">
          <div class="toolbar">
            <strong>최근 가입자</strong>
            <RouterLink class="count" to="/users">전체 보기</RouterLink>
          </div>
          <div class="dash-table-wrap">
            <table class="data">
              <thead><tr><th>이메일</th><th class="right">가입</th></tr></thead>
              <tbody>
                <tr v-for="u in data.recentUsers" :key="u.id">
                  <td>{{ u.email }}</td>
                  <td class="right num">{{ fmtDateTime(u.createdAt) }}</td>
                </tr>
                <tr v-if="!data.recentUsers.length"><td colspan="2" class="empty">아직 가입자가 없습니다.</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="toolbar">
            <strong>최근 접속</strong>
            <RouterLink class="count" to="/logs">전체 보기</RouterLink>
          </div>
          <div class="dash-table-wrap">
            <table class="data">
              <thead><tr><th>사용자</th><th>이벤트</th><th class="right">시각</th></tr></thead>
              <tbody>
                <tr v-for="l in data.recentLogs" :key="l.id">
                  <td>{{ l.email }}</td>
                  <td><span class="badge" :class="`ev-${l.event}`">{{ EVENT_LABELS[l.event] || l.event }}</span> <span class="muted">{{ PLATFORM_LABELS[l.platform] || l.platform }}</span></td>
                  <td class="right num">{{ fmtDateTime(l.createdAt) }}</td>
                </tr>
                <tr v-if="!data.recentLogs.length"><td colspan="3" class="empty">접속 기록이 없습니다.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>

    <p v-else-if="loading" class="empty">불러오는 중…</p>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { adminApi } from '../adminApi';
import { EVENT_LABELS, PLATFORM_LABELS, fmtDateTime } from '../adminFormat';

const data = ref(null);
const loading = ref(false);
const error = ref('');
const latencyMs = ref(null);
const heapMb = ref('');
const updatedAt = ref('-');
const hoverSignup = ref(null);
const hoverActive = ref(null);
const isLocal = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);

const n = (v) => Number(v || 0).toLocaleString('ko-KR');
const maxSignupsRaw = computed(() => Math.max(0, ...(data.value?.signupsDaily || []).map((d) => d.count)));
const maxActiveRaw = computed(() => Math.max(0, ...(data.value?.activeDaily || []).map((d) => d.count)));
const maxSignups = computed(() => Math.max(1, maxSignupsRaw.value));
const maxActive = computed(() => Math.max(1, maxActiveRaw.value));
const barHeight = (count, max) => `${count ? Math.max(6, Math.round((count / max) * 100)) : 2}%`;

function axisTicks(rows = []) {
  if (!rows.length) return [];
  if (rows.length <= 6) return rows.map((r) => (r.date || '').slice(5));
  const count = 6;
  const out = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.round((i * (rows.length - 1)) / (count - 1));
    out.push((rows[idx]?.date || '').slice(5));
  }
  return out;
}

function readHeap() {
  const mem = typeof performance !== 'undefined' ? performance.memory : null;
  if (!mem || !mem.usedJSHeapSize) return '';
  const used = Math.round(mem.usedJSHeapSize / 1048576);
  const limit = Math.round(mem.jsHeapSizeLimit / 1048576);
  return `${used}MB / ${limit}MB`;
}

async function load() {
  loading.value = true;
  error.value = '';
  const t0 = performance.now();
  try {
    data.value = await adminApi.dashboard();
    latencyMs.value = Math.round(performance.now() - t0);
    heapMb.value = readHeap();
    updatedAt.value = new Date().toLocaleTimeString('ko-KR', { hour12: false });
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>
