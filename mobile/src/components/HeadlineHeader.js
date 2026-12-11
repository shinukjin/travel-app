import { StyleSheet, View } from 'react-native';
import { Text } from '../Text';
import { formatRange, space, type } from '../theme';

/** 화면 상단: 상자 없이 큰 문장과 여행, 오른쪽에 그림(children). 티켓·회화 화면과 같은 형식 */
export function HeadlineHeader({ headline, trip, sub, children }) {
  const range = trip ? formatRange(trip.startDate, trip.endDate) : '';
  return (
    <View
      style={styles.root}
      accessible
      accessibilityRole="header"
      accessibilityLabel={[headline.replace('\n', ' '), sub, trip?.title, range].filter(Boolean).join(', ')}
    >
      <View style={styles.text}>
        <Text style={styles.headline}>{headline}</Text>
        {sub ? <Text style={type.meta}>{sub}</Text> : null}
        {trip ? (
          <Text style={type.meta} numberOfLines={1}>
            {`${trip.title}  ${range}`}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  text: { flex: 1, gap: space.sm },
  headline: { ...type.title }
});
