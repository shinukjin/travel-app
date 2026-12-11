import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../api';
import { countryLabel, parseCountries, searchCountries } from '../../countries';
import { cleanLocation } from '../../dayLocation';
import { Text } from '../../Text';
import { colors, radius, space, type } from '../../theme';
import { Button, Chip, Field } from '../../ui';

/** 그날의 나라·도시 고르기. day 가 null 이면 닫힘. 어디에 저장할지는 onSave 를 넘기는 쪽이 정한다 */
export function DayLocationSheet({ day, tripCountry, saveLabel = '저장', onSave, onClose }) {
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState({ country: '', city: '' });
  const [query, setQuery] = useState('');
  const [cities, setCities] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!day) return;
    setForm({ country: day.country || parseCountries(tripCountry)[0] || '', city: day.city || '' });
    setQuery('');
    setSaving(false);
  }, [day?.id]);

  // 추천 관광지에 등록된 도시를 골라 쓸 수 있게 한다. 없거나 연결이 안 되면 직접 입력
  useEffect(() => {
    setCities([]);
    if (!day || !form.country) return undefined;
    let active = true;
    api
      .catalogCities(form.country)
      .then((list) => active && setCities(list || []))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [day?.id, form.country]);

  if (!day) return null;

  const countries = [...new Set([...parseCountries(tripCountry), form.country].filter(Boolean))];
  const found = query.trim() ? searchCountries(query).slice(0, 8) : [];

  function pickCountry(code) {
    setForm((cur) => (cur.country === code ? cur : { country: code, city: '' }));
    setQuery('');
  }

  async function save(next) {
    setSaving(true);
    try {
      await onSave(cleanLocation(next));
      onClose();
    } catch (e) {
      setSaving(false);
      Alert.alert('저장 실패', e.message || '네트워크 연결을 확인해 주세요.');
    }
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="닫기" />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
          <View style={styles.head}>
            <Text style={styles.title}>{`DAY ${day.dayIndex} 위치`}</Text>
            <Button label="닫기" variant="text" onPress={onClose} />
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <Text style={type.caption}>나라</Text>
            <View style={styles.chips}>
              {countries.map((code) => (
                <Chip key={code} label={countryLabel(code)} selected={form.country === code} onPress={() => pickCountry(code)} />
              ))}
            </View>
            <Field label="다른 나라 찾기" value={query} onChangeText={setQuery} placeholder="예: 프랑스" />
            {found.length ? (
              <View style={styles.chips}>
                {found.map((c) => (
                  <Chip key={c.code} label={c.name} onPress={() => pickCountry(c.code)} />
                ))}
              </View>
            ) : null}

            <Field label="도시" value={form.city} onChangeText={(city) => setForm((cur) => ({ ...cur, city }))} placeholder="예: 리스본" />
            {cities.length ? (
              <View style={styles.chips}>
                {cities.map((city) => (
                  <Chip key={city} label={city} selected={form.city === city} onPress={() => setForm((cur) => ({ ...cur, city }))} />
                ))}
              </View>
            ) : null}

            {day.country ? <Button label="이 날 위치 지우기" variant="text" onPress={() => save({})} disabled={saving} /> : null}
          </ScrollView>
          <Button label={saveLabel} onPress={() => save(form)} disabled={saving || !form.country} />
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }
});
