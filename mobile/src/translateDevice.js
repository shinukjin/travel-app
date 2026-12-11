import { requireOptionalNativeModule } from 'expo';

// 웹이나 이 모듈이 빠진 이전 빌드에서는 null — 번역 버튼을 감춘다
const native = requireOptionalNativeModule('MlkitTranslate');

export const supported = !!native;

/** 한국어 문장을 target 언어('es' 등)로 */
export const translate = (text, target) => native.translate(text, 'ko', target);
