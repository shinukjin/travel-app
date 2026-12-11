import { Pressable, StyleSheet, View } from 'react-native';
import { useLayout } from '../../layout';
import { Text, TextInput } from '../../Text';
import { colors, formatDay, radius, space, TOUCH, type } from '../../theme';
import { Button, Icon } from '../../ui';
import { formatTimeInput, validTime } from './useScheduleDraft';

/** 편집 모드 — 줄 모양은 평소 타임라인과 같고, 순서 바꾸기·빼기가 붙는다 */
export function ScheduleEditor({ controller }) {
  const { textScale } = useLayout();
  const { day, draft, dirty, saving, notesOpen, cancel, save, patch, move, remove, openNote, openPicker, sortByTime } = controller;
  if (!day) return null;

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View style={styles.head}>
          <View style={styles.flex1}>
            <Text style={type.title}>일정 편집</Text>
            <Text style={type.meta}>{`${formatDay(day.date)}, ${draft.length}곳`}</Text>
          </View>
          <Button label="취소" variant="text" onPress={cancel} />
          <Button label={saving ? '저장 중…' : '저장'} onPress={save} disabled={saving || !dirty} />
        </View>
        <View style={styles.tools}>
          {draft.length > 1 ? (
            <View style={styles.tool}>
              <Button label="시간순 정렬" icon="swap-vertical" variant="secondary" onPress={sortByTime} />
            </View>
          ) : null}
          <View style={styles.tool}>
            <Button label="장소 추가" icon="add" variant="secondary" onPress={openPicker} />
          </View>
        </View>
      </View>

      <View>
        {draft.map((d, index) => {
          const badTime = !validTime(d.startTime);
          const noteOpen = !!d.note || notesOpen.has(d.key);
          const first = index === 0;
          const last = index === draft.length - 1;
          const name = d.place?.name || '장소';
          return (
            <View key={d.key}>
              <View style={styles.row}>
                <TextInput
                  style={[styles.time, { width: 52 * textScale }, badTime && styles.timeBad]}
                  value={d.startTime}
                  onChangeText={(t) => patch(d.key, { startTime: formatTimeInput(t) })}
                  placeholder="--:--"
                  placeholderTextColor={colors.sub}
                  keyboardType="number-pad"
                  maxLength={5}
                  selectTextOnFocus
                  accessibilityLabel={`${name} 시작 시간`}
                />
                <View style={styles.rail}>
                  <View style={[styles.line, first && styles.lineFirst, last && styles.lineLast]} />
                  <View style={styles.dot} />
                </View>
                <Pressable
                  onPress={() => openNote(d.key)}
                  style={styles.main}
                  accessibilityRole="button"
                  accessibilityLabel={`${name} 메모 적기`}
                >
                  <Text style={styles.name} numberOfLines={2}>
                    {name}
                  </Text>
                  {!noteOpen ? <Text style={styles.addNote}>+ 메모</Text> : null}
                </Pressable>
                <View style={styles.move}>
                  <View style={styles.movePill} />
                  <MoveButton icon="chevron-up" label={`${name} 위로`} disabled={first} onPress={() => move(index, -1)} />
                  <MoveButton icon="chevron-down" label={`${name} 아래로`} disabled={last} onPress={() => move(index, 1)} />
                </View>
                <Pressable
                  onPress={() => remove(d.key)}
                  style={({ pressed }) => [styles.square, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel={`${name} 빼기`}
                >
                  <Icon name="close" size={20} color={colors.sub} />
                </Pressable>
              </View>
              {badTime ? <Text style={styles.error}>시간은 09:30처럼 24시간으로 적어 주세요</Text> : null}
              {noteOpen ? (
                <TextInput
                  style={styles.note}
                  value={d.note}
                  onChangeText={(t) => patch(d.key, { note: t })}
                  placeholder="메모 (예약번호, 주의사항…)"
                  placeholderTextColor={colors.sub}
                  multiline
                  accessibilityLabel={`${name} 메모`}
                />
              ) : null}
            </View>
          );
        })}
      </View>

      {!draft.length ? <Text style={type.meta}>아직 장소가 없어요.</Text> : null}
    </View>
  );
}

function MoveButton({ icon, label, disabled, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.square, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={label}
    >
      <View style={disabled && styles.disabled}>
        <Icon name={icon} size={20} color={colors.ink} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.lg },
  flex1: { flex: 1 },
  header: { gap: space.md, paddingBottom: space.md, borderBottomWidth: 1, borderBottomColor: colors.hair },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tools: { flexDirection: 'row', gap: space.sm },
  tool: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 68 },
  time: {
    height: TOUCH,
    padding: 0,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
    fontVariant: ['tabular-nums']
  },
  timeBad: { color: colors.danger },
  rail: { width: 20, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: colors.rail },
  lineFirst: { top: '50%' },
  lineLast: { bottom: '50%' },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 3, borderColor: colors.cobalt, backgroundColor: colors.bg },
  main: { flex: 1, minHeight: TOUCH, justifyContent: 'center', paddingLeft: space.xs },
  name: { fontSize: 15, fontWeight: '600', color: colors.ink },
  addNote: { fontSize: 13, color: colors.cobalt },
  move: { flexDirection: 'row' },
  movePill: { position: 'absolute', left: 0, right: 0, top: 6, height: 36, borderRadius: radius.pill, backgroundColor: colors.soft },
  square: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.3 },
  error: { fontSize: 13, color: colors.danger, paddingBottom: space.sm },
  note: {
    minHeight: TOUCH,
    marginLeft: 72,
    marginBottom: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.control,
    fontSize: 15,
    color: colors.ink
  }
});
