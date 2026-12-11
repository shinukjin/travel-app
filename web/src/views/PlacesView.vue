<template>
  <section v-if="loaded" class="places-page">
    <div class="places-head">
      <div class="places-head-left">
        <p class="crumb">콘텐츠 / 장소</p>
        <h2>장소 <span class="places-total">{{ places.length }}</span></h2>
      </div>
      <div class="actions">
        <button type="button" class="ghost sm" @click="catalogOpen = true">추천 관광지</button>
        <button type="button" class="sm" @click="openCreate">장소 등록</button>
      </div>
    </div>

    <div class="places-bar">
      <div class="places-cats" role="tablist">
        <button
          type="button"
          class="places-cat-btn"
          :class="{ active: activeCat === 'ALL' }"
          @click="activeCat = 'ALL'"
        >
          전체 <span>{{ places.length }}</span>
        </button>
        <button
          v-for="cat in categoryTabs"
          :key="cat.id"
          type="button"
          class="places-cat-btn"
          :class="{ active: activeCat === cat.id }"
          @click="activeCat = cat.id"
        >
          <i class="places-dot" :class="cat.id.toLowerCase()"></i>
          {{ cat.label }} <span>{{ cat.count }}</span>
        </button>
      </div>

      <div class="places-bar-right">
        <select v-if="countryOptions.length" v-model="activeCountry" class="places-region-select" aria-label="나라 선택">
          <option value="ALL">전체 나라</option>
          <option v-for="c in countryOptions" :key="c.label" :value="c.label">
            {{ c.label }} ({{ c.count }})
          </option>
        </select>
        <select
          v-if="countryOptions.length"
          v-model="activeCity"
          class="places-region-select"
          :disabled="activeCountry === 'ALL' || !cityOptions.length"
          aria-label="도시 선택"
        >
          <option value="ALL">{{ activeCountry === 'ALL' ? '도시 선택' : '전체 도시' }}</option>
          <option v-for="city in cityOptions" :key="city.label" :value="city.label">
            {{ city.label }} ({{ city.count }})
          </option>
        </select>
        <button
          v-if="missingCoordCount > 0 || onlyMissing"
          type="button"
          class="places-missing-btn"
          :class="{ active: onlyMissing }"
          @click="onlyMissing = !onlyMissing"
        >
          좌표 없음 {{ missingCoordCount }}
        </button>
        <div class="places-search-wrap">
          <input v-model="query" class="places-search" placeholder="이름, 현지명, 주소, 메모 검색" />
          <button v-if="query" type="button" class="pack-search-clear" @click="query = ''">✕</button>
        </div>
      </div>
    </div>

    <div class="places-split">
      <!-- 왼쪽: 장소 목록 -->
      <div class="places-list-pane">
        <ul v-if="filtered.length" class="places-list">
          <li
            v-for="place in filtered"
            :key="place.id"
            :ref="(el) => setRowRef(place.id, el)"
            class="place-item"
            :class="{ selected: selectedId === place.id }"
            @click="selectPlace(place)"
          >
            <span class="place-cat-bar" :class="place.category.toLowerCase()"></span>
            <div class="place-item-body">
              <div class="place-item-top">
                <span class="place-item-cat" :class="place.category.toLowerCase()">{{ categoryLabel(place.category) }}</span>
                <strong class="place-item-name">{{ place.name }}</strong>
                <span v-if="place.nameLocal" class="place-item-local">{{ place.nameLocal }}</span>
              </div>
              <p v-if="place.address" class="place-item-addr">{{ place.address }}</p>
              <p v-if="place.memo" class="place-item-memo">{{ place.memo }}</p>
            </div>
            <div class="place-item-actions" @click.stop>
              <button
                v-if="!hasCoords(place)"
                type="button"
                class="place-warn-btn"
                title="좌표 지정"
                @click="edit(place)"
              >
                좌표 없음
              </button>
              <a
                v-else
                class="place-link-btn"
                :href="googleMapsUrl(place)"
                target="_blank"
                rel="noopener noreferrer"
                title="구글 지도로 열기"
              >
                구글맵
              </a>
              <button type="button" class="pack-icon-btn" @click="edit(place)">수정</button>
              <button type="button" class="pack-icon-btn danger" @click="remove(place)">삭제</button>
            </div>
          </li>
        </ul>

        <div v-else class="places-empty">
          <p v-if="!places.length" class="muted">등록된 장소가 없습니다.</p>
          <template v-else>
            <p class="muted">조건에 맞는 장소가 없습니다.</p>
            <button type="button" class="ghost sm" @click="resetFilters">필터 초기화</button>
          </template>
        </div>
      </div>

      <!-- 오른쪽: 지도 미리보기 -->
      <div class="places-map-pane">
        <div ref="overviewMapEl" class="places-map-canvas"></div>
        <div class="places-map-overlay">
          <span>지도 {{ mappedFiltered.length }} / {{ filtered.length }}</span>
          <button v-if="mappedFiltered.length" type="button" class="places-fit-btn" @click="fitAllMarkers">
            전체 맞춤
          </button>
        </div>
      </div>
    </div>

    <!-- 등록/수정 드로어 -->
    <Transition name="backdrop-fade">
      <div v-if="open" class="drawer-backdrop" @click="close"></div>
    </Transition>
    <Transition name="drawer-slide">
      <aside v-if="open" class="drawer wide">
        <header>
          <h3>{{ form.id ? '장소 수정' : '장소 등록' }}</h3>
          <button type="button" class="ghost sm" @click="close">닫기</button>
        </header>
        <form @submit.prevent="save">
          <MapPicker
            :lat="form.lat"
            :lng="form.lng"
            :center-query="form.name || form.address"
            @update:lat="form.lat = $event"
            @update:lng="form.lng = $event"
            @picked="applyPick"
          />

          <div class="place-form-row">
            <div class="form-row">
              <label>이름</label>
              <input v-model="form.name" required placeholder="장소 이름" />
            </div>
            <div class="form-row">
              <label>분류</label>
              <select v-model="form.category">
                <option value="FOOD">맛집</option>
                <option value="SIGHT">관광</option>
                <option value="STAY">숙소</option>
                <option value="TRANSIT">교통</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <label>현지 이름 <span class="muted">(선택)</span></label>
            <input v-model="form.nameLocal" placeholder="원어 표기 (길찾기·택시용)" />
          </div>

          <div class="form-row">
            <label>주소</label>
            <input v-model="form.address" placeholder="주소" />
          </div>

          <div class="place-coord-strip">
            <span v-if="form.lat != null && form.lng != null" class="num">
              좌표 {{ Number(form.lat).toFixed(5) }}, {{ Number(form.lng).toFixed(5) }}
            </span>
            <span v-else class="muted">좌표 미설정</span>
            <button type="button" class="place-coord-toggle" @click="showManualCoords = !showManualCoords">
              {{ showManualCoords ? '접기' : '직접 입력' }}
            </button>
          </div>

          <div v-if="showManualCoords" class="grid two" style="margin-bottom: 12px">
            <div class="form-row" style="margin-bottom: 0"><label>위도</label><input v-model.number="form.lat" type="number" step="any" /></div>
            <div class="form-row" style="margin-bottom: 0"><label>경도</label><input v-model.number="form.lng" type="number" step="any" /></div>
          </div>

          <div class="form-row">
            <label>메모</label>
            <textarea v-model="form.memo" placeholder="영업시간, 예약 정보, 추천 메뉴 등" />
          </div>

          <div class="actions">
            <button type="submit">{{ form.id ? '저장' : '등록' }}</button>
            <button type="button" class="ghost" @click="close">취소</button>
          </div>
        </form>
      </aside>
    </Transition>

    <CatalogPicker v-model:open="catalogOpen" :owned-ids="ownedCatalogIds" @imported="load" />
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { api } from '../api';
import { COUNTRIES } from '../countries';
import { CATEGORY, categoryLabel } from '../labels';
import MapPicker from '../components/MapPicker.vue';
import CatalogPicker from '../components/CatalogPicker.vue';

const REGION_ALIASES = {
  spain: '스페인',
  españa: '스페인',
  espana: '스페인',
  portugal: '포르투갈',
  japan: '일본',
  日本: '일본',
  france: '프랑스',
  italy: '이탈리아',
  italia: '이탈리아',
  'united kingdom': '영국',
  uk: '영국',
  'united states': '미국',
  usa: '미국',
  'south korea': '한국',
  'republic of korea': '한국',
  korea: '한국',
  대한민국: '한국',
  germany: '독일',
  deutschland: '독일',
  switzerland: '스위스',
  schweiz: '스위스',
  thailand: '태국',
  vietnam: '베트남',
  taiwan: '대만',
  singapore: '싱가포르',
  australia: '호주',
  greece: '그리스',
  turkey: '튀르키예',
  türkiye: '튀르키예',
  austria: '오스트리아',
  österreich: '오스트리아',
  czechia: '체코',
  'czech republic': '체코'
};

const KNOWN_KO_COUNTRIES = COUNTRIES.map((c) => c.name);

function stripPostal(text) {
  return String(text || '')
    .replace(/^〒?\d[\d-\s]*/, '')
    .replace(/\s+\d{4,6}(-\d{3,4})?$/, '')
    .trim();
}

function matchCountryToken(token) {
  const clean = stripPostal(token);
  if (!clean) return '';
  const mapped = REGION_ALIASES[clean.toLowerCase()];
  if (mapped) return mapped;
  if (KNOWN_KO_COUNTRIES.includes(clean)) return clean;
  return '';
}

function parseLocation(address) {
  const raw = String(address || '').trim();
  if (!raw) return { country: '', city: '' };

  // 1) 추천 관광지 가져오기 형식: "도시 · 주소"
  let prefixCity = '';
  let addr = raw;
  if (raw.includes(' · ')) {
    const idx = raw.indexOf(' · ');
    prefixCity = raw.slice(0, idx).trim();
    addr = raw.slice(idx + 3).trim();
  }

  // 2) 한국어 Google 주소 형식: "스페인 08013 바르셀로나 ..." / "대한민국 서울특별시 ..." / "일본 〒111-0032 도쿄도 ..."
  const headTokens = addr.split(/[\s,]+/).filter(Boolean);
  const headCountry = matchCountryToken(headTokens[0] || '');
  if (headCountry) {
    let city = prefixCity;
    if (!city) {
      for (let i = 1; i < headTokens.length; i += 1) {
        const t = headTokens[i];
        if (/^〒?\d[\d-]*$/.test(t)) continue;
        city = t.replace(/,$/, '');
        break;
      }
    }
    return { country: headCountry, city };
  }

  // 3) 영문/현지어 쉼표 형식: "Carrer de Mallorca, 401, 08013 Barcelona, Spain"
  if (addr.includes(',')) {
    const parts = addr.split(',').map((s) => s.trim()).filter(Boolean);
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      const found = matchCountryToken(parts[i]);
      if (!found) continue;
      let city = prefixCity;
      if (!city) {
        for (let j = i - 1; j >= 0; j -= 1) {
          const token = stripPostal(parts[j]);
          if (!token || /^\d+$/.test(token)) continue;
          city = token;
          break;
        }
      }
      return { country: found, city };
    }
  }

  // 4) 국내 주소 (나라 생략): "서울특별시 종로구 ..."
  const first = headTokens[0] || '';
  if (/(특별시|광역시|특별자치시|특별자치도|도|시)$/.test(first)) {
    return { country: '한국', city: prefixCity || first };
  }

  return { country: '', city: prefixCity };
}

const CAT_COLORS = {
  FOOD: '#ea580c',
  SIGHT: '#2563eb',
  STAY: '#9333ea',
  TRANSIT: '#16a34a'
};

const places = ref([]);
const loaded = ref(false);
const catalogOpen = ref(false);
const ownedCatalogIds = computed(() => places.value.map((x) => x.catalogId).filter(Boolean));
const query = ref('');
const activeCat = ref('ALL');
const activeCountry = ref('ALL');
const activeCity = ref('ALL');
const onlyMissing = ref(false);
const selectedId = ref(null);
const open = ref(false);
const showManualCoords = ref(false);
const form = reactive(empty());

const overviewMapEl = ref(null);
const rowRefs = new Map();
let map = null;
let Lref = null;
let resizeObserver = null;
const markerMap = new Map();

function empty() {
  return { id: null, name: '', nameLocal: '', category: 'FOOD', lat: null, lng: null, address: '', memo: '' };
}

function hasCoords(place) {
  return place.lat != null && place.lng != null && place.lat !== '' && place.lng !== '';
}

function googleMapsUrl(place) {
  const q = encodeURIComponent(`${place.lat},${place.lng}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

function setRowRef(id, el) {
  if (el) rowRefs.set(id, el);
  else rowRefs.delete(id);
}

const categoryTabs = computed(() =>
  Object.entries(CATEGORY).map(([id, label]) => ({
    id,
    label,
    count: places.value.filter((p) => p.category === id).length
  }))
);

const missingCoordCount = computed(() => places.value.filter((p) => !hasCoords(p)).length);

const countryOptions = computed(() => {
  const counts = new Map();
  for (const place of places.value) {
    const { country } = parseLocation(place.address);
    if (!country) continue;
    counts.set(country, (counts.get(country) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
});

const cityOptions = computed(() => {
  if (activeCountry.value === 'ALL') return [];
  const counts = new Map();
  for (const place of places.value) {
    const { country, city } = parseLocation(place.address);
    if (country !== activeCountry.value || !city) continue;
    counts.set(city, (counts.get(city) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
});

watch(activeCountry, () => {
  activeCity.value = 'ALL';
});

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return places.value.filter((place) => {
    if (activeCat.value !== 'ALL' && place.category !== activeCat.value) return false;
    if (activeCountry.value !== 'ALL') {
      const { country, city } = parseLocation(place.address);
      if (country !== activeCountry.value) return false;
      if (activeCity.value !== 'ALL' && city !== activeCity.value) return false;
    }
    if (onlyMissing.value && hasCoords(place)) return false;
    if (!q) return true;
    const text = `${place.name} ${place.nameLocal || ''} ${place.address || ''} ${place.memo || ''}`.toLowerCase();
    return text.includes(q);
  });
});

const mappedFiltered = computed(() => filtered.value.filter(hasCoords));

function resetFilters() {
  activeCat.value = 'ALL';
  activeCountry.value = 'ALL';
  activeCity.value = 'ALL';
  onlyMissing.value = false;
  query.value = '';
}

function reset() {
  Object.assign(form, empty());
  showManualCoords.value = false;
}

function openCreate() {
  reset();
  if (activeCat.value !== 'ALL') form.category = activeCat.value;
  open.value = true;
}

function close() {
  open.value = false;
  reset();
}

function edit(place) {
  Object.assign(form, empty(), place);
  showManualCoords.value = false;
  open.value = true;
}

function selectPlace(place) {
  selectedId.value = place.id;
  if (!hasCoords(place)) return;
  const marker = markerMap.get(place.id);
  if (map && marker) {
    map.setView([Number(place.lat), Number(place.lng)], Math.max(map.getZoom(), 14), { animate: true });
    marker.openPopup();
  }
}

function applyPick(place) {
  form.lat = place.lat;
  form.lng = place.lng;
  if (place.address) form.address = place.address;
  if (place.name && !form.name) form.name = place.name;
}

async function load() {
  try {
    places.value = await api.places.list();
  } finally {
    loaded.value = true;
  }
}

async function save() {
  const body = { ...form };
  delete body.id;
  if (form.id) {
    const updated = await api.places.update(form.id, body);
    places.value = places.value.map((x) => (x.id === form.id ? updated : x));
    selectedId.value = updated.id;
  } else {
    const created = await api.places.create(body);
    places.value = [...places.value, created].sort((a, b) => a.name.localeCompare(b.name));
    selectedId.value = created.id;
  }
  close();
}

async function remove(place) {
  if (!confirm(`‘${place.name}’ 장소를 삭제할까요?`)) return;
  await api.places.remove(place.id);
  places.value = places.value.filter((x) => x.id !== place.id);
  if (selectedId.value === place.id) selectedId.value = null;
}

/* ───────── 지도 초기화 및 마커 동기화 ───────── */
async function loadLeaflet() {
  if (window.L) return window.L;
  await new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-leaflet]')) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      css.setAttribute('data-leaflet', 'true');
      document.head.appendChild(css);
    }
    const existing = document.querySelector('script[data-leaflet]');
    if (existing) {
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', () => reject(new Error('지도를 불러오지 못했습니다.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.setAttribute('data-leaflet', 'true');
    script.onload = resolve;
    script.onerror = () => reject(new Error('지도를 불러오지 못했습니다.'));
    document.head.appendChild(script);
  });
  return window.L;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMarkers(autoFit = false) {
  if (!map || !Lref) return;
  for (const m of markerMap.values()) map.removeLayer(m);
  markerMap.clear();

  const bounds = [];
  for (const place of mappedFiltered.value) {
    const lat = Number(place.lat);
    const lng = Number(place.lng);
    const isSel = selectedId.value === place.id;
    const color = CAT_COLORS[place.category] || '#1f4fa3';
    const marker = Lref.circleMarker([lat, lng], {
      radius: isSel ? 9 : 7,
      color: '#ffffff',
      weight: isSel ? 3 : 2,
      fillColor: color,
      fillOpacity: 0.92
    }).addTo(map);

    const addrLine = place.address ? `<div style="font-size:12px;color:#4d5d71;margin-top:2px">${escapeHtml(place.address)}</div>` : '';
    marker.bindPopup(`<strong>${escapeHtml(place.name)}</strong>${addrLine}`);

    marker.on('click', () => {
      selectedId.value = place.id;
      const el = rowRefs.get(place.id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    markerMap.set(place.id, marker);
    bounds.push([lat, lng]);
  }

  if (autoFit && bounds.length) {
    if (bounds.length === 1) map.setView(bounds[0], 14);
    else map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
  }
}

function fitAllMarkers() {
  if (!map || !mappedFiltered.value.length) return;
  const bounds = mappedFiltered.value.map((p) => [Number(p.lat), Number(p.lng)]);
  if (bounds.length === 1) map.setView(bounds[0], 14);
  else map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
}

async function initOverviewMap() {
  if (!overviewMapEl.value || map) return;
  try {
    Lref = await loadLeaflet();
    map = Lref.map(overviewMapEl.value, { scrollWheelZoom: true }).setView([39.5, -4.5], 5);
    Lref.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    resizeObserver = new ResizeObserver(() => map?.invalidateSize());
    resizeObserver.observe(overviewMapEl.value);
    renderMarkers(true);
    setTimeout(() => map?.invalidateSize(), 160);
  } catch {
    // 지도 로드 실패 시 목록은 정상 동작
  }
}

watch(mappedFiltered, () => renderMarkers(true));
watch(selectedId, () => {
  if (!Lref) return;
  for (const [id, marker] of markerMap.entries()) {
    const isSel = id === selectedId.value;
    marker.setStyle({ radius: isSel ? 9 : 7, weight: isSel ? 3 : 2 });
    if (isSel) marker.bringToFront();
  }
});

onMounted(async () => {
  await load();
  await nextTick();
  await initOverviewMap();
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (map) {
    map.remove();
    map = null;
  }
  markerMap.clear();
});
</script>
