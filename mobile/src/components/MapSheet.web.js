import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapStopList } from './MapStopList';
import { clampHeight, computeSnaps, modeFromHeight } from './mapSheetSnap';
import { colors, formatDay, formatTime, radius, shadow, space } from '../theme';
import { Icon } from '../ui';

export default function MapSheet({
  day,
  days,
  dayIndex,
  onPrev,
  onNext,
  markers = [],
  items,
  mode,
  onToggle,
  onSnapMode,
  frameHeight,
  onOpenPlace,
  title,
  peekText,
  hideNav,
  children
}) {
  const insets = useSafeAreaInsets();
  const frame = frameHeight || 640;

  const snaps = useMemo(() => computeSnaps(frame, 0), [frame]);

  const heightAnim = useRef(new Animated.Value(snaps.half)).current;
  const startHeight = useRef(snaps.half);
  const [sheetHeight, setSheetHeight] = useState(snaps.half);

  useEffect(() => {
    const target = mode === 'peek' ? snaps.peek : mode === 'full' ? snaps.full : snaps.half;
    startHeight.current = target;
    setSheetHeight(target);
    Animated.spring(heightAnim, { toValue: target, useNativeDriver: false, damping: 22, stiffness: 220 }).start();
  }, [mode, snaps.peek, snaps.half, snaps.full, heightAnim]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dy) > 4 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderGrant: () => {
          heightAnim.stopAnimation((value) => {
            startHeight.current = value;
          });
        },
        onPanResponderMove: (_, gesture) => {
          const next = clampHeight(startHeight.current - gesture.dy, snaps);
          heightAnim.setValue(next);
          setSheetHeight(next);
        },
        onPanResponderRelease: () => {
          heightAnim.stopAnimation((value) => {
            const nextMode = modeFromHeight(value, snaps);
            const target = snaps[nextMode];
            startHeight.current = target;
            setSheetHeight(target);
            Animated.spring(heightAnim, {
              toValue: target,
              useNativeDriver: false,
              damping: 22,
              stiffness: 220
            }).start();
            onSnapMode?.(nextMode);
          });
        }
      }),
    [heightAnim, onSnapMode, snaps]
  );

  const showList = sheetHeight > snaps.peek + 28;
  const nextStop = markers[0];
  const peekLine = peekText !== undefined ? peekText : nextStop ? `${formatTime(nextStop.startTime)} · ${nextStop.place?.name}` : null;

  return (
    <Animated.View style={[styles.sheet, { height: heightAnim }]}>
      <View style={styles.dragZone} {...panResponder.panHandlers} accessibilityRole="adjustable" accessibilityLabel="일정 패널 크기 조절">
        <View style={styles.grabberWrap}>
          <View style={styles.grabber} />
        </View>
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>
              {title ?? (day ? `${day.dayIndex}일차  ${formatDay(day.date)}` : '일정 없음')}
            </Text>
            {!showList && peekLine ? (
              <Text style={styles.peekMeta} numberOfLines={1}>
                {peekLine}
              </Text>
            ) : null}
          </View>
          <Pressable onPress={onToggle} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel={showList ? '목록 접기' : '목록 열기'}>
            <Icon name={showList ? 'chevron-down' : 'chevron-up'} size={20} color={colors.ink} />
          </Pressable>
          {hideNav ? null : (
            <>
              <Pressable disabled={dayIndex <= 0} onPress={onPrev} style={[styles.iconBtn, dayIndex <= 0 && styles.disabled]} accessibilityRole="button" accessibilityLabel="이전 날">
                <Icon name="chevron-back" size={20} color={colors.ink} />
              </Pressable>
              <Pressable
                disabled={dayIndex >= days.length - 1}
                onPress={onNext}
                style={[styles.iconBtn, dayIndex >= days.length - 1 && styles.disabled]}
                accessibilityRole="button"
                accessibilityLabel="다음 날"
              >
                <Icon name="chevron-forward" size={20} color={colors.ink} />
              </Pressable>
            </>
          )}
        </View>
      </View>
      {showList ? (
        <ScrollView style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          {children ?? <MapStopList markers={markers} items={items} onOpenPlace={onOpenPlace} />}
        </ScrollView>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: space.lg,
    paddingBottom: space.md,
    ...shadow.float
  },
  dragZone: { cursor: 'grab', touchAction: 'none' },
  grabberWrap: { paddingVertical: 10, alignItems: 'center', gap: 4 },
  grabber: { width: 48, height: 5, borderRadius: 3, backgroundColor: colors.rail },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: space.xs },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink },
  peekMeta: { fontSize: 13, color: colors.sub, marginTop: 2 },
  iconBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.soft,
    borderRadius: radius.input
  },
  disabled: { opacity: 0.35 },
  list: { flex: 1, minHeight: 0 },
  listContent: { paddingBottom: space.xl }
});
