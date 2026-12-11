import { StyleSheet, View } from 'react-native';
import { Text } from '../Text';
import { colors, radius, space, type } from '../theme';
import { Icon } from '../ui';

const NOTCH = 18;
const DOTS = 22;

/**
 * 일정 화면의 상단 티켓과 같은 모양의 카드: 위·아래 두 칸 사이에 뜯는 선.
 * bottomTone 'stub' 은 연노랑 뜯는 쪽.
 */
export function TicketCard({ top, bottom, bottomTone }) {
  return (
    <View style={styles.card}>
      <View style={styles.part}>{top}</View>
      {bottom ? (
        <>
          <View style={styles.tear}>
            <View style={[styles.notch, styles.notchLeft]} />
            <View style={styles.dots}>
              {Array.from({ length: DOTS }, (_, i) => (
                <View key={i} style={styles.dot} />
              ))}
            </View>
            <View style={[styles.notch, styles.notchRight]} />
          </View>
          <View style={[styles.part, bottomTone === 'stub' && styles.stub]}>{bottom}</View>
        </>
      ) : null}
    </View>
  );
}

/** 목록이 비었을 때 — 일정 화면의 빈 날 카드와 같은 모양 */
export function EmptyCard({ icon, title, message }) {
  return (
    <View style={styles.empty}>
      <Icon name={icon} size={28} color={colors.cobalt} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.sheet, borderWidth: 1, borderColor: colors.hair, overflow: 'hidden', backgroundColor: colors.bg },
  part: { gap: space.xs, paddingHorizontal: space.lg, paddingVertical: space.md },
  stub: { backgroundColor: colors.ticketSoft },
  // 높이만큼 위아래로 당겨 두 칸의 경계에 걸친다
  tear: { height: NOTCH, marginVertical: -NOTCH / 2, zIndex: 1, flexDirection: 'row', alignItems: 'center' },
  notch: { width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, borderWidth: 1, borderColor: colors.hair, backgroundColor: colors.bg },
  notchLeft: { marginLeft: -NOTCH / 2 },
  notchRight: { marginRight: -NOTCH / 2 },
  dots: { flex: 1, flexDirection: 'row', justifyContent: 'space-evenly', overflow: 'hidden' },
  dot: { width: 5, height: 2, backgroundColor: colors.rail },
  empty: { alignItems: 'center', gap: space.sm, padding: space.xl, borderRadius: radius.sheet, backgroundColor: colors.soft },
  emptyTitle: { ...type.section, textAlign: 'center' },
  emptyText: { ...type.meta, textAlign: 'center' }
});
