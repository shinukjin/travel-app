import { Pressable, StyleSheet, View } from 'react-native';
import { dayPlaceLabel } from '../../dayLocation';
import { Text } from '../../Text';
import { colors, space, TOUCH } from '../../theme';
import { Icon } from '../../ui';

/** DAY 낱장 아래 한 줄: 그날의 나라·도시. 누르면 고른다 */
export function DayPlaceRow({ day, onPickPlace }) {
  const label = dayPlaceLabel(day);
  return (
    <View style={styles.root}>
      <Pressable
        onPress={onPickPlace}
        style={({ pressed }) => [styles.place, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={label ? `DAY ${day.dayIndex} 위치 ${label}, 바꾸기` : `DAY ${day.dayIndex} 나라와 도시 고르기`}
      >
        <Icon name="location-outline" size={18} color={colors.cobalt} />
        <Text style={[styles.label, !label && styles.empty]} numberOfLines={1}>
          {label || '나라·도시 고르기'}
        </Text>
        <Icon name="chevron-down" size={16} color={colors.sub} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row' },
  place: { flex: 1, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  label: { flexShrink: 1, fontSize: 17, fontWeight: '700', color: colors.ink },
  empty: { fontWeight: '600', color: colors.sub },
  pressed: { opacity: 0.6 }
});
