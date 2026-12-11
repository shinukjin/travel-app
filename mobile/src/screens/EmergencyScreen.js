import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../Text';
import { StackPage } from '../components/StackPage';
import { EmptyCard, TicketCard } from '../components/TicketCard';
import { HeadlineHeader } from '../components/HeadlineHeader';
import { KitArt } from '../components/headerArt';
import { useGuide } from '../GuideContext';
import { emergencyNumberFor } from '../countryInfo';
import { storage } from '../storage';
import { colors, radius, space, type } from '../theme';
import { ActionBar, Button, Icon } from '../ui';
import { confirm } from '../confirm';

/** 한국 외교부 영사콜센터 (해외에서 24시간) */
const KOREA_CONSULAR_CALL = '+82-2-3210-0404';

const newId = () => `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

/** 처음 열 때 채워 두는 항목 — 나라마다 달라지는 값은 비워 두어 직접 적게 한다 */
function defaultItems(trip) {
  return [
    { id: newId(), label: '현지 긴급전화', value: emergencyNumberFor(trip) },
    { id: newId(), label: '영사콜센터 (24시간)', value: KOREA_CONSULAR_CALL },
    { id: newId(), label: '현지 한국 대사관·영사관', value: '' },
    { id: newId(), label: '카드 분실 신고', value: '' },
    { id: newId(), label: '여행자 보험 긴급 연락처', value: '' },
    { id: newId(), label: '숙소 연락처', value: '' }
  ];
}

/** 값에서 첫 번째 전화번호만 뽑는다 (숫자 3개 이상). "110 (경찰) / 119" 는 110 */
function dialable(value) {
  const match = String(value || '').match(/\+?\d[\d\- ]*\d/);
  const number = match ? match[0].replace(/[\s-]/g, '') : '';
  return number.replace(/\D/g, '').length >= 3 ? number : '';
}

/** 인터넷 없이도 보이는 긴급 연락처 모음 — 여행마다 이 기기에 저장된다 */
export default function EmergencyScreen() {
  const { trip } = useGuide();
  const [items, setItems] = useState(null);
  // 평소에는 읽기만 — 실수로 번호가 바뀌거나 지워지지 않게 편집을 눌러야 고칠 수 있다
  const [editing, setEditing] = useState(false);
  const itemsRef = useRef(null);
  const tripId = trip?.id;

  useEffect(() => {
    let active = true;
    setItems(null);
    setEditing(false);
    if (!tripId) return undefined;
    (async () => {
      const all = await storage.getEmergency();
      const list = all[tripId] || defaultItems(trip);
      if (!all[tripId]) await storage.setEmergency({ ...all, [tripId]: list });
      if (active) {
        itemsRef.current = list;
        setItems(list);
      }
    })();
    return () => {
      active = false;
    };
  }, [tripId]);

  async function persist(next) {
    itemsRef.current = next;
    setItems(next);
    const all = await storage.getEmergency();
    await storage.setEmergency({ ...all, [tripId]: next });
  }

  const patch = (id, change) => setItems((list) => list.map((it) => (it.id === id ? { ...it, ...change } : it)));
  const saveCurrent = () => persist(items);
  const scrollRef = useRef(null);
  const add = () => {
    persist([...(items || []), { id: newId(), label: '', value: '' }]);
    // 새 항목은 목록 끝에 생기므로 보이게 내린다
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };
  const remove = (item) =>
    confirm('연락처를 삭제할까요?', `${item.label || '항목'} 내용이 사라져요.`, () =>
      persist(itemsRef.current.filter((it) => it.id !== item.id))
    );
  const finish = () => {
    saveCurrent();
    setEditing(false);
  };

  const count = (items || []).filter((item) => item.value).length;
  const header = (
    <HeadlineHeader headline={count ? `연락처 ${count}개를\n담아 뒀어요` : '연락처를\n적어 두세요'} trip={trip}>
      <KitArt />
    </HeadlineHeader>
  );

  if (!trip) {
    return (
      <StackPage contentStyle={styles.body}>
        {header}
        <EmptyCard icon="medkit-outline" title="아직 여행이 없어요" message="여행을 만들면 긴급 연락처를 모아 둘 수 있어요." />
      </StackPage>
    );
  }

  return (
    <StackPage
      contentStyle={styles.body}
      scrollRef={scrollRef}
      footer={
        <ActionBar addLabel="항목 추가" onAdd={editing ? add : undefined}>
          {editing ? (
            <Button label="완료" icon="checkmark" variant="secondary" onPress={finish} />
          ) : (
            <Button label="편집" icon="create-outline" variant="text" onPress={() => setEditing(true)} />
          )}
        </ActionBar>
      }
    >
      {header}
      <Text style={type.meta}>이 기기에만 저장되고 인터넷 없이도 열려요.</Text>

      <View style={styles.list}>
        {(items || []).map((item) => {
          const tel = dialable(item.value);
          const name = item.label || '항목';
          if (editing) {
            return (
              <TicketCard
                key={item.id}
                top={
                  <>
                  <TextInput
                    style={styles.input}
                    value={item.label}
                    onChangeText={(t) => patch(item.id, { label: t })}
                    onBlur={saveCurrent}
                    placeholder="항목 이름"
                    placeholderTextColor={colors.sub}
                    accessibilityLabel={`${name} 이름`}
                  />
                  <TextInput
                    style={styles.input}
                    value={item.value}
                    onChangeText={(t) => patch(item.id, { value: t })}
                    onBlur={saveCurrent}
                    placeholder="번호나 내용"
                    placeholderTextColor={colors.sub}
                    multiline
                    accessibilityLabel={`${name} 번호`}
                  />
                  </>
                }
                bottom={<Button label="삭제" icon="trash-outline" variant="danger" onPress={() => remove(item)} accessibilityLabel={`${name} 삭제`} />}
              />
            );
          }
          return (
            <TicketCard
              key={item.id}
              bottomTone="stub"
              top={
                <>
                  <Text style={type.meta}>{name}</Text>
                  {item.value ? (
                    <Text style={styles.value} selectable>
                      {item.value}
                    </Text>
                  ) : (
                    <Text style={type.caption}>아직 적지 않았어요</Text>
                  )}
                </>
              }
              bottom={
                tel ? (
                  <Pressable
                    onPress={() => Linking.openURL(`tel:${tel}`)}
                    style={({ pressed }) => [styles.call, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel={`${name} 전화 걸기`}
                  >
                    <Icon name="call" size={20} color={colors.onAccent} />
                    <Text style={styles.callText}>전화 걸기</Text>
                  </Pressable>
                ) : null
              }
            />
          );
        })}
      </View>

    </StackPage>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  list: { gap: space.md },
  pressed: { opacity: 0.6 },
  value: { fontSize: 20, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  call: { flexDirection: 'row', gap: space.sm, minHeight: 52, borderRadius: radius.button, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  callText: { fontSize: 17, fontWeight: '700', color: colors.onAccent },
  input: { minHeight: 48, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control, fontSize: 17, color: colors.ink }
});
