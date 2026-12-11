import { useCallback, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../Text';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { StackPage } from '../components/StackPage';
import { loadPlaceEnrichment } from '../placeInfo';
import { categoryMeta, colors, radius, space, type } from '../theme';
import { Button, Icon, Screen } from '../ui';

export default function PlaceInfoScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const place = route.params?.place;
  const scheduleNote = route.params?.scheduleNote || '';
  const [loading, setLoading] = useState(true);
  const [wiki, setWiki] = useState(null);
  const [stale, setStale] = useState(false);
  const [open, setOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!place) return undefined;
      let active = true;
      setLoading(true);
      (async () => {
        try {
          const data = await loadPlaceEnrichment(place);
          if (active) {
            setWiki(data.wiki);
            setStale(!data.wiki);
          }
        } catch {
          if (active) setStale(true);
        } finally {
          if (active) setLoading(false);
        }
      })();
      return () => {
        active = false;
      };
    }, [place])
  );

  if (!place) {
    return (
      <StackPage>
        <Text style={type.meta}>장소를 찾을 수 없습니다.</Text>
        <Button label="뒤로" onPress={() => navigation.goBack()} variant="ghost" />
      </StackPage>
    );
  }

  const meta = categoryMeta[place.category] || categoryMeta.SIGHT;
  // 좌표가 부정확할 수 있어 현지 이름(없으면 장소 이름)으로 구글 지도에서 검색한다
  const where = encodeURIComponent(place.nameLocal || place.name || '');
  const openRoute = () => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${where}`);
  const openMap = () => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${where}`);
  const longText = (wiki?.extract || '').length > 180;

  return (
    <Screen scroll contentStyle={styles.body}>
      <View style={styles.top}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back} accessibilityRole="button" accessibilityLabel="뒤로">
          <Icon name="chevron-back" size={24} color={colors.ink} />
        </Pressable>
        <View style={styles.head}>
          <Text style={styles.name} numberOfLines={2}>
            {place.name}
          </Text>
          {place.nameLocal && place.nameLocal !== place.name ? (
            <Text style={type.section} selectable>
              {place.nameLocal}
            </Text>
          ) : null}
          <Text style={styles.sub}>
            <Text style={styles.category}>{meta.label}</Text>
            {place.address ? `   ${place.address}` : ''}
          </Text>
        </View>
      </View>

      {wiki?.thumbnail ? <Image source={{ uri: wiki.thumbnail }} style={styles.photo} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}

      <View style={styles.actions}>
        <View style={styles.go}>
          <Button label="길찾기" icon="navigate-outline" onPress={openRoute} />
        </View>
        <View style={styles.alt}>
          <Button label="지도 보기" variant="secondary" onPress={openMap} />
        </View>
      </View>

      {scheduleNote || place.memo ? (
        <View style={styles.notes}>
          {scheduleNote ? (
            <View style={styles.noteItem}>
              <Text style={styles.label}>이 날 메모</Text>
              <Text style={styles.text}>{scheduleNote}</Text>
            </View>
          ) : null}
          {place.memo ? (
            <View style={styles.noteItem}>
              <Text style={styles.label}>장소 메모</Text>
              <Text style={styles.text}>{place.memo}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator color={colors.cobalt} style={styles.loading} />
      ) : wiki ? (
        <View style={styles.noteItem}>
          <Text style={styles.label}>소개</Text>
          <Text style={styles.text} numberOfLines={open ? undefined : 5}>
            {wiki.extract}
          </Text>
          <View style={styles.foot}>
            {longText ? (
              <Pressable onPress={() => setOpen((v) => !v)} style={styles.link} accessibilityRole="button">
                <Text style={styles.more}>{open ? '접기' : '더 보기'}</Text>
              </Pressable>
            ) : (
              <View />
            )}
            {wiki.pageUrl ? (
              <Pressable onPress={() => Linking.openURL(wiki.pageUrl)} style={styles.link} accessibilityRole="link">
                <Text style={styles.credit}>Wikipedia</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : stale ? (
        <Text style={styles.hint}>온라인일 때 소개를 불러올 수 있어요.</Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.lg },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.xs, marginLeft: -space.md },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  head: { flex: 1, gap: 6 },
  name: { ...type.title },
  sub: { ...type.meta },
  category: { fontWeight: '700' },
  photo: { width: '100%', height: 200, borderRadius: radius.block },

  actions: { flexDirection: 'row', gap: space.sm },
  go: { flex: 1.4 },
  alt: { flex: 1, justifyContent: 'center' },
  loading: { marginTop: space.md },
  hint: { ...type.caption },

  notes: { gap: space.lg },
  noteItem: { gap: 6, paddingTop: space.lg, borderTopWidth: 1, borderTopColor: colors.hair },
  label: { ...type.caption },
  text: { ...type.body },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { minHeight: 48, minWidth: 48, justifyContent: 'center' },
  more: { fontSize: 15, fontWeight: '700', color: colors.cobalt },
  credit: { fontSize: 13, color: colors.sub }
});
