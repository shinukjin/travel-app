import { StyleSheet, Text as RNText, TextInput as RNTextInput } from 'react-native';
import { withFont } from './fonts';
import { useLayout } from './layout';
import { MAX_FONT_MULTIPLIER, scaleText } from './scale';

/** Pretendard 적용 + 창 폭에 맞춘 글자 크기 */
function useTextStyle(style) {
  const { scale } = useLayout();
  return withFont(scaleText(StyleSheet.flatten(style) || {}, scale));
}

/** 모든 텍스트에 Pretendard를 적용하는 래퍼 (react-native의 Text/TextInput 대체) */
export function Text({ style, ...rest }) {
  return <RNText maxFontSizeMultiplier={MAX_FONT_MULTIPLIER} {...rest} style={useTextStyle(style)} />;
}

export function TextInput({ style, ...rest }) {
  return <RNTextInput maxFontSizeMultiplier={MAX_FONT_MULTIPLIER} {...rest} style={useTextStyle(style)} />;
}
