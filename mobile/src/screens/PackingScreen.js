import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../Text';
import { useGuide } from '../GuideContext';
import { StackPage } from '../components/StackPage';
import { TicketCard } from '../components/TicketCard';
import { HeadlineHeader } from '../components/HeadlineHeader';
import { SuitcaseArt } from '../components/headerArt';
import { api } from '../api';
import { colors, packingMeta, radius, space, TOUCH, type } from '../theme';
import { ActionBar, Button, Chip, EmptyState, Icon } from '../ui';
import { confirm } from '../confirm';
import { useToast } from '../Toast';

/** 해외여행 기본 준비물 — 이미 있는 이름은 건너뛰고 추가한다 */
const TEMPLATE = [
  ['DOCS', '여권'],
  ['DOCS', '항공권·e티켓'],
  ['DOCS', '여행자 보험 증서'],
  ['DOCS', '숙소·티켓 바우처'],
  ['DOCS', '신용·체크카드'],
  ['DOCS', '현금(현지 통화)'],
  ['GEAR', '휴대폰 충전기'],
  ['GEAR', '멀티 어댑터'],
  ['GEAR', '보조배터리'],
  ['GEAR', '이어폰'],
  ['CLOTHES', '속옷·양말'],
  ['CLOTHES', '편한 신발'],
  ['CLOTHES', '겉옷'],
  ['CLOTHES', '잠옷'],
  ['TOILETRY', '칫솔·치약'],
  ['TOILETRY', '화장품'],
  ['TOILETRY', '선크림'],
  ['MEDICINE', '상비약'],
  ['MEDICINE', '개인 처방약'],
  ['OTHER', '접이식 우산'],
  ['OTHER', '캐리어 자물쇠']
];

export default function PackingScreen() {
  const toast = useToast();
  const { trip, trips, tripId, packing, loading, selectTrip, setPackingForTrip } = useGuide();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('DOCS');
  const [openOnly, setOpenOnly] = useState(false);
  const [manage, setManage] = useState(false);
  const [collapsed, setCollapsed] = useState({});
  const [filling, setFilling] = useState(false);

  const packedCount = packing.filter((item) => item.packed).length;
  const total = packing.length;
  const percent = total ? Math.round((packedCount / total) * 100) : 0;
  const allDone = total > 0 && packedCount === total;
  const headline = !total ? '짐 목록을\n만들어 보세요' : allDone ? '준비를\n마쳤어요' : `${total}개 중 ${packedCount}개를\n챙겼어요`;

  const groups = useMemo(
    () =>
      Object.entries(packingMeta)
        .map(([id, meta]) => {
          const rows = packing
            .filter((item) => item.category === id && (!openOnly || !item.packed))
            .sort((a, b) => Number(a.packed) - Number(b.packed) || (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
          return { id, meta, rows, done: packing.filter((i) => i.category === id && i.packed).length, count: packing.filter((i) => i.category === id).length };
        })
        .filter((g) => g.rows.length),
    [packing, openOnly]
  );

  async function toggle(item) {
    const next = { ...item, packed: !item.packed };
    setPackingForTrip(packing.map((row) => (row.id === item.id ? next : row)));
    try {
      await api.updatePacking(item.id, next);
    } catch {
      /* 오프라인: 화면에는 먼저 반영 */
    }
  }

  async function changeQty(item, delta) {
    const quantity = Math.max(1, (item.quantity || 1) + delta);
    if (quantity === (item.quantity || 1)) return;
    const next = { ...item, quantity };
    setPackingForTrip(packing.map((row) => (row.id === item.id ? next : row)));
    try {
      await api.updatePacking(item.id, next);
    } catch {
      /* 오프라인 */
    }
  }

  const [adding, setAdding] = useState(false);
  const scrollRef = useRef(null);
  const openAdd = () => {
    setAdding(true);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  async function add() {
    const n = name.trim();
    if (!n || !trip) return;
    try {
      const created = await api.createPacking({
        tripId: trip.id,
        name: n,
        category,
        quantity: 1,
        note: '',
        packed: false,
        sortOrder: packing.length
      });
      setPackingForTrip([...packing, created]);
      setName('');
      toast.show('준비물을 추가했어요');
    } catch (error) {
      Alert.alert('저장 실패', error.message);
    }
  }

  function confirmRemove(item) {
    confirm(`'${item.name}' 삭제`, '목록에서 지울까요?', async () => {
      setPackingForTrip(packing.filter((row) => row.id !== item.id));
      try {
        await api.deletePacking(item.id);
      } catch {
        /* 오프라인 */
      }
    });
  }

  async function fillTemplate() {
    if (!trip || filling) return;
    const have = new Set(packing.map((p) => p.name.trim()));
    const missing = TEMPLATE.filter(([, n]) => !have.has(n));
    if (!missing.length) {
      Alert.alert('이미 모두 들어 있어요', '기본 준비물이 전부 목록에 있습니다.');
      return;
    }
    setFilling(true);
    try {
      const created = [];
      for (const [cat, n] of missing) {
        const row = await api.createPacking({
          tripId: trip.id,
          name: n,
          category: cat,
          quantity: 1,
          note: '',
          packed: false,
          sortOrder: packing.length + created.length
        });
        created.push(row);
      }
      setPackingForTrip([...packing, ...created]);
    } catch (error) {
      Alert.alert('추가 실패', error.message);
    } finally {
      setFilling(false);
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
      scrollRef={scrollRef}
      footer={
        <ActionBar addLabel="준비물 추가" onAdd={adding ? undefined : openAdd}>
          {adding ? <Button label="입력 닫기" icon="close" variant="text" onPress={() => setAdding(false)} /> : null}
        </ActionBar>
      }
    >
      <HeadlineHeader headline={headline} trip={trip}>
        <SuitcaseArt />
      </HeadlineHeader>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>

      <View style={styles.filters}>
        <Chip label="전체" selected={!openOnly} onPress={() => setOpenOnly(false)} />
        <Chip label={`남은 것 ${Math.max(total - packedCount, 0)}`} selected={openOnly} onPress={() => setOpenOnly(true)} />
        <View style={styles.flex1} />
        <Button label={manage ? '완료' : '정리'} icon="options-outline" variant={manage ? 'secondary' : 'text'} onPress={() => setManage((v) => !v)} />
      </View>

      {adding ? (
        <View style={styles.addBox}>
          <View style={styles.addRow}>
            <TextInput
              style={styles.addInput}
              value={name}
              onChangeText={setName}
              placeholder="챙길 물건 추가"
              placeholderTextColor={colors.sub}
              onSubmitEditing={add}
              returnKeyType="done"
              accessibilityLabel="챙길 물건"
              autoFocus
            />
            <Pressable onPress={add} style={[styles.addBtn, !name.trim() && styles.disabled]} disabled={!name.trim()} accessibilityRole="button" accessibilityLabel="입력한 물건 넣기">
              <Icon name="add" size={22} color={colors.onAccent} />
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cats}>
            {Object.entries(packingMeta).map(([id, meta]) => (
              <Chip key={id} label={meta.label} icon={`${meta.icon}-outline`} selected={id === category} onPress={() => setCategory(id)} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {!total ? (
        <EmptyState
          message={`기본 준비물 ${TEMPLATE.length}개를 한 번에 채울 수 있어요.`}
          actionLabel={filling ? '채우는 중…' : '기본 준비물 채우기'}
          onAction={fillTemplate}
        />
      ) : null}

      {groups.map(({ id, meta, rows, done, count }) => {
        // 다 챙긴 분류는 처음부터 접어 두고, 눌러서 다시 펼 수 있다
        const closed = collapsed[id] ?? (count > 0 && done === count && !openOnly);
        return (
          <TicketCard
            key={id}
            top={
              <Pressable style={styles.groupHead} onPress={() => setCollapsed((c) => ({ ...c, [id]: !closed }))} accessibilityRole="button" accessibilityState={{ expanded: !closed }}>
                <Icon name={`${meta.icon}-outline`} size={18} color={colors.sub} />
                <Text style={styles.groupTitle}>{meta.label}</Text>
                <Text style={[styles.groupCount, done === count && styles.groupCountDone]}>
                  {done}/{count}
                </Text>
                <Icon name={closed ? 'chevron-down' : 'chevron-up'} size={18} color={colors.sub} />
              </Pressable>
            }
            bottom={
              closed ? null : rows.map((item) => (
                  <View key={item.id} style={styles.row}>
                    <Pressable
                      style={({ pressed }) => [styles.rowMain, pressed && styles.rowPressed]}
                      onPress={() => (manage ? null : toggle(item))}
                      onLongPress={() => confirmRemove(item)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: !!item.packed }}
                      accessibilityLabel={item.name}
                    >
                      <View style={[styles.check, item.packed && styles.checkOn]}>
                        {item.packed ? <Icon name="checkmark" size={16} color={colors.onAccent} /> : null}
                      </View>
                      <Text style={[styles.itemName, item.packed && styles.itemDone]} numberOfLines={2}>
                        {item.name}
                      </Text>
                      {!manage && (item.quantity || 1) > 1 ? <Text style={styles.qtyBadge}>×{item.quantity}</Text> : null}
                    </Pressable>
                    {manage ? (
                      <View style={styles.manageRow}>
                        <Pressable onPress={() => changeQty(item, -1)} style={styles.qtyBtn} accessibilityRole="button" accessibilityLabel={`${item.name} 수량 줄이기`}>
                          <Icon name="remove" size={18} color={colors.ink} />
                        </Pressable>
                        <Text style={styles.qty}>{item.quantity || 1}</Text>
                        <Pressable onPress={() => changeQty(item, 1)} style={styles.qtyBtn} accessibilityRole="button" accessibilityLabel={`${item.name} 수량 늘리기`}>
                          <Icon name="add" size={18} color={colors.ink} />
                        </Pressable>
                        <Pressable onPress={() => confirmRemove(item)} style={styles.qtyBtn} accessibilityRole="button" accessibilityLabel={`${item.name} 삭제`}>
                          <Icon name="trash-outline" size={20} color={colors.danger} />
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                ))
            }
          />
        );
      })}

      {total && openOnly && !groups.length ? <Text style={type.body}>모두 챙겼어요.</Text> : null}

      {total ? (
        <Button label={filling ? '채우는 중…' : '빠진 기본 준비물 채우기'} icon="list-outline" variant="text" onPress={fillTemplate} disabled={filling} />
      ) : null}
    </StackPage>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  flex1: { flex: 1 },
  disabled: { opacity: 0.4 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.soft, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.success },
  filters: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  addBox: { gap: space.sm },
  addRow: { flexDirection: 'row', gap: space.sm },
  addInput: { flex: 1, height: 48, paddingHorizontal: space.md, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control, fontSize: 17, color: colors.ink },
  addBtn: { width: 48, height: 48, borderRadius: radius.button, backgroundColor: colors.cobalt, alignItems: 'center', justifyContent: 'center' },
  cats: { gap: space.sm, paddingRight: space.md },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: TOUCH },
  groupTitle: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.ink },
  groupCount: { ...type.caption },
  groupCountDone: { color: colors.success },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm },
  rowPressed: { backgroundColor: colors.soft },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.control, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.success, borderColor: colors.success },
  itemName: { flex: 1, fontSize: 17, color: colors.ink },
  itemDone: { color: colors.sub, textDecorationLine: 'line-through' },
  qtyBadge: { ...type.caption },
  manageRow: { flexDirection: 'row', alignItems: 'center' },
  qtyBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  qty: { minWidth: 18, textAlign: 'center', fontSize: 15, fontWeight: '700', color: colors.ink }
});
