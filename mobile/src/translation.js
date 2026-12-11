/** ML Kit 번역 언어 코드와 다른 음성 언어 코드 */
const ALIAS = { nb: 'no', fil: 'tl' };

/** 음성 언어('es-ES')에서 번역할 언어('es'). 번역할 필요가 없거나 모르면 '' */
export function translateLanguage(locale) {
  const code = String(locale || '').split('-')[0].toLowerCase();
  if (!code || code === 'ko') return '';
  return ALIAS[code] || code;
}
