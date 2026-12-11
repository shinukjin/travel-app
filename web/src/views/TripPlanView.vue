<template>
  <section v-if="trip" class="plan-page">
    <div class="page-head">
      <div>
        <p class="crumb"><RouterLink to="/trips">여행 계획</RouterLink> / {{ trip.title }}</p>
        <h2>{{ trip.title }}</h2>
        <p class="lead">
          {{ trip.destination || '도시 미입력' }} · {{ countryLabels(trip.country) }} ·
          {{ formatRange(trip.startDate, trip.endDate) }} · {{ trip.dayCount }}일
        </p>
      </div>
      <div class="actions">
        <button type="button" class="ghost" @click="openMeta = true">기본 정보</button>
      </div>
    </div>
    <p v-if="status" :key="status" class="flash" role="status">{{ status }}</p>

    <div class="tabs">
      <button type="button" :class="{ active: tab === 'overview' }" @click="switchTab('overview')">전체 일정</button>
      <button type="button" :class="{ active: tab === 'days' }" @click="switchTab('days')">
        일차 구성
        <span v-if="dayDirty" class="tab-dot" aria-label="저장되지 않은 변경사항"></span>
      </button>
      <button type="button" :class="{ active: tab === 'vouchers' }" @click="switchTab('vouchers')">바우처</button>
      <button type="button" :class="{ active: tab === 'packing' }" @click="switchTab('packing')">준비물</button>
      <button type="button" :class="{ active: tab === 'phrases' }" @click="switchTab('phrases')">회화</button>
    </div>

    <Transition name="tab-fade" mode="out-in">
    <div v-if="tab === 'overview'" key="overview" class="itinerary">
      <div class="overview-bar">
        <div class="day-tabs overview-day-tabs" role="tablist" aria-label="일차별 일정 조회">
          <button
            type="button"
            role="tab"
            :aria-selected="overviewDayId === 0"
            class="day-tab"
            :class="{ active: overviewDayId === 0 }"
            @click="overviewDayId = 0"
          >
            <span class="day-tab-title">전체</span>
            <span class="day-tab-count">{{ totalStopCount }}</span>
          </button>
          <button
            v-for="day in schedules"
            :key="day.id"
            type="button"
            role="tab"
            :aria-selected="overviewDayId === day.id"
            class="day-tab"
            :class="{ active: overviewDayId === day.id }"
            @click="overviewDayId = day.id"
          >
            <span class="day-tab-title">{{ day.dayIndex }}일차</span>
            <span class="day-tab-date">{{ formatShortDay(day.date) }}</span>
            <span class="day-tab-count" :class="{ zero: !day.items.length }">{{ day.items.length }}</span>
          </button>
        </div>
        <div class="overview-filters">
          <TypeFilters v-model="overviewCats" :options="categoryOptions" />
        </div>
      </div>

      <Transition name="tab-fade" mode="out-in">
        <div :key="overviewDayId" class="itinerary">
          <article v-for="day in overviewDays" :key="day.id" class="day-block">
            <header class="day-block-head">
              <div class="day-block-title">
                <strong>{{ day.dayIndex }}일차</strong>
                <span class="muted">{{ formatDay(day.date) }}</span>
                <span class="day-pill">{{ day.items.length }}곳</span>
              </div>
              <button type="button" class="ghost sm" @click="editDayFromOverview(day.id)">이 일차 편집</button>
            </header>
            <div v-if="!visibleDayItems(day).length" class="empty">
              {{ day.items.length ? '선택한 분류의 일정이 없습니다.' : '아직 일정이 없습니다. 이 일차 편집에서 장소를 넣어 주세요.' }}
            </div>
            <div v-for="(item, index) in visibleDayItems(day)" :key="item._key || item.id" class="stop">
              <div class="stop-time">{{ formatTime(item.startTime) }}</div>
              <div class="stop-rail"><span class="stop-dot"></span></div>
              <div class="stop-body">
                <div class="stop-title">
                  <span class="badge" :class="(item.place?.category || '').toLowerCase()">{{ categoryLabel(item.place?.category) }}</span>
                  <strong>{{ index + 1 }}. {{ item.place?.name || item.name }}</strong>
                  <span v-if="item.place?.nameLocal" class="muted">{{ item.place.nameLocal }}</span>
                </div>
                <div v-if="item.place?.address" class="muted">{{ item.place.address }}</div>
                <div v-if="item.note" class="stop-note">{{ item.note }}</div>
              </div>
            </div>
          </article>
        </div>
      </Transition>
    </div>

    <div v-else-if="tab === 'days'" key="days" class="workbench-v2">
      <!-- 왼쪽: 장소 라이브러리 -->
      <div class="panel work-panel">
        <div class="panel-head">
          <div class="panel-head-title">
            <h3>장소 목록</h3>
            <span class="muted">{{ visiblePlaces.length }}곳</span>
          </div>
          <button type="button" class="ghost sm" @click="showAddPlace = !showAddPlace">
            {{ showAddPlace ? '닫기' : '+ 새 장소' }}
          </button>
        </div>

        <div class="catalog-banner">
          <div class="catalog-banner-copy">
            <strong>추천 관광지에서 찾기</strong>
            <span class="muted">{{ countryLabels(trip.country) }} 좌표 등록 관광지</span>
          </div>
          <button type="button" class="ghost sm nowrap" @click="catalogOpen = true">찾기</button>
        </div>

        <Transition name="tab-fade">
        <form v-if="showAddPlace" class="add-place-box" @submit.prevent="createPlace">
          <div class="add-place-row">
            <input v-model="placeForm.name" required placeholder="장소 이름" />
            <select v-model="placeForm.category" aria-label="분류">
              <option value="FOOD">맛집</option>
              <option value="SIGHT">관광</option>
              <option value="STAY">숙소</option>
              <option value="TRANSIT">교통</option>
            </select>
          </div>
          <input v-model="placeForm.address" placeholder="주소 (선택)" />
          <p v-if="placeForm.lat && placeForm.lng" class="muted coords-text">
            좌표 {{ Number(placeForm.lat).toFixed(5) }}, {{ Number(placeForm.lng).toFixed(5) }}
          </p>
          <div class="add-place-actions">
            <button type="button" class="ghost sm" @click="mapOpen = true">지도에서 선택</button>
            <button type="submit" class="sm">등록 후 이 날에 넣기</button>
          </div>
        </form>
        </Transition>

        <div class="place-toolbar">
          <input v-model="placeQuery" class="place-search" placeholder="장소 이름·주소 검색" />
          <TypeFilters v-model="placeCats" :options="categoryOptions" />
        </div>

        <div class="panel-scroll">
          <div
            v-for="place in visiblePlaces"
            :key="place.id"
            class="place-row"
            :class="{ added: dayPlaceCount(place.id) > 0 }"
          >
            <div class="place-row-info">
              <div class="place-row-title">
                <span class="badge" :class="place.category.toLowerCase()">{{ categoryLabel(place.category) }}</span>
                <strong class="place-row-name">{{ place.name }}</strong>
              </div>
              <div v-if="place.address" class="place-row-addr muted">{{ place.address }}</div>
            </div>
            <div class="place-row-action">
              <span v-if="dayPlaceCount(place.id) > 0" class="added-mark">
                담김{{ dayPlaceCount(place.id) > 1 ? ` ×${dayPlaceCount(place.id)}` : ' ✓' }}
              </span>
              <button type="button" class="ghost sm nowrap" @click="addToDay(place)">+ 추가</button>
            </div>
          </div>
          <p v-if="!visiblePlaces.length" class="empty">
            {{ places.length ? '검색 조건에 맞는 장소가 없습니다.' : '등록된 장소가 없습니다. 위의 + 새 장소나 추천 관광지에서 추가하세요.' }}
          </p>
        </div>
      </div>

      <!-- 오른쪽: 선택 일차 타임라인 -->
      <div class="panel work-panel">
        <div class="day-tabs edit-day-tabs" role="tablist" aria-label="편집할 일차 선택">
          <button
            v-for="day in schedules"
            :key="day.id"
            type="button"
            role="tab"
            :aria-selected="day.id === selectedDayId"
            class="day-tab"
            :class="{ active: day.id === selectedDayId }"
            @click="selectDay(day.id)"
          >
            <span class="day-tab-title">{{ day.dayIndex }}일차</span>
            <span class="day-tab-date">{{ formatShortDay(day.date) }}</span>
            <span class="day-tab-count" :class="{ zero: !day.items.length }">{{ day.items.length }}</span>
          </button>
        </div>

        <div class="day-toolbar">
          <div class="day-toolbar-left">
            <h3>{{ selectedDay ? `${selectedDay.dayIndex}일차 · ${formatDay(selectedDay.date)}` : '일차 선택' }}</h3>
            <span v-if="dayDirty" class="dirty-badge">변경됨</span>
          </div>
          <div v-if="selectedDay" class="day-toolbar-actions">
            <button
              type="button"
              class="ghost sm nowrap"
              :disabled="selectedDay.items.length < 2"
              title="입력된 시각 기준으로 정렬합니다"
              @click="sortDayByTime"
            >
              시간순 정렬
            </button>
            <button v-if="dayDirty" type="button" class="ghost sm nowrap" @click="revertDay">되돌리기</button>
            <button
              type="button"
              class="sm nowrap"
              :class="{ 'save-emphasis': dayDirty }"
              :disabled="savingDay"
              @click="saveDay"
            >
              {{ savingDay ? '저장 중…' : '이 일차 저장' }}
            </button>
          </div>
        </div>

        <div class="panel-scroll">
          <Transition name="tab-fade" mode="out-in">
            <div :key="selectedDayId">
              <draggable
                v-if="selectedDay"
                v-model="selectedDay.items"
                item-key="_key"
                handle=".drag-handle"
                :animation="180"
                ghost-class="timeline-ghost"
                class="timeline-list"
              >
                <template #item="{ element, index }">
                  <div class="timeline-item">
                    <div class="timeline-head">
                      <button
                        type="button"
                        class="drag-handle"
                        title="끌어서 순서 바꾸기"
                        aria-label="끌어서 순서 바꾸기"
                      >
                        ⋮⋮
                      </button>
                      <span class="order-num">{{ index + 1 }}</span>
                      <div class="timeline-place">
                        <div class="timeline-place-top">
                          <span class="badge" :class="(element.place?.category || '').toLowerCase()">
                            {{ categoryLabel(element.place?.category) }}
                          </span>
                          <strong class="timeline-place-name">{{ element.place?.name || element.name }}</strong>
                        </div>
                        <div v-if="element.place?.address" class="timeline-place-addr muted">
                          {{ element.place.address }}
                        </div>
                      </div>
                      <div class="timeline-controls">
                        <button
                          type="button"
                          class="icon-btn"
                          :disabled="index === 0"
                          title="위로 이동"
                          aria-label="위로 이동"
                          @click="moveItem(index, -1)"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          class="icon-btn"
                          :disabled="index === selectedDay.items.length - 1"
                          title="아래로 이동"
                          aria-label="아래로 이동"
                          @click="moveItem(index, 1)"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          class="icon-btn danger-icon"
                          title="일정에서 빼기"
                          aria-label="일정에서 빼기"
                          @click="selectedDay.items.splice(index, 1)"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                    <div class="timeline-fields">
                      <div class="field-time">
                        <label>시각</label>
                        <input v-model="element.startTime" type="time" />
                      </div>
                      <div class="field-note">
                        <label>메모</label>
                        <input v-model="element.note" placeholder="예약 번호, 팁, 이동 메모" />
                      </div>
                    </div>
                  </div>
                </template>
              </draggable>
              <p v-if="selectedDay && !selectedDay.items.length" class="drop-hint">
                왼쪽 장소 목록에서 <strong>+ 추가</strong> 버튼을 눌러 이 날의 일정을 채워 보세요.
              </p>
            </div>
          </Transition>
        </div>
      </div>
    </div>

    <div v-else-if="tab === 'vouchers'" key="vouchers" class="panel">
      <div class="toolbar">
        <strong>이 여행 바우처</strong>
        <TypeFilters v-model="voucherTypes" :options="voucherOptions" />
        <button type="button" class="sm" @click="voucherOpen = true">등록</button>
      </div>
      <table class="data">
        <thead><tr><th>유형</th><th>제목</th><th>내용</th><th class="right">작업</th></tr></thead>
        <tbody>
          <tr v-for="item in visibleVouchers" :key="item.id">
            <td><span class="badge" :class="item.type.toLowerCase()">{{ voucherLabel(item.type) }}</span></td>
            <td><strong>{{ item.title }}</strong></td>
            <td><pre class="clip muted">{{ item.body }}</pre></td>
            <td class="right"><button type="button" class="danger sm" @click="removeVoucher(item)">삭제</button></td>
          </tr>
          <tr v-if="!visibleVouchers.length"><td colspan="4" class="empty">{{ vouchers.length ? '선택한 유형의 바우처가 없습니다.' : '바우처가 없습니다.' }}</td></tr>
        </tbody>
      </table>
    </div>

    <div v-else-if="tab === 'packing'" key="packing" class="packing-page">
      <div class="pack-summary">
        <div class="pack-summary-top">
          <div class="pack-summary-left">
            <div class="pack-metrics">
              <strong>{{ packingDoneCount }} / {{ packingItems.length }}</strong>
              <span class="muted">챙김 완료</span>
              <span v-if="packingItems.length - packingDoneCount > 0" class="pack-remain">
                남은 준비물 {{ packingItems.length - packingDoneCount }}개
              </span>
              <span v-else-if="packingItems.length > 0" class="pack-all-done">모두 챙겼어요 ✓</span>
            </div>
          </div>
          <div class="pack-percent" :class="{ complete: packingPercent === 100 && packingItems.length > 0 }">
            {{ packingPercent }}%
          </div>
        </div>
        <div class="pack-progress-track">
          <div
            class="pack-progress-fill"
            :class="{ complete: packingPercent === 100 && packingItems.length > 0 }"
            :style="{ width: `${packingPercent}%` }"
          ></div>
        </div>

        <div class="pack-summary-controls">
          <div class="pack-segments" role="tablist">
            <button
              v-for="item in packingStatusTabs"
              :key="item.id"
              type="button"
              class="pack-seg"
              :class="{ active: packingPacked === item.id }"
              @click="packingPacked = item.id"
            >
              {{ item.label }}
              <span class="pack-seg-count">{{ item.count }}</span>
            </button>
          </div>
          <div class="pack-search-wrap">
            <input v-model="packingQuery" class="pack-search" placeholder="준비물 이름, 메모 검색…" />
            <button v-if="packingQuery" type="button" class="pack-search-clear" @click="packingQuery = ''">✕</button>
          </div>
        </div>
      </div>

      <div class="pack-quick-box">
        <form class="pack-quick-form" @submit.prevent="createPacking">
          <select v-model="packingForm.category" class="pack-quick-cat">
            <option v-for="(label, id) in PACKING" :key="id" :value="id">{{ label }}</option>
          </select>
          <input
            v-model="packingForm.name"
            class="pack-quick-name"
            required
            placeholder="준비물 입력 후 Enter"
          />
          <input v-model.number="packingForm.quantity" class="pack-quick-qty" type="number" min="1" title="수량" />
          <input v-model="packingForm.note" class="pack-quick-note" placeholder="메모 (선택)" />
          <button type="submit" class="sm">추가</button>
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

      <div v-if="packingGroups.length" class="pack-grid">
        <section
          v-for="group in packingGroups"
          :key="group.category"
          class="pack-card"
          :class="{ collapsed: collapsedPacking[group.category] }"
        >
          <header class="pack-card-head" :class="group.category.toLowerCase()" @click="togglePackGroup(group.category)">
            <div class="pack-card-title">
              <strong class="pack-card-name">{{ packingLabel(group.category) }}</strong>
              <span class="pack-card-stat">{{ group.doneCount }}/{{ group.items.length }}</span>
            </div>
            <span class="pack-chevron">{{ collapsedPacking[group.category] ? '▸' : '▾' }}</span>
          </header>

          <ul v-show="!collapsedPacking[group.category]" class="pack-list">
            <li
              v-for="item in group.items"
              :key="item.id"
              class="pack-item"
              :class="{ done: item.packed }"
            >
              <label class="pack-item-main">
                <input type="checkbox" class="pack-checkbox" :checked="item.packed" @change="togglePacked(item)" />
                <span class="pack-item-body">
                  <span class="pack-item-line">
                    <strong class="pack-item-name">{{ item.name }}</strong>
                    <span v-if="item.quantity > 1" class="pack-qty-badge">×{{ item.quantity }}</span>
                  </span>
                  <span v-if="item.note" class="pack-item-note">{{ item.note }}</span>
                </span>
              </label>
              <div class="pack-item-actions">
                <button type="button" class="pack-icon-btn danger" @click="removePacking(item)">삭제</button>
              </div>
            </li>
          </ul>
        </section>
      </div>

      <div v-else class="pack-empty-card">
        <template v-if="!packingItems.length">
          <h3>아직 등록된 준비물이 없어요</h3>
          <p class="muted">위 입력창에 바로 적거나 추천 준비물 버튼을 눌러 체크리스트를 시작해 보세요.</p>
        </template>
        <template v-else>
          <h3>조건에 맞는 준비물이 없어요</h3>
          <p class="muted">필터나 검색어를 바꾸면 다른 준비물을 볼 수 있습니다.</p>
          <button
            type="button"
            class="ghost sm"
            @click="packingPacked = 'ALL'; packingQuery = ''"
          >
            필터 초기화
          </button>
        </template>
      </div>
    </div>

    <div v-else key="phrases" class="panel">
      <div class="toolbar">
        <strong>이 여행 회화</strong>
        <TypeFilters v-model="phraseLocales" :options="phraseLocaleOptions" />
        <button type="button" class="sm" @click="openPhrase">등록</button>
      </div>
      <table class="data">
        <thead><tr><th>상황</th><th>한국어</th><th>현지어</th><th class="right">작업</th></tr></thead>
        <tbody>
          <tr v-for="item in visiblePhrases" :key="item.id">
            <td><strong>{{ item.situation }}</strong></td>
            <td>{{ item.ko }}</td>
            <td>{{ item.localText }}</td>
            <td class="right"><button type="button" class="danger sm" @click="removePhrase(item)">삭제</button></td>
          </tr>
          <tr v-if="!visiblePhrases.length"><td colspan="4" class="empty">{{ phrases.length ? '선택한 언어의 회화가 없습니다.' : '회화가 없습니다.' }}</td></tr>
        </tbody>
      </table>
    </div>
    </Transition>

    <Transition name="backdrop-fade">
      <div v-if="openMeta" class="drawer-backdrop" @click="openMeta = false"></div>
    </Transition>
    <Transition name="drawer-slide">
    <aside v-if="openMeta" class="drawer">
      <header>
        <h3>기본 정보 수정</h3>
        <button type="button" class="ghost sm" @click="openMeta = false">닫기</button>
      </header>
      <form @submit.prevent="saveMeta">
        <div class="form-row"><label>여행 이름</label><input v-model="meta.title" required /></div>
        <div class="form-row">
          <label>국가</label>
          <CountrySelect v-model="meta.country" />
          <p class="muted">여러 나라를 함께 선택할 수 있습니다.</p>
        </div>
        <div class="form-row">
          <label>도시·지역</label>
          <input v-model="meta.destination" placeholder="예: 도시나 지역 이름 (여러 곳은 쉼표로)" />
        </div>
        <div class="form-row"><label>시작일</label><input v-model="meta.startDate" type="date" required /></div>
        <div class="form-row"><label>종료일</label><input v-model="meta.endDate" type="date" required /></div>
        <p class="muted">기간을 바꾸면 일차가 다시 맞춰집니다. 겹치는 날짜의 기존 일정은 유지됩니다.</p>
        <div class="actions">
          <button type="submit">저장</button>
          <button type="button" class="ghost" @click="openMeta = false">취소</button>
        </div>
      </form>
    </aside>
    </Transition>

    <Transition name="backdrop-fade">
      <div v-if="voucherOpen" class="drawer-backdrop" @click="voucherOpen = false"></div>
    </Transition>
    <Transition name="drawer-slide">
    <aside v-if="voucherOpen" class="drawer">
      <header>
        <h3>바우처 등록</h3>
        <button type="button" class="ghost sm" @click="voucherOpen = false">닫기</button>
      </header>
      <form @submit.prevent="saveVoucher">
        <div class="form-row"><label>제목</label><input v-model="voucherForm.title" required /></div>
        <div class="form-row">
          <label>유형</label>
          <select v-model="voucherForm.type">
            <option value="FLIGHT">항공</option>
            <option value="HOTEL">호텔</option>
            <option value="TICKET">티켓</option>
          </select>
        </div>
        <div class="form-row"><label>내용</label><textarea v-model="voucherForm.body" required /></div>
        <div class="actions"><button type="submit">저장</button></div>
      </form>
    </aside>
    </Transition>

    <Transition name="backdrop-fade">
      <div v-if="phraseOpen" class="drawer-backdrop" @click="phraseOpen = false"></div>
    </Transition>
    <Transition name="drawer-slide">
    <aside v-if="phraseOpen" class="drawer">
      <header>
        <h3>회화 등록</h3>
        <button type="button" class="ghost sm" @click="phraseOpen = false">닫기</button>
      </header>
      <form @submit.prevent="savePhrase">
        <div class="form-row"><label>상황</label><input v-model="phraseForm.situation" required /></div>
        <div class="form-row"><label>한국어</label><input v-model="phraseForm.ko" required /></div>
        <div class="form-row"><label>현지어</label><input v-model="phraseForm.localText" required /></div>
        <div class="form-row">
          <label>로케일</label>
          <select v-model="phraseForm.locale">
            <option v-for="item in SPEECH_LOCALES" :key="item.id" :value="item.id">{{ item.label }} ({{ item.id }})</option>
          </select>
        </div>
        <div class="actions"><button type="submit">저장</button></div>
      </form>
    </aside>
    </Transition>

    <Transition name="backdrop-fade">
      <div v-if="mapOpen" class="map-modal-backdrop" @click="mapOpen = false"></div>
    </Transition>
    <Transition name="modal-pop">
    <aside v-if="mapOpen" class="map-modal">
      <header>
        <h3>지도에서 장소 선택</h3>
        <button type="button" class="ghost sm" @click="mapOpen = false">닫기</button>
      </header>
      <MapPicker
        :lat="placeForm.lat"
        :lng="placeForm.lng"
        :country="trip?.country || ''"
        :center-query="placeForm.name || placeForm.address || trip?.destination"
        @update:lat="placeForm.lat = $event"
        @update:lng="placeForm.lng = $event"
        @picked="applyMapPick"
      />
      <footer>
        <button type="button" @click="mapOpen = false">이 좌표 사용</button>
      </footer>
    </aside>
    </Transition>
    <CatalogPicker v-model:open="catalogOpen" :default-country="trip.country" :owned-ids="ownedCatalogIds" @imported="reloadPlaces" />
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router';
import draggable from 'vuedraggable';
import { api } from '../api';
import { CATEGORY, categoryLabel, countryLabels, countryLocale, formatDay, formatRange, formatTime, PACKING, PACKING_HINTS, packingLabel, parseCountries, SPEECH_LOCALES, VOUCHER, voucherLabel } from '../labels';
import { isShown, typeIds } from '../filters';
import MapPicker from '../components/MapPicker.vue';
import CountrySelect from '../components/CountrySelect.vue';
import TypeFilters from '../components/TypeFilters.vue';
import CatalogPicker from '../components/CatalogPicker.vue';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
function formatShortDay(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  return `${d.getMonth() + 1}/${d.getDate()}(${WEEK[d.getDay()]})`;
}

const route = useRoute();
const router = useRouter();
const trip = ref(null);
const schedules = ref([]);
const places = ref([]);
const vouchers = ref([]);
const phrases = ref([]);
const packingItems = ref([]);
const selectedDayId = ref(0);
const overviewDayId = ref(0);
const tab = ref('overview');
const status = ref('');
const showAddPlace = ref(false);
const savingDay = ref(false);
const savedDayItems = reactive({});
const savedSnapshots = reactive({});

// 안내 문구는 3초 뒤 비워서, 같은 문구가 다시 나와도 새로 보이게 한다
let statusTimer;
watch(status, (value) => {
  clearTimeout(statusTimer);
  if (value) statusTimer = setTimeout(() => { status.value = ''; }, 3200);
});
const placeQuery = ref('');
const openMeta = ref(false);
const voucherOpen = ref(false);
const phraseOpen = ref(false);
const mapOpen = ref(false);
const catalogOpen = ref(false);
const ownedCatalogIds = computed(() => places.value.map((x) => x.catalogId).filter(Boolean));

async function reloadPlaces() {
  places.value = await api.places.list();
}
const meta = reactive({ title: '', destination: '', country: '', startDate: '', endDate: '' });
const placeForm = reactive({ name: '', category: 'SIGHT', address: '', lat: null, lng: null });
const voucherForm = reactive({ title: '', type: 'FLIGHT', body: '' });
const phraseForm = reactive({ situation: '', ko: '', localText: '', locale: '' });
const packingForm = reactive({ name: '', category: 'DOCS', quantity: 1, note: '' });
const packingQuery = ref('');
const packingPacked = ref('ALL');
const categoryOptions = Object.entries(CATEGORY).map(([id, label]) => ({ id, label }));
const voucherOptions = Object.entries(VOUCHER).map(([id, label]) => ({ id, label }));
const overviewCats = ref(typeIds(categoryOptions));
const placeCats = ref(typeIds(categoryOptions));
const voucherTypes = ref(typeIds(voucherOptions));
const phraseLocales = ref([]);
const collapsedPacking = reactive({});

const selectedDay = computed(() => schedules.value.find((day) => day.id === selectedDayId.value));
const totalStopCount = computed(() => schedules.value.reduce((sum, day) => sum + (day.items?.length || 0), 0));
const overviewDays = computed(() =>
  overviewDayId.value ? schedules.value.filter((day) => day.id === overviewDayId.value) : schedules.value
);

function serializeItems(items = []) {
  return JSON.stringify(
    items.map((item) => ({
      placeId: item.placeId || item.place?.id || null,
      startTime: item.startTime || '',
      note: item.note || ''
    }))
  );
}

function cloneItems(items = []) {
  return items.map((item) => ({
    ...item,
    place: item.place ? { ...item.place } : item.place
  }));
}

function snapshotDay(day) {
  if (!day) return;
  savedDayItems[day.id] = cloneItems(day.items);
  savedSnapshots[day.id] = serializeItems(day.items);
}

const dayDirty = computed(() => {
  const day = selectedDay.value;
  if (!day) return false;
  return serializeItems(day.items) !== (savedSnapshots[day.id] ?? '');
});

function dayPlaceCount(placeId) {
  const day = selectedDay.value;
  if (!day) return 0;
  return day.items.filter((item) => (item.placeId || item.place?.id) === placeId).length;
}

function revertDay() {
  const day = selectedDay.value;
  if (!day || !savedDayItems[day.id]) return;
  day.items = cloneItems(savedDayItems[day.id]);
}

function confirmDiscardIfDirty() {
  if (!dayDirty.value) return true;
  const day = selectedDay.value;
  const ok = confirm(`${day?.dayIndex || ''}일차의 변경사항이 저장되지 않았습니다.\n저장하지 않고 이동할까요?`);
  if (ok) revertDay();
  return ok;
}

function selectDay(dayId) {
  if (dayId === selectedDayId.value) return;
  if (!confirmDiscardIfDirty()) return;
  selectedDayId.value = dayId;
}

function switchTab(nextTab) {
  if (nextTab === tab.value) return;
  if (tab.value === 'days' && !confirmDiscardIfDirty()) return;
  tab.value = nextTab;
}

function editDayFromOverview(dayId) {
  selectedDayId.value = dayId;
  tab.value = 'days';
}

function moveItem(index, delta) {
  const day = selectedDay.value;
  if (!day) return;
  const target = index + delta;
  if (target < 0 || target >= day.items.length) return;
  const [moved] = day.items.splice(index, 1);
  day.items.splice(target, 0, moved);
}

function sortDayByTime() {
  const day = selectedDay.value;
  if (!day || day.items.length < 2) return;
  day.items = [...day.items].sort((a, b) => {
    const ta = a.startTime || '99:99';
    const tb = b.startTime || '99:99';
    return ta.localeCompare(tb);
  });
  status.value = '시각 순으로 정렬했습니다. 저장 버튼을 눌러 반영하세요.';
}

const visiblePlaces = computed(() => {
  const q = placeQuery.value.trim().toLowerCase();
  return places.value.filter((place) => {
    const catOk = isShown(placeCats.value, place.category, typeIds(categoryOptions));
    return catOk && (!q || `${place.name} ${place.address || ''}`.toLowerCase().includes(q));
  });
});

const packingDoneCount = computed(() => packingItems.value.filter((item) => item.packed).length);
const packingPercent = computed(() =>
  packingItems.value.length ? Math.round((packingDoneCount.value / packingItems.value.length) * 100) : 0
);
const packingStatusTabs = computed(() => [
  { id: 'ALL', label: '전체', count: packingItems.value.length },
  { id: 'OPEN', label: '아직 안 챙김', count: packingItems.value.length - packingDoneCount.value },
  { id: 'DONE', label: '챙김 완료', count: packingDoneCount.value }
]);
const filteredPacking = computed(() => {
  const q = packingQuery.value.trim().toLowerCase();
  return packingItems.value.filter((item) => {
    const packedOk = packingPacked.value === 'ALL' || (packingPacked.value === 'DONE') === !!item.packed;
    const text = `${item.name} ${item.note || ''}`.toLowerCase();
    return packedOk && (!q || text.includes(q));
  });
});

const packingGroups = computed(() => {
  const groups = [];
  for (const category of Object.keys(PACKING)) {
    const list = filteredPacking.value
      .filter((item) => item.category === category)
      .sort((a, b) => Number(!!a.packed) - Number(!!b.packed) || (a.sortOrder || 0) - (b.sortOrder || 0));
    if (list.length) {
      groups.push({ category, items: list, doneCount: list.filter((item) => item.packed).length });
    }
  }
  return groups;
});

const unusedHints = computed(() => {
  const names = new Set(packingItems.value.map((item) => item.name));
  return PACKING_HINTS.filter((hint) => !names.has(hint.name));
});

const visibleVouchers = computed(() =>
  vouchers.value.filter((item) => isShown(voucherTypes.value, item.type, typeIds(voucherOptions)))
);

const phraseLocaleOptions = computed(() => {
  const labels = Object.fromEntries(SPEECH_LOCALES.map((item) => [item.id, item.label]));
  return [...new Set(phrases.value.map((item) => item.locale))].map((id) => ({
    id,
    label: labels[id] || id
  }));
});

const visiblePhrases = computed(() =>
  phrases.value.filter((item) => isShown(phraseLocales.value, item.locale, typeIds(phraseLocaleOptions.value)))
);

function visibleDayItems(day) {
  return (day.items || []).filter((item) =>
    isShown(overviewCats.value, item.place?.category, typeIds(categoryOptions))
  );
}

function togglePackGroup(category) {
  collapsedPacking[category] = !collapsedPacking[category];
}

function mapSchedules(days) {
  return days.map((day) => ({
    ...day,
    items: (day.items || []).map((item) => ({
      ...item,
      _key: item.id || `${item.place?.id}-${Math.random()}`,
      placeId: item.place?.id,
      startTime: item.startTime ? String(item.startTime).slice(0, 5) : ''
    }))
  }));
}

async function load() {
  const id = Number(route.params.id);
  const [tripData, scheduleData, placeList, voucherList, phraseList, packingList] = await Promise.all([
    api.trips.get(id),
    api.trips.schedules(id),
    api.places.list(),
    api.vouchers.list(id),
    api.phrases.list(id),
    api.packing.list(id)
  ]);
  Object.assign(meta, tripData);
  schedules.value = mapSchedules(scheduleData);
  schedules.value.forEach(snapshotDay);
  selectedDayId.value = schedules.value[0]?.id || 0;
  overviewDayId.value = 0;
  places.value = placeList;
  vouchers.value = voucherList;
  phrases.value = phraseList;
  packingItems.value = packingList;
  const tabs = ['days', 'vouchers', 'packing', 'phrases'];
  tab.value = tabs.includes(route.query.tab) ? route.query.tab : 'overview';
  trip.value = tripData;
}

function addToDay(place) {
  if (!selectedDay.value) return;
  selectedDay.value.items.push({
    _key: `${place.id}-${Date.now()}-${Math.random()}`,
    placeId: place.id,
    place,
    name: place.name,
    startTime: '',
    note: ''
  });
}

function applyMapPick(place) {
  placeForm.lat = place.lat;
  placeForm.lng = place.lng;
  if (place.address) placeForm.address = place.address;
  if (place.name && !placeForm.name) placeForm.name = place.name;
}

async function createPlace() {
  const created = await api.places.create({
    name: placeForm.name,
    category: placeForm.category,
    address: placeForm.address,
    lat: placeForm.lat,
    lng: placeForm.lng,
    memo: ''
  });
  places.value = await api.places.list();
  addToDay(created);
  placeForm.name = '';
  placeForm.address = '';
  placeForm.lat = null;
  placeForm.lng = null;
  mapOpen.value = false;
  showAddPlace.value = false;
  status.value = `‘${created.name}’을 등록하고 이 날에 넣었습니다.`;
}

async function saveDay() {
  const day = selectedDay.value;
  if (!day || savingDay.value) return;
  savingDay.value = true;
  try {
    const payload = day.items.map((item, index) => ({
      placeId: item.placeId || item.place?.id,
      sortOrder: index,
      startTime: item.startTime ? `${item.startTime}:00` : null,
      note: item.note
    }));
    const saved = await api.schedules.saveItems(day.id, payload);
    day.items = mapSchedules([saved])[0].items;
    snapshotDay(day);
    status.value = `${day.dayIndex}일차 일정을 저장했습니다.`;
  } finally {
    savingDay.value = false;
  }
}

async function saveMeta() {
  if (!parseCountries(meta.country).length) {
    status.value = '';
    alert('국가를 하나 이상 선택하세요.');
    return;
  }
  trip.value = await api.trips.update(trip.value.id, { ...meta });
  openMeta.value = false;
  status.value = '기본 정보를 저장했습니다. 기간이 바뀌면 일차도 다시 맞춰집니다.';
  schedules.value = mapSchedules(await api.trips.schedules(trip.value.id));
  schedules.value.forEach(snapshotDay);
  selectedDayId.value = schedules.value[0]?.id || 0;
  overviewDayId.value = 0;
}

function packingPayload(item) {
  return {
    tripId: trip.value.id,
    name: item.name,
    category: item.category,
    quantity: item.quantity || 1,
    note: item.note || '',
    packed: !!item.packed,
    sortOrder: item.sortOrder || packingItems.value.length
  };
}

async function createPacking() {
  const created = await api.packing.create(packingPayload(packingForm));
  packingItems.value = [...packingItems.value, created];
  packingForm.name = '';
  packingForm.note = '';
  packingForm.quantity = 1;
  status.value = '준비물을 추가했습니다.';
}

async function addHint(hint) {
  const created = await api.packing.create(packingPayload({ ...hint, quantity: 1, note: '', packed: false }));
  packingItems.value = [...packingItems.value, created];
}

async function togglePacked(item) {
  const next = !item.packed;
  item.packed = next;
  try {
    await api.packing.update(item.id, packingPayload({ ...item, packed: next }));
  } catch {
    item.packed = !next;
  }
}

async function removePacking(item) {
  if (!confirm(`‘${item.name}’을 준비물에서 뺄까요?`)) return;
  await api.packing.remove(item.id);
  packingItems.value = packingItems.value.filter((x) => x.id !== item.id);
}

async function saveVoucher() {
  await api.vouchers.create({ ...voucherForm, tripId: trip.value.id });
  voucherForm.title = '';
  voucherForm.body = '';
  voucherOpen.value = false;
  vouchers.value = await api.vouchers.list(trip.value.id);
}

function openPhrase() {
  phraseForm.locale = countryLocale(trip.value?.country);
  phraseOpen.value = true;
}

async function savePhrase() {
  await api.phrases.create({ ...phraseForm, tripId: trip.value.id });
  phraseForm.situation = '';
  phraseForm.ko = '';
  phraseForm.localText = '';
  phraseForm.locale = countryLocale(trip.value?.country);
  phraseOpen.value = false;
  phrases.value = await api.phrases.list(trip.value.id);
}

async function removeVoucher(item) {
  if (!confirm('이 바우처를 삭제할까요?')) return;
  await api.vouchers.remove(item.id);
  vouchers.value = await api.vouchers.list(trip.value.id);
}

async function removePhrase(item) {
  if (!confirm('이 문장을 삭제할까요?')) return;
  await api.phrases.remove(item.id);
  phrases.value = await api.phrases.list(trip.value.id);
}

watch(() => route.params.id, load, { immediate: true });
watch(tab, (value) => {
  const query = { ...route.query };
  if (value === 'overview') delete query.tab;
  else query.tab = value;
  router.replace({ query });
});

function onBeforeUnload(event) {
  if (!dayDirty.value) return;
  event.preventDefault();
  event.returnValue = '';
}

onMounted(() => window.addEventListener('beforeunload', onBeforeUnload));
onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload));
onBeforeRouteLeave(() => confirmDiscardIfDirty());
</script>

<style scoped>
.nowrap { white-space: nowrap; flex: none; }

.tab-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-left: 5px;
  border-radius: 50%;
  background: var(--tram);
  vertical-align: middle;
}

/* ───────── 조회 화면: 일별 탭 + 필터 바 ───────── */
.overview-bar {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  overflow: hidden;
}

.overview-filters {
  padding: 10px 14px;
  background: var(--bg);
}

.day-block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--line);
  background: #fafafa;
}

.day-block-title {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.day-pill {
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--sidebar-2);
  color: var(--muted);
  font-size: 12px;
  font-weight: 700;
}

.stop-body { min-width: 0; }
.stop-note {
  margin-top: 4px;
  padding: 6px 10px;
  border-radius: 6px;
  background: var(--bg);
  color: var(--ink);
  font-size: 13px;
}

/* ───────── 공용 일차 탭 바 (조회 · 편집 공통) ───────── */
.day-tabs {
  display: flex;
  gap: 6px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--line);
  background: var(--card);
  overflow-x: auto;
  flex: none;
}

.day-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--bg);
  color: var(--muted);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  flex: none;
  transition: background 0.14s, color 0.14s, border-color 0.14s;
}

.day-tab:hover {
  background: var(--sidebar-2);
  color: var(--ink);
}

.day-tab.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.day-tab-date {
  font-size: 12px;
  font-weight: 500;
  opacity: 0.85;
}

.day-tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(16, 38, 63, 0.08);
  color: var(--ink);
  font-size: 11px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.day-tab-count.zero { opacity: 0.55; }

.day-tab.active .day-tab-count {
  background: rgba(255, 255, 255, 0.22);
  color: #fff;
}

/* ───────── 일차 구성: 2단 독립 스크롤 워크벤치 ───────── */
.workbench-v2 {
  display: grid;
  grid-template-columns: 380px minmax(0, 1fr);
  gap: 16px;
  height: calc(100vh - 245px);
  min-height: 540px;
}

.work-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--line);
  background: var(--card);
  flex: none;
}

.panel-head-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.panel-head h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
}

.catalog-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--line);
  background: var(--accent-soft);
  flex: none;
}

.catalog-banner-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
}

.catalog-banner-copy strong {
  font-size: 13px;
  color: var(--accent-ink);
}

.catalog-banner-copy span {
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.add-place-box {
  display: grid;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--line);
  background: #f8fafc;
  flex: none;
}

.add-place-row {
  display: grid;
  grid-template-columns: 1fr 104px;
  gap: 8px;
}

.coords-text {
  margin: 0;
  font-size: 12px;
}

.add-place-actions {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.place-toolbar {
  display: grid;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--line);
  background: var(--bg);
  flex: none;
}

.place-search { width: 100%; }

.panel-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px 12px 16px;
}

/* 왼쪽 장소 카드 */
.place-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
  margin-bottom: 8px;
  transition: border-color 0.12s, background 0.12s;
}

.place-row:hover { border-color: var(--line-strong); }
.place-row.added {
  background: #f5f9ff;
  border-color: #c7daf5;
}

.place-row-info {
  min-width: 0;
  flex: 1;
}

.place-row-title {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.place-row-name {
  font-size: 14px;
  color: var(--ink);
  word-break: keep-all;
}

.place-row-addr {
  margin-top: 3px;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.place-row-action {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
}

.added-mark {
  font-size: 12px;
  font-weight: 700;
  color: var(--accent-ink);
  white-space: nowrap;
}

/* 오른쪽 일차 툴바 & 타임라인 */
.day-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 12px 16px;
  border-bottom: 1px solid var(--line);
  background: var(--bg);
  flex: none;
}

.day-toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.day-toolbar-left h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
}

.dirty-badge {
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--tram-soft);
  color: #8a5a00;
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
}

.day-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.save-emphasis {
  background: var(--accent);
  box-shadow: 0 0 0 2px var(--tram);
}

.timeline-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.timeline-item {
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--card);
  padding: 12px 14px;
  transition: border-color 0.12s;
}

.timeline-item:hover { border-color: var(--line-strong); }
.timeline-ghost { opacity: 0.45; border-style: dashed; border-color: var(--accent); }

.timeline-head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.drag-handle {
  flex: none;
  min-height: 30px;
  width: 26px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--faint);
  font-size: 15px;
  line-height: 1;
  cursor: grab;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.drag-handle:hover {
  background: var(--sidebar-2);
  color: var(--ink);
}

.drag-handle:active { cursor: grabbing; }

.order-num {
  flex: none;
  width: 24px;
  height: 24px;
  margin-top: 3px;
  border-radius: 50%;
  background: var(--navy);
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-variant-numeric: tabular-nums;
}

.timeline-place {
  flex: 1;
  min-width: 0;
  padding-top: 2px;
}

.timeline-place-top {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.timeline-place-name {
  font-size: 15px;
  color: var(--ink);
}

.timeline-place-addr {
  margin-top: 2px;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.timeline-controls {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

.icon-btn {
  min-height: 30px;
  width: 30px;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--card);
  color: var(--ink);
  font-size: 13px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover:not(:disabled) {
  background: var(--sidebar-2);
  border-color: var(--line-strong);
}

.icon-btn.danger-icon { color: var(--muted); }
.icon-btn.danger-icon:hover {
  background: var(--danger-soft);
  border-color: #fecaca;
  color: var(--danger);
}

.timeline-fields {
  display: grid;
  grid-template-columns: 140px minmax(0, 1fr);
  gap: 10px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}

.field-time,
.field-note {
  display: grid;
  gap: 4px;
}

.field-time label,
.field-note label {
  font-size: 11px;
  font-weight: 700;
  color: var(--muted);
}

.field-time input,
.field-note input {
  min-height: 36px;
  padding: 6px 10px;
  font-size: 14px;
}

.field-time input { font-variant-numeric: tabular-nums; }

@media (max-width: 1100px) {
  .workbench-v2 {
    grid-template-columns: 1fr;
    height: auto;
    min-height: 0;
  }

  .work-panel {
    max-height: 620px;
  }
}

@media (max-width: 640px) {
  .timeline-fields {
    grid-template-columns: 1fr;
  }
}
</style>
