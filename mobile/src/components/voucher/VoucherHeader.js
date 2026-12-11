import { StyleSheet, View } from 'react-native';
import { Text } from '../../Text';
import { colors, formatRange, radius, space, type } from '../../theme';
import { Icon } from '../../ui';

/** 겹쳐 쥔 티켓 세 장 (항공·호텔·입장권) — 뒤에서 앞 순서 */
const FAN = [
  { icon: 'bed', style: 'back', color: colors.ink },
  { icon: 'ticket', style: 'side', color: colors.cobalt },
  { icon: 'airplane', style: 'front', color: colors.onAccent }
];

/** 티켓 화면 상단: 상자 없이 큰 문장과 여행, 오른쪽에 겹친 티켓 그림 */
export function VoucherHeader({ trip, count }) {
  const headline = count ? `티켓 ${count}장을\n담아 뒀어요` : '티켓을\n모아 두세요';
  const range = trip ? formatRange(trip.startDate, trip.endDate) : '';
  return (
    <View
      style={styles.root}
      accessible
      accessibilityRole="header"
      accessibilityLabel={[headline.replace('\n', ' '), trip?.title, range].filter(Boolean).join(', ')}
    >
      <View style={styles.text}>
        <Text style={styles.headline}>{headline}</Text>
        {trip ? (
          <Text style={type.meta} numberOfLines={1}>
            {`${trip.title}  ${range}`}
          </Text>
        ) : null}
      </View>
      <View style={styles.fan}>
        {FAN.map((card) => (
          <View key={card.icon} style={[styles.card, styles[card.style]]}>
            <Icon name={card.icon} size={22} color={card.color} />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  text: { flex: 1, gap: space.sm },
  headline: { ...type.title },
  fan: { width: 108, height: 80 },
  card: { position: 'absolute', top: 10, width: 48, height: 64, borderRadius: radius.input, alignItems: 'center', justifyContent: 'center' },
  back: { left: 6, backgroundColor: colors.ticket, transform: [{ rotate: '-12deg' }] },
  side: { right: 6, backgroundColor: colors.soft, transform: [{ rotate: '12deg' }] },
  front: { left: 30, top: 6, backgroundColor: colors.cobalt }
});
