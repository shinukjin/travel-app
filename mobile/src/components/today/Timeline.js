import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../Text';
import { useLayout } from '../../layout';
import { travelLeg } from '../../route';
import { colors, radius, space, TOUCH } from '../../theme';
import { countdownLabel, hm, isPast } from '../../today';
import { Icon } from '../../ui';

const legText = (leg) => leg.label.replace(' · ', ', ');

/**
 * 선택한 날의 일정. nowHm 이 null 이면(오늘이 아니면) 지난·다음 표시를 하지 않는다.
 * 다음 일정은 해당 줄이 커진 블록이 된다.
 */
export function Timeline({ items, nowHm, next, onOpen, onDirections, onNextLayout }) {
  const { textScale } = useLayout();
  const timeWidth = { width: 52 * textScale };
  const goSize = { width: 68 * textScale, height: 68 * textScale };
  return (
    <View>
      {items.map((item, index) => {
        const isNext = next?.item.id === item.id;
        const past = nowHm ? isPast(item, nowHm) : false;
        const first = index === 0;
        const last = index === items.length - 1;
        const leg = first ? null : travelLeg(items[index - 1].place, item.place);
        const time = hm(item.startTime);
        const name = item.place?.name || '장소';
        const local = item.place?.nameLocal && item.place.nameLocal !== name ? item.place.nameLocal : '';
        const canRoute = Boolean(item.place?.name);

        if (isNext) {
          const detail = [item.note, leg ? legText(leg) : ''].filter(Boolean).join(', ');
          return (
            <View key={item.id} style={styles.next} onLayout={(e) => onNextLayout?.(e.nativeEvent.layout)}>
              <Pressable
                onPress={() => onOpen(item)}
                style={({ pressed }) => [styles.nextBody, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`다음 일정, ${countdownLabel(next.minutes)}, ${time} ${name}`}
              >
                <Text style={styles.countdown}>{countdownLabel(next.minutes)}</Text>
                <View style={styles.nextHead}>
                  <Text style={styles.nextTime}>{time}</Text>
                  <Text style={styles.nextName} numberOfLines={2}>
                    {name}
                  </Text>
                </View>
                {local ? <Text style={styles.nextSub}>{local}</Text> : null}
                {detail ? (
                  <Text style={styles.nextSub} numberOfLines={1}>
                    {detail}
                  </Text>
                ) : null}
              </Pressable>
              {canRoute ? (
                <Pressable
                  onPress={() => onDirections(item.place)}
                  style={({ pressed }) => [styles.go, goSize, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel={`${name} 길찾기`}
                >
                  <Icon name="navigate" size={22} color={colors.onAccent} />
                  <Text style={styles.goText}>길찾기</Text>
                </Pressable>
              ) : null}
            </View>
          );
        }

        const sub = local || item.note || item.place?.address;
        const extra = local ? item.note : '';
        return (
          <View key={item.id}>
            {leg ? (
              <View style={styles.legRow}>
                <View style={timeWidth} />
                <View style={styles.rail}>
                  <View style={styles.line} />
                </View>
                <Pressable
                  onPress={() => Linking.openURL(leg.url)}
                  style={({ pressed }) => [styles.leg, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel={`${legText(leg)} 경로 보기`}
                >
                  <Text style={styles.legText}>{legText(leg)}</Text>
                </Pressable>
              </View>
            ) : null}
            <View style={styles.row}>
              <Text style={[styles.time, timeWidth, past && styles.past]}>{time || '—'}</Text>
              <View style={styles.rail}>
                <View style={[styles.line, first && styles.lineFirst, last && styles.lineLast]} />
                <View style={[styles.dot, past && styles.dotPast]} />
              </View>
              <Pressable
                onPress={() => onOpen(item)}
                style={({ pressed }) => [styles.body, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`${time || '시간 미정'} ${name} 정보`}
              >
                <Text style={[styles.name, past && styles.past]} numberOfLines={2}>
                  {name}
                </Text>
                {sub ? (
                  <Text style={styles.sub} numberOfLines={1}>
                    {sub}
                  </Text>
                ) : null}
                {extra ? (
                  <Text style={styles.sub} numberOfLines={1}>
                    {extra}
                  </Text>
                ) : null}
              </Pressable>
              {canRoute ? (
                <Pressable
                  onPress={() => onDirections(item.place)}
                  style={({ pressed }) => [styles.square, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel={`${name} 길찾기`}
                >
                  <Icon name="navigate" size={22} color={colors.route} />
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.6 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 72 },
  time: { fontSize: 15, fontWeight: '600', color: colors.ink, fontVariant: ['tabular-nums'] },
  past: { color: colors.sub, fontWeight: '400' },
  rail: { width: 28, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: colors.rail },
  lineFirst: { top: '50%' },
  lineLast: { bottom: '50%' },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 3, borderColor: colors.cobalt, backgroundColor: colors.bg },
  dotPast: { borderColor: colors.rail, backgroundColor: colors.rail },
  body: { flex: 1, minHeight: TOUCH, justifyContent: 'center', paddingVertical: space.sm },
  name: { fontSize: 17, fontWeight: '600', color: colors.ink },
  sub: { fontSize: 13, color: colors.sub, marginTop: 2 },
  square: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },

  legRow: { flexDirection: 'row', alignItems: 'center', minHeight: TOUCH },
  leg: { flex: 1, minHeight: TOUCH, justifyContent: 'center' },
  legText: { fontSize: 13, color: colors.sub },

  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginVertical: space.sm,
    marginHorizontal: -space.sm,
    paddingVertical: space.md,
    paddingHorizontal: space.md,
    borderRadius: radius.block,
    backgroundColor: colors.next
  },
  nextBody: { flex: 1, minHeight: TOUCH, gap: 2 },
  countdown: { fontSize: 13, fontWeight: '700', color: colors.ink },
  nextHead: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  nextTime: { fontSize: 20, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  nextName: { flexShrink: 1, fontSize: 20, fontWeight: '700', color: colors.ink },
  nextSub: { fontSize: 15, color: colors.ink },
  go: { borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: colors.cobalt },
  goText: { fontSize: 13, fontWeight: '700', color: colors.onAccent }
});
