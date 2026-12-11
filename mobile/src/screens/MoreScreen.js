import { Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { HeadlineHeader } from '../components/HeadlineHeader';
import { FanArt } from '../components/headerArt';
import { TicketCard } from '../components/TicketCard';
import { useGuide } from '../GuideContext';
import { Text } from '../Text';
import { colors, radius, space } from '../theme';
import { MORE_ITEMS, STACK_ROUTES } from '../tools';
import { Icon, Screen } from '../ui';

/** 여행 중에 자주 여는 메뉴 — 나머지는 준비·관리 */
const NOW = [STACK_ROUTES.exchange, STACK_ROUTES.emergency, STACK_ROUTES.expense, STACK_ROUTES.record];

const GROUPS = [
  { title: '여행 중에', items: MORE_ITEMS.filter((item) => NOW.includes(item.route)) },
  { title: '준비와 관리', items: MORE_ITEMS.filter((item) => !NOW.includes(item.route)) }
];

export default function MoreScreen() {
  const navigation = useNavigation();
  const { trip } = useGuide();
  return (
    <Screen scroll contentStyle={styles.body}>
      <HeadlineHeader headline={'필요한 걸\n골라 보세요'} trip={trip}>
        <FanArt icons={['share-social', 'settings', 'bag-check']} />
      </HeadlineHeader>
      {GROUPS.map((group) => (
        <TicketCard
          key={group.title}
          top={<Text style={styles.title}>{group.title}</Text>}
          bottom={
            <View style={styles.grid}>
              {group.items.map((item) => (
                <Pressable
                  key={item.route}
                  onPress={() => navigation.navigate(item.route)}
                  style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                >
                  <Icon name={item.icon} size={24} color={colors.cobalt} />
                  <Text style={styles.label}>{item.label}</Text>
                </Pressable>
              ))}
            </View>
          }
        />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingTop: space.xs },
  // 두 칸씩. 홀수면 마지막 칸이 한 줄을 채운다
  tile: { flexGrow: 1, flexBasis: '45%', minHeight: 84, justifyContent: 'space-between', gap: space.sm, padding: space.md, borderRadius: radius.input, backgroundColor: colors.soft },
  pressed: { opacity: 0.6 },
  label: { fontSize: 15, fontWeight: '700', color: colors.ink }
});
