import { useCallback, useMemo, useState } from 'react';
import { Alert, Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../Text';
import { HighlightVideo } from '../components/HighlightVideo';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyCard, TicketCard } from '../components/TicketCard';
import { HeadlineHeader } from '../components/HeadlineHeader';
import { FanArt } from '../components/headerArt';
import { colors, formatDay, radius, space, type } from '../theme';
import { ActionBar, Button, Icon, Screen } from '../ui';
import { useGuide } from '../GuideContext';
import { storage } from '../storage';
import { createHighlightVideo } from '../highlight';
import { loadGuideCache, matchTripByDate, syncPendingMedia } from '../sync';

function toLocalDateTime(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

export default function MemoriesScreen({ embed }) {
  const insets = useSafeAreaInsets();
  // 여행 선택은 홈에서 — 이 화면은 선택된 여행의 사진만 보여 준다
  const { trip, tripId, selectTrip } = useGuide();
  const [media, setMedia] = useState([]);
  const [busy, setBusy] = useState(false);
  const [videoUri, setVideoUri] = useState(null);
  const [viewIndex, setViewIndex] = useState(null);

  const refresh = useCallback(async () => {
    try {
      setMedia(await syncPendingMedia());
    } catch {
      setMedia(await storage.getMedia());
    }
  }, []);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const filtered = useMemo(
    () => media.filter((item) => item.tripId === tripId).sort((a, b) => String(b.capturedAt).localeCompare(String(a.capturedAt))),
    [media, tripId]
  );
  const coverUri = filtered[0]?.localUri;
  const groups = useMemo(() => {
    const map = {};
    filtered.forEach((item, index) => {
      const day = String(item.capturedAt).slice(0, 10);
      (map[day] = map[day] || []).push({ item, index });
    });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  async function addAsset(asset, capturedAt) {
    const cache = await loadGuideCache();
    const matched = matchTripByDate(cache.trips, capturedAt) || cache.trips.find((item) => item.id === tripId);
    if (!matched) {
      Alert.alert('여행 기간을 찾을 수 없어요', '촬영일이 여행 기간에 포함되어야 해요.');
      return;
    }
    let lat = asset.exif?.GPSLatitude ?? null;
    let lng = asset.exif?.GPSLongitude ?? null;
    if (lat == null || lng == null) {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({});
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      }
    }
    const entry = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      tripId: matched.id,
      localUri: asset.uri,
      mediaType: 'PHOTO',
      capturedAt,
      lat,
      lng,
      syncStatus: 'pending'
    };
    const next = [entry, ...(await storage.getMedia())];
    await storage.setMedia(next);
    setMedia(next);
    selectTrip(matched.id);
    try {
      setMedia(await syncPendingMedia());
    } catch {
      /* offline */
    }
  }

  async function takePhoto() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== 'granted') return;
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8, exif: true });
    if (!result.canceled) await addAsset(result.assets[0], toLocalDateTime(new Date()));
  }

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, exif: true });
    if (result.canceled) return;
    const asset = result.assets[0];
    const captured = asset.exif?.DateTimeOriginal
      ? asset.exif.DateTimeOriginal.replace(':', '-').replace(':', '-').replace(' ', 'T')
      : toLocalDateTime(new Date());
    await addAsset(asset, captured.slice(0, 19));
  }

  async function makeHighlight() {
    const photos = [...filtered].sort((a, b) => String(a.capturedAt).localeCompare(String(b.capturedAt)));
    if (!photos.length) {
      Alert.alert('사진이 없어요');
      return;
    }
    setBusy(true);
    try {
      setVideoUri(await createHighlightVideo(photos, tripId));
    } catch (error) {
      Alert.alert('하이라이트 생성 실패', error.message);
    } finally {
      setBusy(false);
    }
  }

  const current = viewIndex != null ? filtered[viewIndex] : null;

  return (
    <Screen
      scroll
      inHub={embed}
      tabBar={!embed}
      contentStyle={styles.page}
      footer={
        <ActionBar addLabel="촬영" addIcon="camera-outline" onAdd={takePhoto}>
          <Button label="앨범에서" icon="images-outline" variant="secondary" onPress={pickPhoto} accessibilityLabel="앨범에서 불러오기" />
        </ActionBar>
      }
    >
      <HeadlineHeader headline={filtered.length ? `사진 ${filtered.length}장을\n담아 뒀어요` : '첫 사진을\n남겨 보세요'} trip={trip}>
        <FanArt icons={['location', 'image', 'camera']} />
      </HeadlineHeader>

      {coverUri ? (
        <Image source={{ uri: coverUri }} style={styles.coverImage} resizeMode="cover" accessibilityIgnoresInvertColors />
      ) : (
        <EmptyCard icon="images-outline" title="아직 사진이 없어요" message="사진 원본은 이 기기에만 있고, 서버에는 날짜·위치 정보만 저장돼요." />
      )}

      {videoUri ? <HighlightVideo key={videoUri} uri={videoUri} style={styles.video} /> : null}

      {groups.map(([day, entries]) => (
        <TicketCard
          key={day}
          top={
            <View style={styles.groupHead}>
              <Text style={styles.groupTitle}>{formatDay(day)}</Text>
              <Text style={styles.groupCount}>{`${entries.length}장`}</Text>
            </View>
          }
          bottom={
            <View style={styles.grid}>
              {entries.map(({ item, index }) => (
                <Pressable key={item.id} onPress={() => setViewIndex(index)} style={styles.cell} accessibilityRole="imagebutton" accessibilityLabel="사진 크게 보기">
                  <Image source={{ uri: item.localUri }} style={styles.thumb} />
                  {item.syncStatus !== 'synced' ? <View style={styles.pendingDot} /> : null}
                </Pressable>
              ))}
            </View>
          }
        />
      ))}

      <Modal visible={current != null} animationType="fade" onRequestClose={() => setViewIndex(null)}>
        <View style={[styles.viewer, { paddingTop: Math.max(insets.top, space.md), paddingBottom: Math.max(insets.bottom, space.md) }]}>
          <View style={styles.viewerTop}>
            <Text style={styles.viewerCount}>{current ? `${viewIndex + 1} / ${filtered.length}` : ''}</Text>
            <Pressable onPress={() => setViewIndex(null)} style={styles.viewerClose} accessibilityRole="button" accessibilityLabel="닫기">
              <Icon name="close" size={26} color={colors.onAccent} />
            </Pressable>
          </View>
          <View style={styles.viewerBody}>
            {current ? <Image source={{ uri: current.localUri }} style={styles.viewerImage} resizeMode="contain" /> : null}
          </View>
          <View style={styles.viewerBottom}>
            <Pressable
              onPress={() => setViewIndex((i) => Math.max(0, i - 1))}
              disabled={viewIndex === 0}
              style={[styles.nav, viewIndex === 0 && styles.navOff]}
              accessibilityRole="button"
              accessibilityLabel="이전 사진"
            >
              <Icon name="chevron-back" size={24} color={colors.onAccent} />
            </Pressable>
            <Text style={styles.viewerDate}>{current ? `${formatDay(String(current.capturedAt).slice(0, 10))} ${String(current.capturedAt).slice(11, 16)}` : ''}</Text>
            <Pressable
              onPress={() => setViewIndex((i) => Math.min(filtered.length - 1, i + 1))}
              disabled={viewIndex === filtered.length - 1}
              style={[styles.nav, viewIndex === filtered.length - 1 && styles.navOff]}
              accessibilityRole="button"
              accessibilityLabel="다음 사진"
            >
              <Icon name="chevron-forward" size={24} color={colors.onAccent} />
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.lg },
  coverImage: { width: '100%', height: 200, borderRadius: radius.block, backgroundColor: colors.soft },
  video: { width: '100%', height: 200, borderRadius: radius.block, backgroundColor: colors.ink, overflow: 'hidden' },
  groupHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  groupTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  groupCount: { ...type.caption },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  cell: { width: '32.4%', aspectRatio: 1, borderRadius: radius.input, overflow: 'hidden', backgroundColor: colors.soft },
  thumb: { width: '100%', height: '100%' },
  pendingDot: { position: 'absolute', top: 6, right: 6, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.next },
  viewer: { flex: 1, backgroundColor: colors.ink },
  viewerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg },
  viewerCount: { fontSize: 15, fontWeight: '600', color: colors.onAccent },
  viewerClose: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  viewerBody: { flex: 1, justifyContent: 'center' },
  viewerImage: { width: '100%', height: '100%' },
  viewerBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg },
  viewerDate: { fontSize: 13, fontWeight: '600', color: colors.onAccent },
  nav: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.onDarkSoft, alignItems: 'center', justifyContent: 'center' },
  navOff: { opacity: 0.3 }
});
