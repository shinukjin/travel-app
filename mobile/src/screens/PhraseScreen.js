import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../Text';
import * as Speech from 'expo-speech';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGuide } from '../GuideContext';
import { StackPage } from '../components/StackPage';
import { PhraseHeader } from '../components/phrase/PhraseHeader';
import { api } from '../api';
import { confirm } from '../confirm';
import * as translator from '../translateDevice';
import { translateLanguage } from '../translation';
import { SPEECH_LOCALES, localeForTrip, localeLabel } from '../countryInfo';
import { EmptyCard, TicketCard } from '../components/TicketCard';
import { colors, radius, space, TOUCH, type } from '../theme';
import { ActionBar, Button, Chip, Empty, Field, Icon } from '../ui';
import { useToast } from '../Toast';

/** 여행 국가의 음성/언어 코드 (입력 생략용) — 어느 나라든 countryInfo 표로 찾는다 */
function guessLocale(trip, phrases) {
  return localeForTrip(trip) || phrases[phrases.length - 1]?.locale || '';
}

const TRANSLATE_HELP = '처음에는 언어팩을 내려받아야 해서 인터넷이 필요해요. 현지어를 직접 적어도 됩니다.';

export default function PhraseScreen() {
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { trip, trips, tripId, phrases, loading, selectTrip, refresh } = useGuide();
  const [query, setQuery] = useState('');
  const [situationFilter, setSituationFilter] = useState('ALL');
  const [slow, setSlow] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const [showing, setShowing] = useState(null);
  const [composing, setComposing] = useState(false);
  const scrollRef = useRef(null);
  // 입력 폼은 목록 위에 있으므로 열 때 맨 위로 올린다
  const openComposer = () => {
    setComposing(true);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  const [situation, setSituation] = useState('');
  const [ko, setKo] = useState('');
  const [localText, setLocalText] = useState('');
  const [locale, setLocale] = useState('');
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);

  const [localeOpen, setLocaleOpen] = useState(false);

  const defaultLocale = guessLocale(trip, phrases);
  // 직접 고른 언어가 없으면 여행 국가 기준 언어
  const effectiveLocale = locale || defaultLocale;

  useEffect(() => {
    setSituationFilter('ALL');
    setQuery('');
  }, [tripId]);

  useEffect(() => () => Speech.stop(), []);

  const situations = useMemo(() => [...new Set(phrases.map((p) => p.situation).filter(Boolean))], [phrases]);

  // 지워서 사라진 상황이 골라져 있으면 전체를 보여 준다
  const activeSituation = situations.includes(situationFilter) ? situationFilter : 'ALL';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return phrases.filter((p) => {
      if (activeSituation !== 'ALL' && p.situation !== activeSituation) return false;
      if (!q) return true;
      return [p.situation, p.ko, p.localText].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [phrases, query, activeSituation]);

  function speak(phrase) {
    if (speakingId === phrase.id) {
      Speech.stop();
      setSpeakingId(null);
      return;
    }
    Speech.stop();
    setSpeakingId(phrase.id);
    const done = () => setSpeakingId((cur) => (cur === phrase.id ? null : cur));
    Speech.speak(phrase.localText, {
      language: phrase.locale,
      rate: slow ? 0.65 : 0.9,
      onDone: done,
      onStopped: done,
      onError: done
    });
  }

  const removePhrase = (phrase) =>
    confirm('문장 삭제', `'${phrase.ko}' 문장을 지울까요? 되돌릴 수 없어요.`, async () => {
      if (speakingId === phrase.id) {
        Speech.stop();
        setSpeakingId(null);
      }
      try {
        await api.deletePhrase(phrase.id);
        await refresh();
        toast.show('문장을 삭제했어요');
      } catch (error) {
        Alert.alert('삭제하지 못했어요', error.message);
      }
    });

  async function translateKorean(text) {
    const target = translateLanguage(effectiveLocale);
    if (!target) throw new Error('번역할 수 없는 언어');
    return translator.translate(text, target);
  }

  async function fillTranslation() {
    if (!ko.trim()) {
      Alert.alert('한국어를 먼저 입력해 주세요.');
      return;
    }
    if (!effectiveLocale) {
      Alert.alert('음성 언어를 선택해 주세요.', '번역할 언어를 목록에서 골라 주세요.');
      return;
    }
    setTranslating(true);
    try {
      setLocalText(await translateKorean(ko.trim()));
    } catch {
      Alert.alert('번역하지 못했어요', TRANSLATE_HELP);
    } finally {
      setTranslating(false);
    }
  }

  async function addPhrase() {
    if (!trip) {
      Alert.alert('여행을 먼저 만드세요.', '더보기 → 여행 관리·설정에서 새 여행을 추가할 수 있습니다.');
      return;
    }
    const s = situation.trim();
    const k = ko.trim();
    let l = localText.trim();
    const loc = effectiveLocale;
    if (!s || !k || (!l && !translator.supported)) {
      Alert.alert(translator.supported ? '상황과 한국어를 입력해 주세요.' : '상황, 한국어, 현지어를 입력해 주세요.');
      return;
    }
    if (!loc) {
      Alert.alert('음성 언어를 선택해 주세요.', '문장을 들려줄 언어를 목록에서 골라 주세요.');
      return;
    }
    setSaving(true);
    // 현지어를 비워 두면 번역해서 저장한다
    if (!l) {
      try {
        l = await translateKorean(k);
      } catch {
        Alert.alert('번역하지 못했어요', TRANSLATE_HELP);
        setSaving(false);
        return;
      }
    }
    try {
      await api.createPhrase({ tripId: trip.id, situation: s, ko: k, localText: l, locale: loc });
      setSituation('');
      setKo('');
      setLocalText('');
      setComposing(false);
      await refresh();
      toast.show(localText.trim() ? '문장을 저장했어요' : `번역해서 저장했어요: ${l}`);
    } catch (error) {
      Alert.alert('저장 실패', error.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <StackPage
      contentStyle={styles.body}
      back={false}
      scrollRef={scrollRef}
      footer={composing ? null : <ActionBar addLabel="문장 추가" onAdd={openComposer} />}
    >
      <PhraseHeader trip={trip} count={phrases.length} />

      {composing ? (
        <View style={styles.compose}>
          <Text style={styles.composeTitle}>문장 추가</Text>
          <Field label="상황" value={situation} onChangeText={setSituation} placeholder="예: 택시 타기" />
          <Field label="한국어" value={ko} onChangeText={setKo} placeholder="말하고 싶은 내용" />
          {translator.supported ? (
            <>
              <Button label={translating ? '번역 중…' : 'Google로 번역'} icon="language-outline" variant="secondary" onPress={fillTranslation} disabled={translating || saving} />
              <Text style={type.caption}>현지어를 비워 두고 저장해도 번역돼요. 언어마다 처음 한 번은 언어팩(약 30MB)을 내려받아요.</Text>
            </>
          ) : null}
          <Field label="현지어" value={localText} onChangeText={setLocalText} placeholder="현지 표현" />
          {translator.supported ? <Text style={type.caption}>powered by Google Translate</Text> : null}
          {/* 음성 언어 — 코드를 입력하지 않고 목록에서 고른다 (기본은 여행 국가 기준) */}
          <View style={styles.localeBox}>
            <Text style={styles.localeLabel}>음성 언어</Text>
            <Pressable
              onPress={() => setLocaleOpen((open) => !open)}
              style={styles.select}
              accessibilityRole="button"
              accessibilityState={{ expanded: localeOpen }}
              accessibilityLabel="음성 언어 선택"
            >
              <Text style={[styles.selectText, !effectiveLocale && styles.selectPlaceholder]} numberOfLines={1}>
                {effectiveLocale ? `${localeLabel(effectiveLocale)} · ${effectiveLocale}` : '언어를 선택하세요'}
              </Text>
              <Icon name={localeOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} />
            </Pressable>
            {localeOpen ? (
              <ScrollView style={styles.options} nestedScrollEnabled showsVerticalScrollIndicator>
                {SPEECH_LOCALES.map((option) => {
                  const on = option.id === effectiveLocale;
                  return (
                    <Pressable
                      key={option.id}
                      onPress={() => {
                        setLocale(option.id);
                        setLocaleOpen(false);
                      }}
                      style={({ pressed }) => [styles.option, on && styles.optionOn, pressed && styles.pressed]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                    >
                      <Text style={[styles.optionText, on && styles.optionTextOn]}>{option.label}</Text>
                      <Text style={styles.optionCode}>{option.id}</Text>
                      {on ? <Icon name="checkmark" size={16} color={colors.accent} /> : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
            {defaultLocale && effectiveLocale === defaultLocale ? (
              <Text style={type.meta}>여행 국가에 맞춰 자동으로 골랐어요. 다른 언어는 눌러서 바꿀 수 있어요.</Text>
            ) : null}
          </View>
          <View style={styles.composeActions}>
            <Button label="취소" variant="ghost" onPress={() => setComposing(false)} />
            <View style={styles.flex1}>
              <Button label={saving ? '저장 중…' : '저장'} onPress={addPhrase} disabled={saving || translating || !trip} />
            </View>
          </View>
        </View>
      ) : null}

      {phrases.length ? (
        <>
          <View style={styles.searchRow}>
            <View style={styles.search}>
              <Icon name="search" size={18} color={colors.sub} />
              <TextInput
                style={styles.searchInput}
                value={query}
                onChangeText={setQuery}
                placeholder="상황·한국어·현지어 검색"
                placeholderTextColor={colors.sub}
                returnKeyType="search"
              />
              {query ? (
                <Pressable onPress={() => setQuery('')} style={styles.clear} accessibilityRole="button" accessibilityLabel="검색어 지우기">
                  <Icon name="close-circle" size={18} color={colors.sub} />
                </Pressable>
              ) : null}
            </View>
            <Pressable
              onPress={() => setSlow((v) => !v)}
              style={[styles.slow, slow && styles.slowOn]}
              accessibilityRole="switch"
              accessibilityState={{ checked: slow }}
              accessibilityLabel="천천히 읽기"
            >
              <Icon name="speedometer-outline" size={16} color={slow ? colors.onAccent : colors.ink} />
              <Text style={[styles.slowText, slow && styles.slowTextOn]}>천천히</Text>
            </Pressable>
          </View>

          {situations.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chips}>
              {['ALL', ...situations].map((s) => (
                <Chip key={s} label={s === 'ALL' ? '전체' : s} selected={s === activeSituation} onPress={() => setSituationFilter(s)} />
              ))}
            </ScrollView>
          ) : null}

          {filtered.length ? (
            filtered.map((phrase) => {
              const on = speakingId === phrase.id;
              return (
                <TicketCard
                  key={phrase.id}
                  bottomTone="stub"
                  top={
                    <View style={styles.cardTop}>
                      <View style={styles.cardText}>
                        <Text style={styles.situation}>{phrase.situation}</Text>
                        <Text style={styles.local}>{phrase.localText}</Text>
                        <Text style={type.meta}>{phrase.ko}</Text>
                      </View>
                      <Pressable
                        onPress={() => removePhrase(phrase)}
                        style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
                        accessibilityRole="button"
                        accessibilityLabel={`${phrase.ko} 삭제`}
                      >
                        <Icon name="trash-outline" size={20} color={colors.sub} />
                      </Pressable>
                    </View>
                  }
                  bottom={
                    <View style={styles.cardActions}>
                      <View style={styles.flex1}>
                        <Button
                          label={on ? '중지' : '들려주기'}
                          icon={on ? 'stop-circle' : 'volume-high'}
                          variant="text"
                          onPress={() => speak(phrase)}
                          accessibilityLabel={on ? '재생 중지' : '현지어로 들려주기'}
                        />
                      </View>
                      <View style={styles.flex1}>
                        <Button
                          label="크게 보기"
                          icon="expand-outline"
                          variant="text"
                          onPress={() => setShowing(phrase)}
                          accessibilityLabel="상대에게 크게 보여주기"
                        />
                      </View>
                    </View>
                  }
                />
              );
            })
          ) : (
            <Empty message="조건에 맞는 문장이 없습니다." />
          )}
          {translator.supported ? <Text style={styles.credit}>번역 문장: powered by Google Translate</Text> : null}
        </>
      ) : (
        composing ? null : <EmptyCard icon="chatbubbles-outline" title="아직 문장이 없어요" message="자주 쓸 문장을 적어 두면 소리로 들려줄 수 있어요." />
      )}

      <Modal visible={!!showing} animationType="fade" onRequestClose={() => setShowing(null)}>
        <View style={[styles.full, { paddingTop: Math.max(insets.top, space.lg), paddingBottom: Math.max(insets.bottom, space.lg) }]}>
          <Pressable onPress={() => setShowing(null)} style={styles.fullClose} accessibilityRole="button" accessibilityLabel="닫기">
            <Icon name="close" size={26} color={colors.onAccent} />
          </Pressable>
          <View style={styles.fullBody}>
            <Text style={styles.fullLocal} adjustsFontSizeToFit minimumFontScale={0.6}>
              {showing?.localText}
            </Text>
            <Text style={styles.fullKo}>{showing?.ko}</Text>
          </View>
          <Pressable
            onPress={() => showing && speak(showing)}
            style={styles.fullPlay}
            accessibilityRole="button"
            accessibilityLabel="들려주기"
          >
            <Icon name={showing && speakingId === showing.id ? 'stop-circle' : 'volume-high'} size={24} color={colors.ink} />
            <Text style={styles.fullPlayText}>{showing && speakingId === showing.id ? '중지' : '들려주기'}</Text>
          </Pressable>
        </View>
      </Modal>
    </StackPage>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  flex1: { flex: 1 },
  pressed: { opacity: 0.6 },
  localeBox: { gap: space.sm },
  localeLabel: { ...type.caption },
  select: { flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 52, paddingHorizontal: space.md, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control },
  selectText: { flex: 1, fontSize: 17, color: colors.ink },
  selectPlaceholder: { color: colors.sub },
  options: { maxHeight: 240, borderRadius: radius.input, borderWidth: 1, borderColor: colors.hair },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 48, paddingHorizontal: space.md },
  optionOn: { backgroundColor: colors.soft },
  optionText: { flex: 1, fontSize: 15, color: colors.ink },
  optionTextOn: { color: colors.cobalt, fontWeight: '700' },
  optionCode: { fontSize: 13, color: colors.sub },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.md, height: 52, borderRadius: radius.input, backgroundColor: colors.soft },
  searchInput: { flex: 1, height: 48, fontSize: 17, color: colors.ink, paddingVertical: 0 },
  clear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  slow: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 52, paddingHorizontal: space.md, borderRadius: radius.input, backgroundColor: colors.soft },
  slowOn: { backgroundColor: colors.cobalt },
  slowText: { fontSize: 15, fontWeight: '600', color: colors.ink },
  slowTextOn: { color: colors.onAccent },
  chipScroll: { flexGrow: 0 },
  chips: { gap: space.sm, paddingRight: space.lg },
  credit: { ...type.caption, textAlign: 'center' },
  cardTop: { flexDirection: 'row', gap: space.sm },
  cardText: { flex: 1, gap: space.xs },
  // 카드 안쪽 여백만큼 당겨 아이콘을 모서리에 붙인다
  remove: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', marginTop: -space.sm, marginRight: -space.md },
  situation: { fontSize: 13, fontWeight: '700', color: colors.cobalt },
  cardActions: { flexDirection: 'row', gap: space.sm },
  local: { ...type.section },
  compose: { gap: space.md, padding: space.lg, borderRadius: radius.sheet, backgroundColor: colors.soft },
  composeTitle: { ...type.section },
  composeActions: { flexDirection: 'row', gap: space.sm },
  full: { flex: 1, backgroundColor: colors.cobalt, paddingHorizontal: space.xl },
  fullClose: { alignSelf: 'flex-end', width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  fullBody: { flex: 1, justifyContent: 'center', gap: space.xl },
  fullLocal: { ...type.showcase, color: colors.onAccent, textAlign: 'center' },
  fullKo: { fontSize: 20, color: colors.onAccent, textAlign: 'center' },
  fullPlay: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 56, borderRadius: radius.button, backgroundColor: colors.ticket },
  fullPlayText: { fontSize: 17, fontWeight: '700', color: colors.ink }
});
