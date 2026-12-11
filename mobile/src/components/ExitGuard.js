import { useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';
import { confirm } from '../confirm';

/** 안드로이드: 더 돌아갈 화면이 없을 때 뒤로 가기를 누르면 바로 나가지 않고 묻는다 */
export function ExitGuard({ navigationRef }) {
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      // 돌아갈 화면(또는 첫 탭)이 남아 있으면 내비게이션에 맡긴다
      if (navigationRef.isReady() && navigationRef.canGoBack()) return false;
      confirm('앱을 나갈까요?', '', () => BackHandler.exitApp(), '나가기');
      return true;
    });
    return () => sub.remove();
  }, [navigationRef]);
  return null;
}
