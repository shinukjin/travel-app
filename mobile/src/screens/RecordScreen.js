import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLayout } from '../layout';
import { colors, space } from '../theme';
import { BackHeader, SegmentSwitch } from '../ui';
import MemoScreen from './MemoScreen';
import MemoriesScreen from './MemoriesScreen';

const TABS = [
  { id: 'memo', label: '메모' },
  { id: 'memories', label: '사진' }
];

/** 기록 — 메모와 사진. params.section 으로 처음 보여 줄 쪽을 정한다 */
export default function RecordScreen() {
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const section = route.params?.section;
  const [tab, setTab] = useState(section === 'memories' ? 'memories' : 'memo');

  useEffect(() => {
    if (TABS.some((t) => t.id === section)) setTab(section);
  }, [section]);

  const frame =
    layout.width > layout.contentMaxWidth
      ? { maxWidth: layout.contentMaxWidth, width: '100%', alignSelf: 'center' }
      : null;

  return (
    <View style={styles.root}>
      <View style={[styles.head, frame, { paddingTop: insets.top + space.sm, paddingHorizontal: layout.gutter }]}>
        <View style={styles.back}>
          <BackHeader />
        </View>
        <SegmentSwitch options={TABS} value={tab} onChange={setTab} />
      </View>
      <View style={styles.body}>{tab === 'memo' ? <MemoScreen embed /> : <MemoriesScreen embed />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  back: { flex: 1 },
  body: { flex: 1, minHeight: 0 }
});
