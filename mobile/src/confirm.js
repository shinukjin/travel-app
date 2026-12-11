import { Alert, Platform } from 'react-native';

/** 되돌릴 수 없는 작업 확인. 웹에서는 Alert 버튼이 동작하지 않아 window.confirm 을 쓴다 */
export function confirm(title, message, onOk, okLabel = '삭제') {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n${message}`)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: '취소', style: 'cancel' },
    { text: okLabel, style: 'destructive', onPress: onOk }
  ]);
}
