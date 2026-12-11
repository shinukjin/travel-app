import { StyleSheet, View } from 'react-native';
import { Text } from '../../Text';
import { colors, radius, space, type } from '../../theme';
import { Button, EmptyState, Icon, ListRow } from '../../ui';

/** 여행이 하나도 없을 때 */
export function Onboarding({ onCreate }) {
  return <EmptyState message="여행을 만들면 오늘 일정이 여기에 나타나요." actionLabel="여행 만들기" onAction={onCreate} />;
}

/** 일정이 없는 날: 안내와 추가 버튼을 한 카드 가운데에 */
export function EmptyDay({ dayIndex, onAdd }) {
  return (
    <View style={styles.empty}>
      <View style={styles.badge}>
        <Icon name="map-outline" size={28} color={colors.cobalt} />
      </View>
      <View style={styles.emptyText}>
        <Text style={styles.emptyTitle}>아직 계획이 없어요</Text>
        <Text style={styles.emptySub}>{`DAY ${dayIndex}에 가고 싶은 곳을 담아 보세요`}</Text>
      </View>
      <View style={styles.emptyButton}>
        <Button label="장소 추가" icon="add" onPress={onAdd} />
      </View>
    </View>
  );
}

/** 여행 후: 요약과 기록 입구 */
export function RecapBlock({ stats, onRecord }) {
  return (
    <View style={styles.recap}>
      <View style={styles.stats}>
        {stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <Text style={styles.statNumber}>{s.value}</Text>
            <Text style={type.caption}>{s.label}</Text>
          </View>
        ))}
      </View>
      <ListRow icon="images-outline" title="남긴 기록 보기" onPress={onRecord} />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: space.md, padding: space.xl, borderRadius: radius.sheet, backgroundColor: colors.soft },
  badge: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  emptyText: { alignItems: 'center', gap: space.xs },
  emptyTitle: { ...type.section, textAlign: 'center' },
  emptySub: { ...type.meta, textAlign: 'center' },
  emptyButton: { alignSelf: 'stretch', marginTop: space.xs },
  recap: { gap: space.sm },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, gap: 2 },
  statNumber: { ...type.section, fontVariant: ['tabular-nums'] }
});
