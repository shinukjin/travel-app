/**
 * 연결이 안 될 때도 이전에 로그인한 사람은 저장해 둔 정보를 볼 수 있게 하는 규칙.
 * 다른 모듈에 의존하지 않아 node 로 바로 검사한다.
 */

/** supabase 가 저장해 둔 세션 문자열에서 로그인한 사람만 꺼낸다 (없거나 깨졌으면 null) */
export function offlineSession(raw) {
  try {
    const user = JSON.parse(raw)?.user;
    return user?.id ? { user, offline: true } : null;
  } catch {
    return null;
  }
}

/** getSession 결과로 쓸 세션. 연결 실패일 때만 저장해 둔 로그인을 유지한다 */
export function sessionAfterCheck({ session, error }, saved) {
  if (session) return session;
  return error?.name === 'AuthRetryableFetchError' ? saved : null;
}

/** 로그인 상태 알림에 따른 세션. undefined 면 지금 상태를 그대로 둔다 */
export function sessionAfterEvent(event, next) {
  if (next) return next;
  return event === 'SIGNED_OUT' ? null : undefined;
}

/** 로그인 토큰 없이(anon 키로) 나가는 데이터 요청인지 */
export function isAnonymousDataRequest(url, authorization, anonKey) {
  return String(url).includes('/rest/v1/') && (!authorization || authorization === `Bearer ${anonKey}`);
}
