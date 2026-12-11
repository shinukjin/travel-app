/** 회화 자동 번역 — 구글 ML Kit 기기 번역 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { translateLanguage } from '../src/translation.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('음성 언어에서 번역 언어 코드를 고른다', () => {
  assert.equal(translateLanguage('es-ES'), 'es');
  assert.equal(translateLanguage('pt-PT'), 'pt');
  assert.equal(translateLanguage('nb-NO'), 'no');
  assert.equal(translateLanguage('fil-PH'), 'tl');
  assert.equal(translateLanguage('ko-KR'), '');
  assert.equal(translateLanguage(''), '');
});

test('안드로이드 로컬 모듈이 ML Kit 번역을 쓴다', () => {
  const config = JSON.parse(read('modules/mlkit-translate/expo-module.config.json'));
  assert.deepEqual(config.android.modules, ['expo.modules.mlkittranslate.MlkitTranslateModule']);
  assert.match(read('modules/mlkit-translate/android/build.gradle'), /com\.google\.mlkit:translate:17\.0\.3/);
  const kt = read('modules/mlkit-translate/android/src/main/java/expo/modules/mlkittranslate/MlkitTranslateModule.kt');
  assert.match(kt, /Name\("MlkitTranslate"\)/);
  assert.match(kt, /downloadModelIfNeeded/);
  assert.match(kt, /translator\.close\(\)/);
  assert.match(read('src/translateDevice.js'), /requireOptionalNativeModule\('MlkitTranslate'\)/);
});

test('회화 입력에 번역 버튼과 출처 표시, 현지어가 비면 번역해서 저장', () => {
  const src = read('src/screens/PhraseScreen.js');
  assert.match(src, /Google로 번역/);
  assert.match(src, /powered by Google Translate/);
  assert.match(src, /translator\.supported/);
  assert.match(src, /if \(!l\) \{/);
});
