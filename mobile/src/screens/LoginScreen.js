import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../Text';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../AuthContext';
import { supabaseConfigured } from '../supabase';
import { APP_VERSION_LABEL } from '../appVersion';
import { colors, radius, space, type } from '../theme';
import { Button, Icon, SegmentSwitch } from '../ui';

const MIN_PASSWORD = 8;
const MODES = [
  { id: 'login', label: '로그인' },
  { id: 'signup', label: '회원가입' }
];

/** 이름 붙은 입력칸 — 포커스되면 테두리가 강조된다 */
function Field({ label, focused, right, children }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputBox, focused && styles.inputBoxFocus]}>
        {children}
        {right}
      </View>
    </View>
  );
}

/** 이메일 로그인 / 회원가입 — 계정별로 데이터가 분리된다 */
export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { signIn, signUp } = useAuth();
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focus, setFocus] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const signup = mode === 'signup';
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
  const passwordOk = signup ? password.length >= MIN_PASSWORD : password.length > 0;
  const confirmOk = !signup || (confirm.length > 0 && confirm === password);
  const canSubmit = supabaseConfigured && emailOk && passwordOk && confirmOk && !busy;

  function switchMode(next) {
    setMode(next);
    setError('');
    setNotice('');
    setConfirm('');
  }

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (signup) {
        const { needsConfirm } = await signUp(email, password);
        if (needsConfirm) {
          // 이메일 확인이 켜져 있으면 메일의 링크를 누른 뒤 로그인해야 한다
          setNotice('가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요.');
          setMode('login');
          setConfirm('');
        }
        // 확인이 꺼져 있으면 가입과 동시에 로그인되어 이 화면은 사라진다
      } else {
        await signIn(email, password);
      }
    } catch (e) {
      setError(e.message || (signup ? '가입에 실패했어요.' : '로그인에 실패했어요.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: Math.max(insets.top, space.lg) + space.xxl, paddingBottom: Math.max(insets.bottom, space.xl) }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Honeymoon Guide</Text>
        <SegmentSwitch options={MODES} value={mode} onChange={switchMode} />

          {!supabaseConfigured ? (
            <View style={styles.warn}>
              <Icon name="warning-outline" size={18} color={colors.ink} />
              <Text style={styles.warnText}>Supabase 설정이 없어요. 루트 .env 에 SUPABASE_URL, SUPABASE_ANON_KEY 를 넣고 앱을 다시 시작해 주세요.</Text>
            </View>
          ) : null}

          {notice ? (
            <View style={styles.notice}>
              <Icon name="mail-outline" size={18} color={colors.success} />
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <Field label="이메일" focused={focus === 'email'}>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocus('email')}
                onBlur={() => setFocus('')}
                placeholder="name@example.com"
                placeholderTextColor={colors.sub}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="username"
                autoComplete="email"
                accessibilityLabel="이메일"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
            </Field>

            <View>
              <Field
                label={`비밀번호${signup ? ` (${MIN_PASSWORD}자 이상)` : ''}`}
                focused={focus === 'password'}
                right={
                  <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.eye} accessibilityRole="button" accessibilityLabel={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}>
                    <Icon name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.sub} />
                  </Pressable>
                }
              >
                <TextInput
                  ref={passwordRef}
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocus('password')}
                  onBlur={() => setFocus('')}
                  placeholder="비밀번호"
                  accessibilityLabel="비밀번호"
                  placeholderTextColor={colors.sub}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  textContentType={signup ? 'newPassword' : 'password'}
                  autoComplete={signup ? 'new-password' : 'password'}
                  returnKeyType={signup ? 'next' : 'go'}
                  onSubmitEditing={() => (signup ? confirmRef.current?.focus() : submit())}
                />
              </Field>
              {signup && password.length > 0 && password.length < MIN_PASSWORD ? (
                <Text style={styles.hint}>{MIN_PASSWORD - password.length}자 더 입력해 주세요</Text>
              ) : null}
            </View>

            {signup ? (
              <View>
                <Field label="비밀번호 확인" focused={focus === 'confirm'}>
                  <TextInput
                    ref={confirmRef}
                    style={styles.input}
                    value={confirm}
                    onChangeText={setConfirm}
                    onFocus={() => setFocus('confirm')}
                    onBlur={() => setFocus('')}
                    placeholder="비밀번호를 한 번 더"
                    accessibilityLabel="비밀번호 확인"
                    placeholderTextColor={colors.sub}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    textContentType="newPassword"
                    returnKeyType="go"
                    onSubmitEditing={submit}
                  />
                </Field>
                {confirm.length > 0 && confirm !== password ? <Text style={styles.hintError}>비밀번호가 서로 달라요</Text> : null}
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorBox}>
                <Icon name="alert-circle-outline" size={18} color={colors.danger} />
                <Text style={styles.error}>{error}</Text>
              </View>
            ) : null}

            <Button label={busy ? '확인 중…' : signup ? '가입하기' : '로그인'} onPress={submit} disabled={!canSubmit} />
          </View>

        <Text style={styles.foot}>
          {signup ? '계정마다 여행 데이터가 따로 저장돼요.\n부부가 함께 보려면 한 계정을 같이 쓰세요.' : '처음이라면 위의 회원가입에서 계정을 만들어 주세요.'}
        </Text>
        <Text style={styles.version}>{APP_VERSION_LABEL}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1, paddingHorizontal: space.xl, gap: space.lg, width: '100%', maxWidth: 480, alignSelf: 'center' },
  title: { ...type.title },
  warn: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.input, backgroundColor: colors.next },
  warnText: { flex: 1, fontSize: 13, lineHeight: 19, color: colors.ink },
  notice: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.input, backgroundColor: colors.soft },
  noticeText: { flex: 1, fontSize: 15, lineHeight: 21, color: colors.success, fontWeight: '600' },

  form: { gap: space.lg },
  field: { gap: 6 },
  label: { ...type.caption },
  inputBox: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingLeft: space.md, borderRadius: radius.input, borderWidth: 1, borderColor: colors.control },
  inputBoxFocus: { borderColor: colors.cobalt, borderWidth: 2 },
  input: { flex: 1, minHeight: 50, fontSize: 17, color: colors.ink, paddingVertical: 0 },
  eye: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  hint: { ...type.caption, marginTop: 6 },
  hintError: { fontSize: 13, color: colors.danger, fontWeight: '600', marginTop: 6 },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.input, backgroundColor: colors.dangerSoft },
  error: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.danger, lineHeight: 21 },

  foot: { ...type.caption },
  version: { ...type.caption, textAlign: 'center' }
});
