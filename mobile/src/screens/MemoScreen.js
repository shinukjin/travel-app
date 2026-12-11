import { useCallback, useMemo, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../Text';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { useFocusEffect } from '@react-navigation/native';
import { EmptyCard, TicketCard } from '../components/TicketCard';
import { HeadlineHeader } from '../components/HeadlineHeader';
import { FanArt } from '../components/headerArt';
import { colors, formatDay, radius, space, type } from '../theme';
import { Button, Chip, Icon, Screen } from '../ui';
import { storage } from '../storage';
import { deleteMemo, syncPendingMemos } from '../sync';
import { useGuide } from '../GuideContext';
import { useToast } from '../Toast';

/** 로컬 시각 기준 ISO (UTC 변환 없이) */
function nowIso() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

function todayHeading() {
  return formatDay(nowIso().slice(0, 10));
}

function prettyTime(value) {
  const raw = String(value || '').replace('T', ' ');
  return raw.length >= 16 ? raw.slice(11, 16) : raw;
}

function groupByDay(memos) {
  const map = {};
  memos.forEach((memo) => {
    const day = String(memo.createdAt).slice(0, 10);
    (map[day] = map[day] || []).push(memo);
  });
  return Object.entries(map)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([day, items]) => ({
      day,
      items: items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    }));
}

export default function MemoScreen({ embed }) {
  const toast = useToast();
  const [content, setContent] = useState('');
  const [photoUri, setPhotoUri] = useState(null);
  const [withLocation, setWithLocation] = useState(true);
  const [allMemos, setMemos] = useState([]);
  // 메모는 홈에서 선택한 여행에 저장되고, 목록도 그 여행의 기록만 보여 준다
  const { trip } = useGuide();
  const memos = useMemo(() => (trip ? allMemos.filter((m) => m.tripId === trip.id) : allMemos), [allMemos, trip]);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const refresh = useCallback(async () => {
    const net = await NetInfo.fetch();
    if (net.isConnected) setMemos(await syncPendingMemos());
    else setMemos(await storage.getMemos());
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
      const unsub = NetInfo.addEventListener((state) => {
        if (state.isConnected) syncPendingMemos().then(setMemos);
      });
      return () => unsub();
    }, [refresh])
  );

  const pendingCount = memos.filter((m) => m.syncStatus !== 'synced').length;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? memos.filter((m) => String(m.content || '').toLowerCase().includes(q)) : memos;
  }, [memos, query]);
  const groups = useMemo(() => groupByDay(filtered), [filtered]);
  const canSave = content.trim().length > 0 && !saving;

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!result.canceled) setPhotoUri(result.assets[0].uri);
  }

  async function submit() {
    if (!canSave) return;
    if (!trip) {
      Alert.alert('여행이 없어요', '더보기 → 여행 관리·설정에서 먼저 여행을 만들어 주세요.');
      return;
    }
    setSaving(true);
    try {
      const createdAt = nowIso();
      let coords = { lat: null, lng: null };
      if (withLocation) {
        try {
          const perm = await Location.requestForegroundPermissionsAsync();
          if (perm.status === 'granted') {
            const pos = await Location.getCurrentPositionAsync({});
            coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          }
        } catch {
          /* 위치를 못 가져와도 메모는 저장 */
        }
      }
      const memo = {
        clientId: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        tripId: trip.id,
        content: content.trim(),
        photoUri,
        lat: coords.lat,
        lng: coords.lng,
        createdAt,
        syncStatus: 'pending'
      };
      const next = [memo, ...(await storage.getMemos())];
      await storage.setMemos(next);
      setMemos(next);
      setContent('');
      setPhotoUri(null);
      setFocused(false);
      toast.show('기록을 저장했어요');
      const net = await NetInfo.fetch();
      if (net.isConnected) setMemos(await syncPendingMemos());
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(memo) {
    Alert.alert('기록 삭제', '이 기록을 삭제할까요? 삭제하면 되돌릴 수 없어요.', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          try {
            setMemos(await deleteMemo(memo));
            toast.show('기록을 삭제했어요');
          } catch {
            Alert.alert('삭제하지 못했어요', '인터넷 연결을 확인하고 다시 시도해 주세요.');
          }
        }
      }
    ]);
  }

  return (
    <Screen scroll inHub={embed} tabBar={!embed} contentStyle={styles.body}>
      <HeadlineHeader headline={memos.length ? `기록 ${memos.length}개를\n남겼어요` : '오늘의 순간을\n적어 보세요'} trip={trip}>
        <FanArt icons={['image', 'location', 'create']} />
      </HeadlineHeader>

      <TicketCard
        bottomTone="stub"
        top={
          <View style={styles.composer}>
            <Text style={type.caption}>{todayHeading()}</Text>
            <TextInput
              style={[styles.editor, focused && styles.editorFocus]}
              multiline
              placeholder="오늘의 순간을 적어 보세요"
              placeholderTextColor={colors.sub}
              value={content}
              onChangeText={setContent}
              onFocus={() => setFocused(true)}
              textAlignVertical="top"
              accessibilityLabel="메모 내용"
            />
            {photoUri ? (
              <View style={styles.photoWrap}>
                <Image source={{ uri: photoUri }} style={styles.photo} />
                <Pressable style={styles.photoRemove} onPress={() => setPhotoUri(null)} accessibilityRole="button" accessibilityLabel="사진 제거">
                  <Icon name="close" size={20} color={colors.onAccent} />
                </Pressable>
              </View>
            ) : null}
          </View>
        }
        bottom={
          <View style={styles.bar}>
            <Chip label="사진" icon="image-outline" onPress={pickPhoto} accessibilityLabel="사진 첨부" />
            <Chip
              label="위치"
              icon="location-outline"
              selected={withLocation}
              onPress={() => setWithLocation((v) => !v)}
              accessibilityRole="switch"
              accessibilityLabel="현재 위치 함께 기록"
            />
            <View style={styles.grow} />
            <Button label={saving ? '저장 중…' : '저장'} onPress={submit} disabled={!canSave} />
          </View>
        }
      />

      {pendingCount ? <Text style={type.caption}>{`동기화 대기 ${pendingCount}건`}</Text> : null}

      {memos.length > 4 ? (
        <View style={styles.search}>
          <Icon name="search" size={18} color={colors.sub} />
          <TextInput style={styles.searchInput} value={query} onChangeText={setQuery} placeholder="기록 검색" placeholderTextColor={colors.sub} accessibilityLabel="기록 검색" />
          {query ? (
            <Pressable onPress={() => setQuery('')} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="검색어 지우기">
              <Icon name="close-circle" size={20} color={colors.sub} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {!memos.length ? <EmptyCard icon="create-outline" title="아직 남긴 기록이 없어요" message="한 줄만 써도 날짜와 위치가 함께 저장돼요." /> : null}
      {memos.length && !filtered.length ? <Text style={type.meta}>검색 결과가 없어요.</Text> : null}

      {groups.map(({ day, items }) => (
        <TicketCard
          key={day}
          top={
            <View style={styles.dayHead}>
              <Text style={styles.dayLabel}>{formatDay(day)}</Text>
              <Text style={type.caption}>{`${items.length}개`}</Text>
            </View>
          }
          bottom={items.map((memo, index) => (
            <View key={memo.clientId} style={[styles.entry, index > 0 && styles.entryNext]}>
              <View style={styles.entryTop}>
                <Text style={styles.entryTime}>{prettyTime(memo.createdAt)}</Text>
                {memo.lat != null ? <Icon name="location-outline" size={14} color={colors.sub} /> : null}
                {memo.syncStatus === 'synced' ? null : (
                  <View style={styles.pending}>
                    <Text style={styles.pendingText}>대기</Text>
                  </View>
                )}
                <View style={styles.grow} />
                <Pressable onPress={() => confirmDelete(memo)} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="기록 삭제">
                  <Icon name="trash-outline" size={20} color={colors.sub} />
                </Pressable>
              </View>
              <Text style={type.body}>{memo.content}</Text>
              {memo.photoUri ? <Image source={{ uri: memo.photoUri }} style={styles.entryPhoto} /> : null}
            </View>
          ))}
        />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.lg },
  grow: { flex: 1 },
  composer: { gap: space.sm },
  editor: { minHeight: 96, padding: space.md, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control, fontSize: 17, lineHeight: 26, color: colors.ink },
  editorFocus: { minHeight: 150 },
  photoWrap: { borderRadius: radius.input, overflow: 'hidden' },
  photo: { width: '100%', height: 180, backgroundColor: colors.soft },
  photoRemove: { position: 'absolute', top: space.sm, right: space.sm, width: 48, height: 48, borderRadius: 24, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  search: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.md, minHeight: 48, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control },
  searchInput: { flex: 1, alignSelf: 'stretch', minHeight: 48, fontSize: 17, color: colors.ink },
  iconBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  dayLabel: { fontSize: 17, fontWeight: '700', color: colors.ink },
  entry: { gap: space.xs },
  entryNext: { paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.hair },
  entryTop: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  entryTime: { fontSize: 13, fontWeight: '600', color: colors.sub, fontVariant: ['tabular-nums'] },
  pending: { paddingHorizontal: space.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.next },
  pendingText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  entryPhoto: { width: '100%', height: 200, borderRadius: radius.input, backgroundColor: colors.soft, marginTop: space.xs }
});
