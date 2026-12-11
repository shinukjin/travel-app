import { StyleSheet, View } from 'react-native';
import { useLayout } from '../../layout';
import { Text } from '../../Text';
import { colors, formatRange, radius, space, type } from '../../theme';

/** 주고받는 인사말 풍선 — 포르투갈어·스페인어·한국어 */
const BUBBLES = [
  { text: 'Olá', style: 'first', textStyle: 'firstText' },
  { text: '¡Hola!', style: 'second', textStyle: 'secondText' },
  { text: '안녕', style: 'third', textStyle: 'thirdText' }
];

/** 회화 화면 상단: 티켓 화면과 같은 형식 — 큰 문장과 여행, 오른쪽에 말풍선 그림 */
export function PhraseHeader({ trip, count }) {
  const { textScale } = useLayout();
  const headline = count ? `문장 ${count}개를\n담아 뒀어요` : '문장을\n적어 두세요';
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
      <View style={{ width: 108 * textScale, height: 92 * textScale }}>
        {BUBBLES.map((bubble) => (
          <View key={bubble.text} style={[styles.bubble, styles[bubble.style]]}>
            <Text style={[styles.bubbleText, styles[bubble.textStyle]]}>{bubble.text}</Text>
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
  // 위치는 비율로 둬서 글자 배율이 커져도 풍선끼리의 간격이 유지된다
  bubble: { position: 'absolute', paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.sheet },
  bubbleText: { fontSize: 15, fontWeight: '700' },
  first: { left: 0, top: '0%', backgroundColor: colors.ticket, borderBottomLeftRadius: space.xs, transform: [{ rotate: '-8deg' }] },
  firstText: { color: colors.ink },
  second: { right: 0, top: '31%', backgroundColor: colors.cobalt, borderBottomRightRadius: space.xs },
  secondText: { color: colors.onAccent },
  third: { left: '12%', top: '64%', backgroundColor: colors.soft, borderBottomLeftRadius: space.xs, transform: [{ rotate: '6deg' }] },
  thirdText: { color: colors.cobalt }
});
