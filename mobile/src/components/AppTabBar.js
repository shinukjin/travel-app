import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../Text';
import { useLayout } from '../layout';
import { MAIN_TAB_ICONS } from '../tabNav';
import { colors, tabBarStyleForInset } from '../theme';
import { Icon } from '../ui';

function TabButton({ route, focused, descriptors, navigation }) {
  const { options } = descriptors[route.key];
  const label = options.tabBarLabel ?? options.title ?? route.name;
  const text = typeof label === 'string' ? label : route.name;
  const pair = MAIN_TAB_ICONS[route.name] || ['ellipse-outline', 'ellipse'];
  // 선택은 색·채움 아이콘·굵기 세 가지로 구분한다
  const color = focused ? colors.cobalt : colors.sub;

  const onPress = () => {
    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true
    });
    if (!focused && !event.defaultPrevented) {
      navigation.navigate(route.name);
    }
  };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={text}
    >
      <Icon name={focused ? pair[1] : pair[0]} size={24} color={color} />
      <Text style={[styles.label, focused && styles.labelOn, { color }]} numberOfLines={1}>
        {text}
      </Text>
    </Pressable>
  );
}

export function AppTabBar({ state, descriptors, navigation, insets }) {
  const layout = useLayout();
  const barStyle = tabBarStyleForInset(insets.bottom, layout.tabSideInset);

  return (
    <View style={barStyle}>
      <View style={styles.row}>
        {state.routes.map((route, index) => (
          <TabButton
            key={route.key}
            route={route}
            focused={state.index === index}
            descriptors={descriptors}
            navigation={navigation}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'stretch' },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2 },
  pressed: { opacity: 0.6 },
  label: { fontSize: 13, fontWeight: '600' },
  labelOn: { fontWeight: '700' }
});
