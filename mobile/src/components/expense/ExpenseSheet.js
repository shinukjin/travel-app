import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirm } from '../../confirm';
import { CATEGORIES, formatKrw, parseAmount } from '../../expenses';
import { formatNumberInput } from '../../fx';
import { Text, TextInput } from '../../Text';
import { colors, radius, space, type } from '../../theme';
import { Button, Chip, Field } from '../../ui';

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const nowTime = () => new Date().toTimeString().slice(0, 5);
const shortDate = (date) => {
  const [, m, d] = date.split('-').map(Number);
  return `${m}.${d}`;
};

/**
 * 지출 적기·고치기. target 이 null 이면 닫힘.
 * target = 기존 지출(clientId 있음) 또는 { date, withTime } (새로 적기)
 */
export function ExpenseSheet({ target, tripId, days, currency, rateOf, onSave, onDelete, onClose }) {
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (!target) return setForm(null);
    setForm(
      target.clientId
        ? { ...target, amount: formatNumberInput(String(target.amount)) }
        : { amount: '', currency, category: 'FOOD', memo: '', date: target.date }
    );
  }, [target]);

  if (!target || !form) return null;

  const editing = Boolean(target.clientId);
  const amount = parseAmount(form.amount);
  const rate = rateOf(form.currency);
  const patch = (next) => setForm((cur) => ({ ...cur, ...next }));
  const currencies = [...new Set([currency, form.currency, 'KRW'])];

  function save() {
    if (amount == null) return;
    onSave({
      clientId: target.clientId || newId(),
      tripId: target.tripId || tripId,
      amount,
      currency: form.currency,
      category: form.category,
      memo: form.memo.trim(),
      date: form.date,
      time: editing ? target.time || '' : target.withTime ? nowTime() : ''
    });
    onClose();
  }

  function askDelete() {
    confirm('지출 삭제', '이 지출을 지울까요? 되돌릴 수 없어요.', () => {
      onDelete(target.clientId);
      onClose();
    });
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="닫기" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
          <View style={styles.head}>
            <Text style={styles.title}>{editing ? '지출 고치기' : '지출 적기'}</Text>
            <Button label="닫기" variant="text" onPress={onClose} />
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.amountRow}>
              <TextInput
                style={styles.amount}
                value={form.amount}
                onChangeText={(v) => patch({ amount: formatNumberInput(v) })}
                placeholder="0"
                placeholderTextColor={colors.sub}
                keyboardType="decimal-pad"
                autoFocus={!editing}
                accessibilityLabel="금액"
              />
              {amount != null && form.currency !== 'KRW' && rate ? (
                <Text style={type.meta}>{`약 ${formatKrw(amount * rate)}`}</Text>
              ) : null}
            </View>
            <View style={styles.chips}>
              {currencies.map((c) => (
                <Chip key={c} label={c === 'KRW' ? '원' : c} selected={form.currency === c} onPress={() => patch({ currency: c })} />
              ))}
            </View>

            <Field label="어디에 썼나요" value={form.memo} onChangeText={(v) => patch({ memo: v })} placeholder="예: 에그타르트와 커피" />

            <View style={styles.chips}>
              {CATEGORIES.map((c) => (
                <Chip key={c.id} label={c.label} selected={form.category === c.id} onPress={() => patch({ category: c.id })} />
              ))}
            </View>

            {days.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dates}>
                {days.map((d) => (
                  <Chip
                    key={d.id}
                    label={`DAY ${d.dayIndex} · ${shortDate(d.date)}`}
                    selected={form.date === d.date}
                    onPress={() => patch({ date: d.date })}
                  />
                ))}
              </ScrollView>
            ) : null}

            {editing ? <Button label="이 지출 삭제" icon="trash-outline" variant="danger" onPress={askDelete} /> : null}
          </ScrollView>
          <Button label="저장" onPress={save} disabled={amount == null} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  backdrop: { flex: 1 },
  sheet: {
    maxHeight: '90%',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.section },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: { gap: space.md, paddingBottom: space.md },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderBottomWidth: 2, borderBottomColor: colors.cobalt },
  amount: { flex: 1, paddingVertical: space.sm, fontSize: 34, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  dates: { gap: space.sm }
});
