import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../theme';
import { Icon } from '../ui';

/** 겹쳐 쥔 카드 세 장 — icons 는 뒤·옆·앞 순서 */
export function FanArt({ icons }) {
  const [back, side, front] = icons;
  return (
    <View style={styles.fan}>
      <View style={[styles.card, styles.back]}>
        <Icon name={back} size={22} color={colors.ink} />
      </View>
      <View style={[styles.card, styles.side]}>
        <Icon name={side} size={22} color={colors.cobalt} />
      </View>
      <View style={[styles.card, styles.front]}>
        <Icon name={front} size={22} color={colors.onAccent} />
      </View>
    </View>
  );
}

/** 준비물 — 확인표를 단 여행 가방 */
export function SuitcaseArt() {
  return (
    <View style={styles.bag}>
      <View style={styles.handle} />
      <View style={styles.case}>
        <View style={styles.stripe} />
        <View style={styles.stripe} />
      </View>
      <View style={styles.tag}>
        <Icon name="checkmark" size={18} color={colors.ink} />
      </View>
      <View style={[styles.wheel, styles.wheelLeft]} />
      <View style={[styles.wheel, styles.wheelRight]} />
    </View>
  );
}

/** 긴급 — 전화표를 단 구급 가방 */
export function KitArt() {
  return (
    <View style={styles.bag}>
      <View style={styles.handle} />
      <View style={styles.kit}>
        <View style={styles.crossWide} />
        <View style={styles.crossTall} />
      </View>
      <View style={styles.tag}>
        <Icon name="call" size={16} color={colors.ink} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fan: { width: 108, height: 80 },
  card: { position: 'absolute', top: 10, width: 48, height: 64, borderRadius: radius.input, alignItems: 'center', justifyContent: 'center' },
  back: { left: 6, backgroundColor: colors.ticket, transform: [{ rotate: '-12deg' }] },
  side: { right: 6, backgroundColor: colors.soft, transform: [{ rotate: '12deg' }] },
  front: { left: 30, top: 6, backgroundColor: colors.cobalt },
  bag: { width: 92, height: 92, marginRight: space.xs },
  handle: { position: 'absolute', left: 24, top: 4, width: 36, height: 24, borderWidth: 6, borderColor: colors.ink, borderTopLeftRadius: radius.input, borderTopRightRadius: radius.input },
  case: { position: 'absolute', left: 8, top: 22, width: 68, height: 60, borderRadius: radius.input, backgroundColor: colors.cobalt, flexDirection: 'row', justifyContent: 'space-evenly' },
  stripe: { width: 6, backgroundColor: colors.onDarkSoft },
  kit: { position: 'absolute', left: 8, top: 22, width: 68, height: 60, borderRadius: radius.input, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
  crossWide: { position: 'absolute', width: 32, height: 10, backgroundColor: colors.onAccent },
  crossTall: { position: 'absolute', width: 10, height: 32, backgroundColor: colors.onAccent },
  tag: { position: 'absolute', right: 0, top: 36, width: 30, height: 38, borderRadius: radius.input, backgroundColor: colors.ticket, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '14deg' }] },
  wheel: { position: 'absolute', top: 82, width: 12, height: 8, backgroundColor: colors.ink, borderBottomLeftRadius: space.xs, borderBottomRightRadius: space.xs },
  wheelLeft: { left: 18 },
  wheelRight: { left: 54 }
});
