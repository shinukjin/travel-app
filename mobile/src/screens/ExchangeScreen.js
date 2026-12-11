import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLayout } from '../layout';
import { Text, TextInput } from '../Text';
import { useFocusEffect } from '@react-navigation/native';
import { StackPage } from '../components/StackPage';
import { TicketCard } from '../components/TicketCard';
import { HeadlineHeader } from '../components/HeadlineHeader';
import { FanArt } from '../components/headerArt';
import { useGuide } from '../GuideContext';
import { currenciesForTrip, currencyName } from '../countryInfo';
import {
  convertAmount,
  formatAmount,
  formatNumberInput,
  hasRate,
  krwPer,
  loadFxRates,
  parseNumberInput,
  refreshFxRates,
  saveManualRates
} from '../fx';
import { colors, radius, space, type } from '../theme';
import { Button, Chip, Icon } from '../ui';

export default function ExchangeScreen() {
  const { trip } = useGuide();
  const { textScale } = useLayout();
  const [rates, setRates] = useState(null);
  const [fromPick, setFromPick] = useState(null);
  const [amount, setAmount] = useState('10');
  const [loading, setLoading] = useState(true);
  const [stale, setStale] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(false);
  const [inputs, setInputs] = useState({});

  // 안내 문구는 잠깐 보여 준 뒤 저절로 사라지게 한다
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(t);
  }, [notice]);

  /** 여행 국가의 현지 통화 → 원·달러와 함께 보여 줄 통화 목록 */
  const locals = useMemo(() => currenciesForTrip(trip).filter((c) => c !== 'KRW'), [trip]);
  const candidates = useMemo(() => [...new Set(['KRW', ...locals, 'USD'])], [locals]);
  const currencies = rates ? candidates.filter((c) => hasRate(c, rates)) : candidates;
  const missing = rates ? locals.filter((c) => !hasRate(c, rates)) : [];
  const from = currencies.includes(fromPick) ? fromPick : locals.find((c) => currencies.includes(c)) || 'USD';

  /** 화면 진입 시 자동 갱신 — 수동 설정한 환율은 덮어쓰지 않는다 */
  const load = useCallback(async () => {
    const cached = await loadFxRates();
    setRates(cached);
    setLoading(false);
    if (cached.manual && Object.keys(cached.manual).length) return;
    try {
      const fresh = await refreshFxRates();
      setRates(fresh);
      setStale(false);
    } catch {
      setStale(true);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    load();
  }, [load]));

  /** 수동 갱신 버튼 — 수동 설정을 해제하고 최신 환율을 받아온다 */
  const refreshNow = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setNotice('');
    try {
      const fresh = await refreshFxRates();
      setRates(fresh);
      setStale(false);
      setEditing(false);
      setNotice('최신 환율로 갱신했어요');
    } catch {
      setNotice('갱신에 실패했어요. 네트워크를 확인하거나 직접 입력해 보세요');
    } finally {
      setRefreshing(false);
    }
  };

  /** 직접 입력할 수 있는 통화 — 원을 뺀 모든 표시 후보 (환율을 못 가져온 통화 포함) */
  const editable = candidates.filter((c) => c !== 'KRW');

  const openEditor = () => {
    const next = {};
    for (const cur of editable) {
      const krw = krwPer(cur, rates);
      next[cur] = krw ? formatNumberInput(String(Math.round(krw * 100) / 100)) : '';
    }
    setInputs(next);
    setNotice('');
    setEditing(true);
  };

  const saveEditor = async () => {
    try {
      const entries = {};
      for (const [cur, text] of Object.entries(inputs)) if (parseNumberInput(text)) entries[cur] = parseNumberInput(text);
      const saved = await saveManualRates(entries, rates);
      setRates(saved);
      setStale(false);
      setEditing(false);
      setNotice('직접 입력한 환율을 저장했어요');
    } catch (e) {
      setNotice(e.message);
    }
  };

  if (loading || !rates) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const manual = rates.manual && Object.keys(rates.manual).length > 0;
  const results = currencies
    .filter((c) => c !== from)
    .map((to) => ({ to, value: convertAmount(parseNumberInput(amount), from, to, rates) }));

  const status = manual
    ? `직접 입력 · ${rates.updatedAt}`
    : stale
      ? `저장된 환율 사용 중${rates.updatedAt ? ` · 기준 ${rates.updatedAt}` : ''}`
      : rates.updatedAt
        ? `기준 ${rates.updatedAt}`
        : '기본 환율 (갱신 전)';

  // 상단 문장은 지금 계산하는 통화(원이면 현지 통화)의 원화 값
  const per = (c) => {
    const krw = krwPer(c, rates);
    if (!krw) return '';
    return krw >= 100 ? Math.round(krw).toLocaleString() : krw.toFixed(2);
  };
  const base = from !== 'KRW' ? from : currencies.find((c) => c !== 'KRW');
  const headline = base && per(base) ? `1 ${base}는\n${per(base)}원이에요` : '환율을\n확인해 주세요';
  const others = currencies.filter((c) => c !== 'KRW' && c !== base && per(c));

  return (
    <StackPage contentStyle={styles.body}>
      <HeadlineHeader headline={headline} sub={status} trip={trip}>
        <FanArt icons={['card', 'swap-horizontal', 'cash']} />
      </HeadlineHeader>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {missing.length ? (
        <Text style={styles.notice}>
          {missing.map((c) => `${currencyName(c)}(${c})`).join(', ')} 환율은 가져오지 못했어요. 아래 직접 입력으로 넣을 수 있어요.
        </Text>
      ) : null}

      <TicketCard
        bottomTone="stub"
        top={
          <View style={styles.calc}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={styles.rowScroll}>
              {currencies.map((cur) => (
                <Chip key={cur} label={cur} selected={from === cur} onPress={() => setFromPick(cur)} />
              ))}
            </ScrollView>
            <Text style={styles.unitValue}>
              {currencyName(from)} ({from})
            </Text>
            <View style={styles.inputWrap}>
              <TextInput
                style={styles.input}
                value={amount}
                onChangeText={(t) => setAmount(formatNumberInput(t))}
                keyboardType="decimal-pad"
                placeholder="금액"
                placeholderTextColor={colors.sub}
                accessibilityLabel="바꿀 금액"
              />
              {amount ? (
                <Pressable style={styles.clearBtn} onPress={() => setAmount('')} accessibilityRole="button" accessibilityLabel="입력한 금액 지우기">
                  <Icon name="close-circle" size={24} color={colors.sub} />
                </Pressable>
              ) : null}
            </View>
          </View>
        }
        bottom={results.map((row, index) => (
          <View key={row.to} style={[styles.result, index > 0 && styles.resultNext]}>
            <View>
              <Text style={styles.resultLabel}>{row.to}</Text>
              <Text style={styles.resultName}>{currencyName(row.to)}</Text>
            </View>
            <Text style={[styles.resultValue, row.to === 'KRW' && styles.resultMain]} adjustsFontSizeToFit numberOfLines={1}>
              {formatAmount(row.value)}
            </Text>
          </View>
        ))}
      />

      <TicketCard
        top={
          <>
            <Text style={styles.cardTitle}>환율 설정</Text>
            {others.map((c) => (
              <Text key={c} style={styles.rateLine}>{`1 ${c} ≈ ${per(c)}원`}</Text>
            ))}
          </>
        }
        bottom={
          editing ? (
            <View style={styles.editor}>
              {editable.map((cur) => (
                <View key={cur} style={styles.editRow}>
                  <Text style={[styles.editLabel, { width: 72 * textScale }]}>1 {cur} =</Text>
                  <TextInput
                    style={styles.editInput}
                    value={inputs[cur] ?? ''}
                    onChangeText={(t) => setInputs((prev) => ({ ...prev, [cur]: formatNumberInput(t) }))}
                    keyboardType="decimal-pad"
                    placeholder="원"
                    placeholderTextColor={colors.sub}
                  />
                  <Text style={styles.editUnit}>원</Text>
                </View>
              ))}
              <View style={styles.actions}>
                <Button label="취소" variant="text" onPress={() => setEditing(false)} />
                <Button label="저장" onPress={saveEditor} />
              </View>
            </View>
          ) : (
            <View style={styles.actions}>
              <Button label="직접 입력" icon="create-outline" variant="text" onPress={openEditor} />
              <Button label={refreshing ? '갱신 중…' : '지금 갱신'} icon="refresh" variant="secondary" onPress={refreshNow} disabled={refreshing} />
            </View>
          )
        }
      />
    </StackPage>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  notice: { fontSize: 13, fontWeight: '600', color: colors.cobalt, lineHeight: 19 },
  calc: { gap: space.sm },
  rowScroll: { flexGrow: 0 },
  row: { gap: space.sm },
  unitValue: { fontSize: 15, fontWeight: '700', color: colors.cobalt },
  inputWrap: { justifyContent: 'center' },
  input: { fontSize: 26, fontWeight: '700', textAlign: 'right', color: colors.ink, paddingVertical: space.md, paddingLeft: 56, paddingRight: space.md, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control, fontVariant: ['tabular-nums'] },
  clearBtn: { position: 'absolute', left: space.xs, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  result: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md, minHeight: 60, paddingVertical: space.sm },
  resultNext: { borderTopWidth: 1, borderTopColor: colors.hair },
  resultLabel: { ...type.section },
  resultName: { ...type.caption, fontWeight: '400' },
  resultValue: { flexShrink: 1, fontSize: 26, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  resultMain: { ...type.big },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  rateLine: { ...type.meta, color: colors.ink, fontWeight: '600', fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm },
  editor: { gap: space.sm },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  editLabel: { fontSize: 15, fontWeight: '700', color: colors.ink },
  editInput: { flex: 1, minHeight: 48, fontSize: 17, fontWeight: '700', color: colors.ink, textAlign: 'right', paddingHorizontal: space.md, borderRadius: radius.input, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.control },
  editUnit: { fontSize: 15, color: colors.sub }
});
