import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../Text';
import { useGuide } from '../GuideContext';
import { StackPage } from '../components/StackPage';
import { VoucherFiles } from '../components/voucher/VoucherFiles';
import { VoucherHeader } from '../components/voucher/VoucherHeader';
import { confirm } from '../confirm';
import { openPdf, pickPdfs, sharePdf, supported as pdfSupported, voucherFiles } from '../pdfDevice';
import { api } from '../api';
import { copyPlanText } from '../sharePlan';
import { EmptyCard, TicketCard } from '../components/TicketCard';
import { colors, radius, space, TOUCH, type, voucherMeta } from '../theme';
import { ActionBar, Button, Chip, Field, Icon } from '../ui';
import { useToast } from '../Toast';

const TYPES = ['FLIGHT', 'HOTEL', 'TICKET'];

const CLAMP_LINES = 4;

/** 티켓 한 건 — 위에 분류와 제목, 뜯는 선 아래에 창구에서 보여 줄 내용 */
function VoucherRow({ voucher, expanded, onToggle, files, onAttach, onOpen, onShare, onRemove }) {
  const meta = voucherMeta[voucher.type || 'TICKET'] || voucherMeta.TICKET;
  const body = String(voucher.body || '').trim();
  const long = body.length > 90 || body.split('\n').length > CLAMP_LINES;

  return (
    <TicketCard
      top={
        <>
          <View style={styles.kindRow}>
            <Icon name={meta.icon} size={16} color={colors.cobalt} />
            <Text style={styles.kind}>{meta.label}</Text>
          </View>
          <Text style={styles.title} numberOfLines={2}>
            {voucher.title}
          </Text>
        </>
      }
      bottom={
        <>
          {body ? (
            <Text style={styles.bodyText} numberOfLines={expanded || !long ? undefined : CLAMP_LINES} selectable>
              {body}
            </Text>
          ) : files.length ? null : (
            <Text style={type.meta}>내용이 없어요</Text>
          )}
          <VoucherFiles files={files} onOpen={onOpen} onShare={onShare} onRemove={onRemove} />
          <View style={styles.cardActions}>
            {long ? <Button label={expanded ? '접기' : '더 보기'} variant="text" onPress={onToggle} /> : <View />}
            <View style={styles.rightActions}>
              {pdfSupported ? <Button label="PDF 첨부" icon="attach" variant="text" onPress={onAttach} /> : null}
              {body ? (
                <Button
                  label="복사·공유"
                  icon="copy-outline"
                  variant="text"
                  onPress={() => copyPlanText(`${voucher.title}\n${body}`)}
                  accessibilityLabel="내용 복사·공유"
                />
              ) : null}
            </View>
          </View>
        </>
      }
    />
  );
}

/** 분류 고르기 — 일정 화면의 날짜 낱장과 같은 모양 (이름과 개수) */
function KindTabs({ value, counts, onChange }) {
  return (
    <View style={styles.tabs}>
      {['ALL', ...TYPES].map((id) => {
        const on = id === value;
        const label = id === 'ALL' ? '전체' : voucherMeta[id].label;
        return (
          <Pressable
            key={id}
            onPress={() => onChange(id)}
            style={({ pressed }) => [styles.tab, on && styles.tabOn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${label} ${counts[id]}건`}
          >
            <View style={[styles.tabHead, on && styles.tabHeadOn]}>
              <Text style={[styles.tabLabel, on && styles.tabLabelOn]}>{label}</Text>
            </View>
            <View style={[styles.tabBody, on && styles.tabBodyOn]}>
              <Text style={styles.tabCount}>{counts[id]}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function VoucherScreen() {
  const toast = useToast();
  const { trip, trips, tripId, vouchers, loading, selectTrip, refresh } = useGuide();
  const [filter, setFilter] = useState('ALL');
  const [expanded, setExpanded] = useState({});
  const [composing, setComposing] = useState(false);
  const scrollRef = useRef(null);
  // 입력 폼은 목록 위에 있으므로 열 때 맨 위로 올린다
  const openComposer = () => {
    setComposing(true);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('FLIGHT');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  // 저장 전에 고른 PDF 와, 티켓마다 붙어 있는 PDF
  const [picked, setPicked] = useState([]);
  const [files, setFiles] = useState({});
  const reloadFiles = () => voucherFiles.all().then(setFiles);

  useEffect(() => {
    reloadFiles();
  }, []);

  async function choose() {
    try {
      return await pickPdfs();
    } catch (error) {
      Alert.alert('파일을 고르지 못했어요', error.message);
      return [];
    }
  }

  async function attach(voucherId, assets) {
    try {
      for (const asset of assets) await voucherFiles.attach(voucherId, asset);
    } finally {
      await reloadFiles();
    }
  }

  const attachTo = async (voucherId) => {
    const assets = await choose();
    if (!assets.length) return;
    attach(voucherId, assets)
      .then(() => toast.show('PDF를 이 폰에 저장했어요'))
      .catch((error) => Alert.alert('PDF를 붙이지 못했어요', error.message));
  };

  const open = (file) => openPdf(file).catch(() => Alert.alert('PDF를 열 수 없어요', 'PDF 보기 앱이 설치되어 있는지 확인해 주세요.'));
  const share = (file) => sharePdf(file).catch((error) => Alert.alert('공유하지 못했어요', error.message));
  const removeFile = (voucherId, file) =>
    confirm('PDF 삭제', `'${file.name}'을 이 폰에서 지울까요? 되돌릴 수 없어요.`, () => voucherFiles.detach(voucherId, file.id).then(reloadFiles));

  const counts = useMemo(() => {
    const c = { ALL: vouchers.length };
    TYPES.forEach((t) => (c[t] = vouchers.filter((v) => (v.type || 'TICKET') === t).length));
    return c;
  }, [vouchers]);

  const rows = vouchers.filter((v) => filter === 'ALL' || (v.type || 'TICKET') === filter);

  async function addVoucher() {
    if (!trip) {
      Alert.alert('여행을 먼저 만드세요.', '더보기 → 여행 관리·설정에서 새 여행을 추가할 수 있습니다.');
      return;
    }
    const t = title.trim();
    const b = body.trim();
    if (!t || (!b && !picked.length)) {
      Alert.alert('제목과 내용(또는 PDF)을 넣어 주세요.');
      return;
    }
    setSaving(true);
    try {
      const created = await api.createVoucher({ tripId: trip.id, title: t, type: kind, body: b });
      try {
        await attach(created.id, picked);
      } catch (error) {
        Alert.alert('티켓은 저장했어요', `PDF를 붙이지 못했어요. 티켓에서 다시 첨부해 주세요. ${error.message || ''}`);
      }
      setPicked([]);
      setTitle('');
      setBody('');
      setComposing(false);
      await refresh();
      toast.show('티켓을 저장했어요');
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
      footer={composing ? null : <ActionBar addLabel="티켓 추가" onAdd={openComposer} />}
    >
      <VoucherHeader trip={trip} count={vouchers.length} />

      {composing ? (
        <View style={styles.compose}>
          <Text style={type.section}>티켓 추가</Text>
          <View style={styles.typeRow}>
            {TYPES.map((id) => (
              <View key={id} style={styles.flex1}>
                <Chip label={voucherMeta[id].label} icon={`${voucherMeta[id].icon}-outline`} selected={kind === id} onPress={() => setKind(id)} />
              </View>
            ))}
          </View>
          <Field value={title} onChangeText={setTitle} placeholder="제목 (예: 인천 → 도착 도시 KE000)" />
          <Field value={body} onChangeText={setBody} multiline placeholder={'예약번호, 시간, 좌석 등\n예: 예약번호 ABC123, 2/3 11:20 출발'} />
          {pdfSupported ? (
            <>
              <VoucherFiles files={picked} onRemove={(file) => setPicked((list) => list.filter((f) => f.uri !== file.uri))} />
              <Button label="PDF 첨부" icon="attach" variant="secondary" onPress={async () => {
                const assets = await choose();
                setPicked((list) => [...list, ...assets]);
              }} />
              <Text style={type.caption}>PDF는 이 폰에만 저장돼요. 앱을 지우면 함께 사라져요.</Text>
            </>
          ) : null}
          <View style={styles.composeActions}>
            <Button label="취소" variant="text" onPress={() => {
              setPicked([]);
              setComposing(false);
            }} />
            <Button label={saving ? '저장 중…' : '저장'} onPress={addVoucher} disabled={saving || !trip} />
          </View>
        </View>
      ) : null}

      {vouchers.length ? <KindTabs value={filter} counts={counts} onChange={setFilter} /> : null}

      <View style={styles.list}>
        {rows.map((voucher) => (
          <VoucherRow
            key={voucher.id}
            voucher={voucher}
            expanded={!!expanded[voucher.id]}
            onToggle={() => setExpanded((e) => ({ ...e, [voucher.id]: !e[voucher.id] }))}
            files={files[voucher.id] || []}
            onAttach={() => attachTo(voucher.id)}
            onOpen={open}
            onShare={share}
            onRemove={(file) => removeFile(voucher.id, file)}
          />
        ))}
      </View>

      {!composing && !vouchers.length ? (
        <EmptyCard icon="ticket-outline" title="아직 티켓이 없어요" message="예약번호를 적어 두면 인터넷 없이도 볼 수 있어요." />
      ) : null}
    </StackPage>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.lg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  flex1: { flex: 1 },
  list: { gap: space.md },
  tabs: { flexDirection: 'row', gap: space.xs },
  tab: { flex: 1, minHeight: TOUCH, borderRadius: radius.input, borderWidth: 1.5, borderColor: colors.hair, overflow: 'hidden' },
  tabOn: { borderColor: colors.cobalt },
  pressed: { opacity: 0.6 },
  tabHead: { alignItems: 'center', paddingVertical: space.xs, backgroundColor: colors.soft },
  tabHeadOn: { backgroundColor: colors.cobalt },
  tabLabel: { fontSize: 13, fontWeight: '700', color: colors.sub },
  tabLabelOn: { color: colors.onAccent },
  tabBody: { alignItems: 'center', paddingVertical: space.xs },
  tabBodyOn: { backgroundColor: colors.ticketSoft },
  tabCount: { fontSize: 20, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  kindRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  kind: { fontSize: 13, fontWeight: '700', color: colors.cobalt },
  title: { fontSize: 20, fontWeight: '700', color: colors.ink },
  bodyText: { ...type.body },
  rightActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end' },
  cardActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  compose: { gap: space.md, padding: space.lg, borderRadius: radius.sheet, backgroundColor: colors.soft },
  typeRow: { flexDirection: 'row', gap: space.sm },
  composeActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm }
});
