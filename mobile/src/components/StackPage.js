import { StyleSheet } from 'react-native';
import { Text } from '../Text';
import { type } from '../theme';
import { BackHeader, Screen } from '../ui';

/** 제목이 있는 화면. back=true 는 Stack 화면(뒤로 버튼, 탭바 없음), back=false 는 탭 화면. */
export function StackPage({ title, children, contentStyle, back = true, footer, scrollRef }) {
  return (
    <Screen scroll tabBar={!back} contentStyle={contentStyle} footer={footer} scrollRef={scrollRef}>
      {back ? <BackHeader title={title} /> : title ? <Text style={styles.title}>{title}</Text> : null}
      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...type.title }
});
