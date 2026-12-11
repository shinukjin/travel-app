import { Pressable, StyleSheet, View } from 'react-native';
import { useLayout } from '../../layout';
import { Text } from '../../Text';
import { colors, radius, space, TOUCH } from '../../theme';
import { Icon } from '../../ui';

const NOTCH = 18;

/** 점선 — Android 는 한쪽 테두리 점선이 그려지지 않아 점을 늘어놓는다 */
function Dots({ count, style, dot }) {
  return (
    <View style={style}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={dot} />
      ))}
    </View>
  );
}

/** 상단 티켓: 출발지 → 도착지, 아래 두 줄과 쓴 돈, 오른쪽 뜯는 쪽에 남은 날. onPress 가 있으면 두 줄을 누를 수 있다 */
export function TripTicket({ from, to, info, onPress, pressLabel, money }) {
  const { textScale } = useLayout();
  const stub = 96 * textScale;
  const notch = { right: stub - NOTCH / 2 };
  const lines = (
    <>
      <Text style={styles.line1}>{info.line1}</Text>
      {info.line2 ? <Text style={styles.line2}>{info.line2}</Text> : null}
    </>
  );

  return (
    <View style={styles.root}>
      <View style={styles.body}>
        <View style={styles.route} accessible accessibilityLabel={`${from}에서 ${to}`}>
          <Text style={styles.city}>{from}</Text>
          <Dots count={3} style={styles.path} dot={styles.pathDot} />
          <Icon name="airplane" size={20} color={colors.ticket} />
          <Dots count={2} style={styles.path} dot={styles.pathDot} />
          <Text style={[styles.city, styles.to]} numberOfLines={1}>
            {to}
          </Text>
        </View>
        {onPress ? (
          <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.lines, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={pressLabel}
          >
            {lines}
          </Pressable>
        ) : (
          <View style={styles.lines}>{lines}</View>
        )}
        {money ? (
          <Pressable
            onPress={money.onPress}
            style={({ pressed }) => [styles.money, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${money.dayLabel} ${money.day}, 총 쓴 돈 ${money.total}, 지출 보기`}
          >
            {[
              [money.dayLabel, money.day],
              ['총 쓴 돈', money.total]
            ].map(([label, value]) => (
              <View key={label} style={styles.moneyRow}>
                <Text style={styles.moneyLabel}>{label}</Text>
                <Text style={styles.moneyValue}>{value}</Text>
              </View>
            ))}
          </Pressable>
        ) : null}
      </View>
      {info.stubValue ? (
        <>
          <View style={[styles.stub, { width: stub }]} accessible accessibilityLabel={`${info.stubLabel} ${info.stubValue}`}>
            <Dots count={13} style={styles.tear} dot={styles.tearDot} />
            <Text style={styles.stubLabel}>{info.stubLabel}</Text>
            <Text style={styles.stubValue}>{info.stubValue}</Text>
          </View>
          <View style={[styles.notch, notch, styles.notchTop]} />
          <View style={[styles.notch, notch, styles.notchBottom]} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', minHeight: 112, borderRadius: radius.sheet, overflow: 'hidden', backgroundColor: colors.cobalt },
  body: { flex: 1, paddingHorizontal: space.lg, paddingVertical: space.md, justifyContent: 'center', gap: space.xs },
  route: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  city: { fontSize: 20, fontWeight: '700', color: colors.onAccent },
  to: { flexShrink: 1 },
  path: { flexDirection: 'row', gap: space.xs },
  pathDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.onDarkSub },
  lines: { minHeight: TOUCH, justifyContent: 'center' },
  line1: { fontSize: 15, fontWeight: '600', color: colors.onAccent, fontVariant: ['tabular-nums'] },
  line2: { fontSize: 13, color: colors.onDarkSub, fontVariant: ['tabular-nums'] },
  money: { minHeight: TOUCH, justifyContent: 'center', paddingTop: space.xs, borderTopWidth: 1, borderTopColor: colors.onDarkSoft },
  moneyRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: space.sm },
  moneyLabel: { fontSize: 13, color: colors.onDarkSub },
  moneyValue: { fontSize: 17, fontWeight: '700', color: colors.onAccent, fontVariant: ['tabular-nums'] },
  stub: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ticket },
  tear: { position: 'absolute', left: 0, top: NOTCH / 2, bottom: NOTCH / 2, justifyContent: 'space-evenly' },
  tearDot: { width: 2, height: 5, backgroundColor: colors.bg },
  stubLabel: { fontSize: 13, fontWeight: '700', color: colors.ink },
  stubValue: { fontSize: 26, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  notch: { position: 'absolute', width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: colors.bg },
  notchTop: { top: -NOTCH / 2 },
  notchBottom: { bottom: -NOTCH / 2 },
  pressed: { opacity: 0.6 }
});
