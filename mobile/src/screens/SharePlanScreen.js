import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Switch, View } from 'react-native';
import { Text, TextInput } from '../Text';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useGuide } from '../GuideContext';
import { api } from '../api';
import { buildShareLink, expiryText, parseShareToken } from '../shareLink';
import { StackPage } from '../components/StackPage';
import {
  buildPortablePlan,
  extractPortablePlan,
  importPortablePlan,
  planSummary,
  wrapPortableText
} from '../planTransfer';
import { DEFAULT_SHARE_OPTIONS, buildPlanText, copyPlanText, sharePlanText } from '../sharePlan';
import { colors, formatRange, radius, space, type } from '../theme';
import { Button, Icon, SegmentSwitch, TripLabel } from '../ui';

const MODES = [
  { id: 'export', label: '보내기' },
  { id: 'import', label: '받기' }
];

function ToggleRow({ label, hint, value, onChange, last }) {
  return (
    <Pressable onPress={() => onChange(!value)} style={[styles.toggle, !last && styles.toggleLine]} accessibilityRole="switch" accessibilityState={{ checked: value }}>
      <View style={styles.flex1}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {hint ? <Text style={styles.toggleHint}>{hint}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.control, true: colors.cobalt }}
        thumbColor={colors.onAccent}
        activeThumbColor={colors.onAccent}
        ios_backgroundColor={colors.control}
      />
    </Pressable>
  );
}

function Stat({ label, value }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function SharePlanScreen() {
  const { trip, trips, tripId, data, loading, offline, selectTrip, refresh } = useGuide();
  const [mode, setMode] = useState('export');
  const [options, setOptions] = useState(DEFAULT_SHARE_OPTIONS);
  const [sharing, setSharing] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [importRaw, setImportRaw] = useState('');
  const [importing, setImporting] = useState(false);
  const navigation = useNavigation();
  // 링크로 공유
  const [linkBusy, setLinkBusy] = useState(false);
  const [links, setLinks] = useState([]);
  const [linkNotice, setLinkNotice] = useState('');
  // 링크 받기 (붙여넣기)
  const [linkInput, setLinkInput] = useState('');

  const loadLinks = useCallback(async () => {
    try {
      const rows = await api.mySharedPlans();
      setLinks((rows || []).filter((r) => new Date(r.expires_at) > new Date()));
    } catch {
      setLinks([]); // 서버 설정(0007 SQL)이 아직 없거나 오프라인이면 목록만 숨긴다
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLinks();
    }, [loadLinks])
  );

  async function onShareLink() {
    if (!trip || !portable) return;
    setLinkBusy(true);
    setLinkNotice('');
    try {
      const row = await api.createSharedPlan({ title: trip.title, payload: portable });
      const link = buildShareLink(row.token);
      const message = `${trip.title} 일정을 보냈어요.\n앱에서 아래 링크를 열면 원하는 부분만 골라 가져올 수 있어요.\n${link}\n(${expiryText(row.expires_at)} 열 수 있어요)`;
      await sharePlanText(trip.title, message);
      loadLinks();
    } catch (e) {
      setLinkNotice(e.message?.includes('shared_plans') ? '링크 공유를 아직 쓸 수 없어요. 아래의 글·코드 공유를 써 주세요.' : e.message || '링크를 만들지 못했어요. 인터넷 연결을 확인해 주세요.');
    } finally {
      setLinkBusy(false);
    }
  }

  function removeLink(row) {
    Alert.alert('링크 삭제', '삭제하면 이 링크로는 더 이상 열 수 없어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteSharedPlan(row.id);
            loadLinks();
          } catch {
            Alert.alert('삭제하지 못했어요', '인터넷 연결을 확인해 주세요.');
          }
        }
      }
    ]);
  }

  function openLink() {
    const token = parseShareToken(linkInput);
    if (!token) {
      Alert.alert('링크를 확인해 주세요', 'honeymoon://share/… 로 시작하는 링크를 붙여넣어 주세요.');
      return;
    }
    setLinkInput('');
    navigation.navigate('공유 가져오기', { token });
  }

  const days = trip ? data.schedules[trip.id] || [] : [];
  const vouchers = trip ? data.vouchers[trip.id] || [] : [];
  const phrases = trip ? data.phrases[trip.id] || [] : [];
  const packing = trip ? data.packing[trip.id] || [] : [];
  const stopCount = days.reduce((sum, d) => sum + (d.items?.length || 0), 0);

  const portable = useMemo(() => (trip ? buildPortablePlan(trip, days, vouchers, phrases, packing, options) : null), [trip, days, vouchers, phrases, packing, options]);
  const importPreview = useMemo(() => extractPortablePlan(importRaw), [importRaw]);
  const readablePreview = useMemo(() => (trip ? buildPlanText(trip, days, vouchers, phrases, packing, options) : ''), [trip, days, vouchers, phrases, packing, options]);
  const codePreview = useMemo(() => (portable ? wrapPortableText(portable) : ''), [portable]);
  const sharePayload = useMemo(() => [readablePreview, codePreview].filter(Boolean).join('\n\n'), [readablePreview, codePreview]);

  async function onShare() {
    if (!trip || !sharePayload) return;
    setSharing(true);
    try {
      await sharePlanText(trip.title, sharePayload);
    } finally {
      setSharing(false);
    }
  }

  async function onImport() {
    const plan = extractPortablePlan(importRaw);
    if (!plan) {
      Alert.alert('가져오기 실패', '받은 메시지를 처음부터 끝까지 그대로 붙여넣어 주세요.');
      return;
    }
    setImporting(true);
    try {
      const result = await importPortablePlan(plan);
      await refresh();
      selectTrip(result.tripId);
      setImportRaw('');
      setMode('export');
      Alert.alert('가져오기 완료', planSummary(plan));
    } catch (error) {
      Alert.alert('가져오기 실패', error.message || '다시 시도해 주세요.');
    } finally {
      setImporting(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.cobalt} />
      </View>
    );
  }

  return (
    <StackPage title="일정 공유" contentStyle={styles.body}>
      <SegmentSwitch options={MODES} value={mode} onChange={setMode} />

      {mode === 'export' ? (
        <>
          <TripLabel trip={trip} />

          {trip ? (
            <View style={styles.summary}>
              <Text style={styles.summaryTitle} numberOfLines={2}>
                {trip.title}
              </Text>
              <Text style={styles.summaryMeta}>{[trip.destination, formatRange(trip.startDate, trip.endDate)].filter(Boolean).join(' · ')}</Text>
              <View style={styles.stats}>
                <Stat label="일정" value={`${stopCount}곳`} />
                <Stat label="티켓" value={vouchers.length} />
                <Stat label="회화" value={phrases.length} />
                <Stat label="준비물" value={packing.length} />
              </View>
            </View>
          ) : (
            <Text style={type.body}>공유할 여행이 없어요. 더보기 → 여행 관리·설정에서 여행을 먼저 만들어 주세요.</Text>
          )}
          {offline ? <Text style={styles.offline}>오프라인 — 저장된 일정 기준으로 공유해요.</Text> : null}

          {trip ? (
            <>
              <Text style={styles.sectionTitle}>포함할 내용</Text>
              <View style={styles.group}>
                <ToggleRow label="티켓 · 바우처" hint="예약번호 등이 받는 사람에게 보여요" value={options.vouchers} onChange={(vouchers) => setOptions((o) => ({ ...o, vouchers }))} />
                <ToggleRow label="회화" value={options.phrases} onChange={(phrases) => setOptions((o) => ({ ...o, phrases }))} />
                <ToggleRow label="준비물" value={options.packing} onChange={(packing) => setOptions((o) => ({ ...o, packing }))} />
                <ToggleRow label="지도 링크" hint="사람이 읽는 글에만 들어가요" value={options.mapLinks} onChange={(mapLinks) => setOptions((o) => ({ ...o, mapLinks }))} last />
              </View>

              {/* 링크로 공유 — 받는 사람이 앱에서 열어 무엇을, 어떻게 적용할지 고른다 */}
              <Button label={linkBusy ? '링크 만드는 중…' : '링크로 공유'} icon="link-outline" onPress={onShareLink} disabled={linkBusy || !portable} />
              <Text style={styles.linkHint}>받는 사람이 앱에서 링크를 열면 가져올 항목과 적용 방식(새 여행 · 합치기 · 덮어쓰기)을 직접 고를 수 있어요. 14일 뒤 만료돼요.</Text>
              {linkNotice ? <Text style={styles.warn}>{linkNotice}</Text> : null}

              <Text style={styles.sectionTitle}>다른 방법</Text>
              <Button label={sharing ? '공유 중…' : '글 + 코드로 공유'} icon="share-social-outline" variant="secondary" onPress={onShare} disabled={!sharePayload || sharing} />
              <View style={styles.row2}>
                <View style={styles.flex1}>
                  <Button label="글만 복사" icon="document-text-outline" variant="secondary" onPress={() => readablePreview && copyPlanText(readablePreview)} disabled={!readablePreview} />
                </View>
                <View style={styles.flex1}>
                  <Button label="코드만 복사" icon="code-slash-outline" variant="secondary" onPress={() => codePreview && copyPlanText(codePreview)} disabled={!codePreview} />
                </View>
              </View>

              {links.length ? (
                <>
                  <Text style={styles.sectionTitle}>보낸 링크</Text>
                  <View style={styles.group}>
                    {links.map((row, i) => (
                      <View key={row.id} style={[styles.linkRow, i < links.length - 1 && styles.toggleLine]}>
                        <View style={styles.flex1}>
                          <Text style={styles.toggleLabel} numberOfLines={1}>
                            {row.title}
                          </Text>
                          <Text style={styles.toggleHint}>{expiryText(row.expires_at)} 열 수 있어요</Text>
                        </View>
                        <Pressable onPress={() => copyPlanText(buildShareLink(row.token))} style={styles.linkBtn} accessibilityRole="button" accessibilityLabel="링크 복사">
                          <Icon name="copy-outline" size={20} color={colors.ink} />
                        </Pressable>
                        <Pressable onPress={() => removeLink(row)} style={styles.linkBtn} accessibilityRole="button" accessibilityLabel="링크 삭제">
                          <Icon name="trash-outline" size={20} color={colors.danger} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </>
              ) : null}

              <Pressable onPress={() => setShowPreview((v) => !v)} style={styles.previewHead} accessibilityRole="button">
                <Text style={styles.sectionTitle}>미리보기</Text>
                <Icon name={showPreview ? 'chevron-up' : 'chevron-down'} size={18} color={colors.sub} />
              </Pressable>
              {showPreview ? (
                <>
                  <Text style={styles.previewLabel}>읽기용 글</Text>
                  <TextInput style={styles.preview} value={readablePreview || '공유할 일정이 없습니다.'} multiline editable={false} />
                  <Text style={styles.previewLabel}>앱 가져오기 코드</Text>
                  <TextInput style={[styles.preview, styles.code]} value={codePreview || '—'} multiline editable={false} />
                </>
              ) : null}
            </>
          ) : null}
        </>
      ) : (
        <>
          <Text style={styles.sectionTitle}>링크로 받기</Text>
          <Text style={type.meta}>받은 링크를 눌러 앱이 열리면 자동으로 가져오기 화면이 나와요. 링크가 열리지 않으면 아래에 붙여넣어 주세요.</Text>
          <View style={styles.linkInputRow}>
            <TextInput
              style={styles.linkInput}
              value={linkInput}
              onChangeText={setLinkInput}
              placeholder="honeymoon://share/…"
              placeholderTextColor={colors.sub}
              autoCapitalize="none"
              autoCorrect={false}
              onSubmitEditing={openLink}
              returnKeyType="go"
              accessibilityLabel="받은 링크"
            />
            <Button label="열기" onPress={openLink} disabled={!linkInput.trim()} />
          </View>

          <Text style={styles.sectionTitle}>메시지로 받기</Text>
          <Text style={type.meta}>받은 메시지 전체를 아래에 붙여넣으면 일정·티켓·준비물이 새 여행으로 추가돼요.</Text>
          <TextInput
            style={styles.paste}
            value={importRaw}
            onChangeText={setImportRaw}
            multiline
            placeholder="받은 전체 메시지를 붙여넣으세요…"
            placeholderTextColor={colors.sub}
            textAlignVertical="top"
            accessibilityLabel="받은 메시지"
          />
          {importPreview ? (
            <View style={styles.found}>
              <Icon name="checkmark-circle" size={22} color={colors.success} />
              <View style={styles.flex1}>
                <Text style={styles.foundTitle}>여행을 찾았어요</Text>
                <Text style={styles.foundText}>{planSummary(importPreview)}</Text>
              </View>
            </View>
          ) : importRaw.trim() ? (
            <Text style={styles.warn}>아직 인식되지 않았어요. 메시지 전체를 빠짐없이 붙여넣었는지 확인해 주세요.</Text>
          ) : null}
          <Button label={importing ? '가져오는 중…' : '여행으로 가져오기'} icon="download-outline" onPress={onImport} disabled={!importPreview || importing} />
          <Text style={styles.footnote}>서버({offline ? '오프라인' : '온라인'})에 새 여행을 만들어 넣어요. 오프라인이면 이 기기에만 저장돼요.</Text>
        </>
      )}
    </StackPage>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  flex1: { flex: 1 },
  // 요약
  summary: { gap: 4, padding: space.lg, borderRadius: radius.block, backgroundColor: colors.soft },
  summaryTitle: { ...type.section },
  summaryMeta: { ...type.caption },
  stats: { flexDirection: 'row', marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.rail },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 20, fontWeight: '700', color: colors.ink },
  statLabel: { ...type.caption },
  offline: { fontSize: 13, fontWeight: '600', color: colors.cobalt },
  sectionTitle: { ...type.section, marginTop: space.sm },
  group: { borderTopWidth: 1, borderTopColor: colors.hair, borderBottomWidth: 1, borderBottomColor: colors.hair },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm },
  toggleLine: { borderBottomWidth: 1, borderBottomColor: colors.hair },
  toggleLabel: { fontSize: 17, fontWeight: '600', color: colors.ink },
  toggleHint: { ...type.caption, marginTop: 2 },
  linkHint: { ...type.caption },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 60, paddingVertical: space.xs },
  linkBtn: { width: 48, height: 48, borderRadius: radius.input, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  linkInputRow: { flexDirection: 'row', gap: space.sm },
  linkInput: { flex: 1, minHeight: 48, paddingHorizontal: space.md, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control, fontSize: 15, color: colors.ink },
  row2: { flexDirection: 'row', gap: space.sm },
  previewHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  previewLabel: { ...type.caption },
  preview: { minHeight: 120, maxHeight: 220, padding: space.md, borderRadius: radius.input, borderWidth: 1, borderColor: colors.hair, fontSize: 13, lineHeight: 20, color: colors.ink },
  code: { backgroundColor: colors.soft },
  paste: { minHeight: 170, maxHeight: 300, padding: space.md, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control, fontSize: 13, lineHeight: 19, color: colors.ink },
  found: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.block, backgroundColor: colors.soft },
  foundTitle: { fontSize: 15, fontWeight: '700', color: colors.success },
  foundText: { fontSize: 15, color: colors.ink, marginTop: 2 },
  warn: { ...type.caption },
  footnote: { ...type.caption, textAlign: 'center' }
});
