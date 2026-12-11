import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import { Text } from '../Text';
import { useNavigation, useRoute } from '@react-navigation/native';
import { sortTripsForHome, useGuide } from '../GuideContext';
import { StackPage } from '../components/StackPage';
import { api } from '../api';
import { APPLY_MODES, PLAN_KIND, PLAN_PARTS, applyPlan, planCounts, reportText } from '../planTransfer';
import { expiryText } from '../shareLink';
import { countryLabels } from '../countries';
import { colors, formatRange, radius, space, type } from '../theme';
import { Button, Icon } from '../ui';

/** 웹에서는 Alert 버튼이 동작하지 않아 window.confirm 을 쓴다 */
function confirmAction(title, message, onOk, okLabel) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n${message}`)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: '취소', style: 'cancel' },
    { text: okLabel, style: 'destructive', onPress: onOk }
  ]);
}

/** 공유 링크로 받은 계획을 미리 보고, 무엇을 어떻게 적용할지 고른다 */
export default function ImportShareScreen() {
  const navigation = useNavigation();
  const { params } = useRoute();
  const token = params?.token;
  const { trips, trip: currentTrip, refresh, selectTrip } = useGuide();

  const [state, setState] = useState({ status: 'loading', row: null, error: '' });
  const [parts, setParts] = useState({});
  const [mode, setMode] = useState('new');
  const [targetId, setTargetId] = useState(currentTrip?.id ?? null);
  const [applying, setApplying] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    setState({ status: 'loading', row: null, error: '' });
    setResult(null);
    (async () => {
      try {
        const row = await api.getSharedPlan(token);
        if (!active) return;
        if (!row || row.payload?.kind !== PLAN_KIND) {
          setState({ status: 'error', row: null, error: '링크가 만료됐거나 올바르지 않아요. 보낸 사람에게 새 링크를 부탁해 보세요.' });
          return;
        }
        const counts = planCounts(row.payload);
        // 들어 있는 항목은 처음에 모두 선택
        setParts(Object.fromEntries(PLAN_PARTS.map((p) => [p.id, counts[p.id] > 0])));
        setState({ status: 'ready', row, error: '' });
      } catch (e) {
        if (active) setState({ status: 'error', row: null, error: e.message || '링크를 열지 못했어요. 인터넷 연결을 확인해 주세요.' });
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const plan = state.row?.payload;
  const counts = useMemo(() => planCounts(plan), [plan]);
  const orderedTrips = useMemo(() => sortTripsForHome(trips), [trips]);
  const target = trips.find((t) => t.id === targetId);
  const selectedCount = PLAN_PARTS.filter((p) => parts[p.id]).length;
  const canApply = selectedCount > 0 && (mode === 'new' || Boolean(target)) && !applying;

  async function run() {
    setApplying(true);
    try {
      const { tripId, report } = await applyPlan(plan, { parts, mode, targetTripId: mode === 'new' ? null : targetId });
      await refresh();
      selectTrip(tripId);
      setResult({ text: reportText(report) });
    } catch (e) {
      Alert.alert('적용하지 못했어요', e.message || '잠시 뒤 다시 시도해 주세요.');
    } finally {
      setApplying(false);
    }
  }

  function onApply() {
    if (mode === 'replace') {
      const names = PLAN_PARTS.filter((p) => parts[p.id]).map((p) => p.label).join(', ');
      confirmAction(
        '덮어쓸까요?',
        `‘${target?.title}’의 ${names} 기존 내용이 받은 내용으로 교체돼요. 되돌릴 수 없어요.`,
        run,
        '덮어쓰기'
      );
      return;
    }
    run();
  }

  if (state.status === 'loading') {
    return (
      <StackPage title="공유받은 일정" contentStyle={styles.body}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.cobalt} />
          <Text style={styles.muted}>공유받은 일정을 불러오는 중…</Text>
        </View>
      </StackPage>
    );
  }

  if (state.status === 'error') {
    return (
      <StackPage title="공유받은 일정" contentStyle={styles.body}>
        <View style={styles.errorCard}>
          <Icon name="alert-circle-outline" size={28} color={colors.danger} />
          <Text style={styles.errorTitle}>일정을 열 수 없어요</Text>
          <Text style={styles.errorText}>{state.error}</Text>
          <Button label="돌아가기" variant="secondary" onPress={() => navigation.goBack()} />
        </View>
      </StackPage>
    );
  }

  if (result) {
    return (
      <StackPage title="공유받은 일정" contentStyle={styles.body}>
        <View style={styles.doneCard}>
          <Icon name="checkmark-circle" size={32} color={colors.success} />
          <Text style={styles.doneTitle}>적용했어요</Text>
          <Text style={styles.doneText}>{result.text}</Text>
          <Button label="확인" onPress={() => navigation.goBack()} />
        </View>
      </StackPage>
    );
  }

  const summary = [plan.trip.destination || countryLabels(plan.trip.country), formatRange(plan.trip.startDate, plan.trip.endDate)].filter(Boolean).join(' · ');

  return (
    <StackPage title="공유받은 일정" contentStyle={styles.body}>
      <View style={styles.summary}>
        <Text style={styles.summaryTitle} numberOfLines={2}>
          {plan.trip.title}
        </Text>
        <Text style={styles.summaryMeta}>{summary}</Text>
        <Text style={styles.summaryExpire}>{expiryText(state.row.expires_at)} 열 수 있는 링크예요</Text>
      </View>

      <Text style={styles.sectionTitle}>가져올 항목</Text>
      <View style={styles.group}>
        {PLAN_PARTS.map((p, i) => {
          const count = counts[p.id];
          return (
            <Pressable
              key={p.id}
              disabled={!count}
              onPress={() => setParts((cur) => ({ ...cur, [p.id]: !cur[p.id] }))}
              style={[styles.toggle, i < PLAN_PARTS.length - 1 && styles.toggleLine]}
              accessibilityRole="switch"
              accessibilityState={{ checked: Boolean(parts[p.id]), disabled: !count }}
            >
              <View style={styles.flex1}>
                <Text style={[styles.toggleLabel, !count && styles.off]}>{p.label}</Text>
                <Text style={styles.toggleHint}>{count ? `${count}${p.unit}` : '들어 있지 않아요'}</Text>
              </View>
              <Switch
                accessibilityLabel={p.label}
                value={Boolean(parts[p.id])}
                disabled={!count}
                onValueChange={(v) => setParts((cur) => ({ ...cur, [p.id]: v }))}
                trackColor={{ false: colors.control, true: colors.cobalt }}
                thumbColor={colors.onAccent}
                activeThumbColor={colors.onAccent}
                ios_backgroundColor={colors.control}
              />
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>적용 방식</Text>
      <View style={styles.modes}>
        {APPLY_MODES.map((m) => {
          const on = m.id === mode;
          const disabled = m.id !== 'new' && !trips.length;
          return (
            <Pressable
              key={m.id}
              disabled={disabled}
              onPress={() => setMode(m.id)}
              style={[styles.mode, on && styles.modeOn]}
              accessibilityRole="radio"
              accessibilityState={{ selected: on, disabled }}
            >
              <View style={[styles.radio, on && styles.radioOn]}>{on ? <View style={styles.radioDot} /> : null}</View>
              <View style={styles.flex1}>
                <Text style={[styles.modeLabel, on && styles.modeLabelOn, disabled && styles.off]}>{m.label}</Text>
                <Text style={styles.modeHint}>{m.hint}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {mode !== 'new' ? (
        <>
          <Text style={styles.sectionTitle}>적용할 내 여행</Text>
          <View style={styles.group}>
            {orderedTrips.map((t, i) => {
              const on = t.id === targetId;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setTargetId(t.id)}
                  style={[styles.tripRow, i < orderedTrips.length - 1 && styles.toggleLine, on && styles.tripRowOn]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                >
                  <View style={styles.flex1}>
                    <Text style={styles.toggleLabel} numberOfLines={1}>
                      {t.title}
                    </Text>
                    <Text style={styles.toggleHint} numberOfLines={1}>
                      {formatRange(t.startDate, t.endDate)}
                    </Text>
                  </View>
                  {on ? <Icon name="checkmark-circle" size={22} color={colors.cobalt} /> : null}
                </Pressable>
              );
            })}
          </View>
          {mode === 'replace' ? <Text style={styles.warn}>덮어쓰면 선택한 항목의 기존 내용이 사라져요.</Text> : null}
        </>
      ) : null}

      <Pressable
        onPress={onApply}
        disabled={!canApply}
        style={[styles.primary, mode === 'replace' && styles.primaryDanger, !canApply && styles.primaryOff]}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canApply }}
      >
        {applying ? (
          <ActivityIndicator color={colors.cobalt} />
        ) : (
          <Text style={[styles.primaryText, !canApply && styles.primaryTextOff]}>{mode === 'replace' ? '덮어쓰기' : mode === 'merge' ? '합치기' : '새 여행으로 추가'}</Text>
        )}
      </Pressable>
      <Button label="적용하지 않고 닫기" variant="text" onPress={() => navigation.goBack()} />
    </StackPage>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  flex1: { flex: 1 },
  center: { alignItems: 'center', gap: space.md, paddingVertical: space.xxl },
  muted: { ...type.meta },
  /** 고를 수 없는 줄 — 이유 문구는 읽혀야 해서 흐리게 하지 않는다 */
  off: { color: colors.sub },
  summary: { gap: 4, padding: space.lg, borderRadius: radius.block, backgroundColor: colors.soft },
  summaryTitle: { ...type.section },
  summaryMeta: { ...type.caption },
  summaryExpire: { fontSize: 13, fontWeight: '700', color: colors.cobalt, marginTop: space.xs },
  sectionTitle: { ...type.section, marginTop: space.sm },
  group: { borderTopWidth: 1, borderTopColor: colors.hair, borderBottomWidth: 1, borderBottomColor: colors.hair },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm },
  toggleLine: { borderBottomWidth: 1, borderBottomColor: colors.hair },
  toggleLabel: { fontSize: 17, fontWeight: '600', color: colors.ink },
  toggleHint: { ...type.caption, marginTop: 2 },
  modes: { gap: space.sm },
  mode: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, padding: space.md, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control },
  modeOn: { borderColor: colors.cobalt, backgroundColor: colors.soft },
  modeLabel: { fontSize: 17, fontWeight: '600', color: colors.ink },
  modeLabelOn: { color: colors.cobalt },
  modeHint: { ...type.caption, marginTop: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.control, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.cobalt },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.cobalt },
  tripRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm },
  tripRowOn: { backgroundColor: colors.soft },
  warn: { fontSize: 13, fontWeight: '700', color: colors.danger },
  primary: { minHeight: 52, borderRadius: radius.button, backgroundColor: colors.cobalt, alignItems: 'center', justifyContent: 'center', marginTop: space.sm },
  primaryDanger: { backgroundColor: colors.danger },
  primaryOff: { backgroundColor: colors.soft },
  primaryText: { fontSize: 17, fontWeight: '700', color: colors.onAccent },
  primaryTextOff: { color: colors.sub },
  errorCard: { gap: space.md, paddingVertical: space.lg },
  errorTitle: { ...type.section },
  errorText: { ...type.body },
  doneCard: { gap: space.md, paddingVertical: space.lg },
  doneTitle: { ...type.section },
  doneText: { ...type.body }
});
