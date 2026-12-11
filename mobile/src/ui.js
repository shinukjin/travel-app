import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from './Text';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { travelLeg } from './route';
import { useLayout } from './layout';
import { colors, contentPad, formatRange, radius, space, TAB_BAR_BASE, TOUCH, type } from './theme';

export function Icon({ name, size = 20, color = colors.ink }) {
  const { scale } = useLayout();
  return <Ionicons name={name} size={size * scale} color={color} />;
}

/** 장소 사이 이동 시간·거리 (직선거리 추정). 누르면 경로가 열린다 */
export function TravelLeg({ from, to }) {
  const leg = travelLeg(from, to);
  if (!leg) return null;
  return (
    <Pressable
      onPress={() => Linking.openURL(leg.url)}
      style={({ pressed }) => [styles.leg, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${leg.label} 길찾기`}
    >
      <Icon name={leg.walk ? 'walk-outline' : 'car-outline'} size={16} color={colors.sub} />
      <Text style={styles.legLabel}>{leg.label}</Text>
      <Text style={styles.legLink}>길찾기</Text>
    </Pressable>
  );
}

export function shortTitle(title) {
  return String(title || '').replace(/\s*신혼여행\s*$/, '') || title;
}

/**
 * 화면 틀. tabBar=false 는 하단 탭이 없는 Stack 화면, inHub 는 위에 이미 헤더가 있는 경우.
 */
export function Screen({ children, scroll = false, contentStyle, style, inHub = false, fullBleed = false, tabBar = true, scrollRef, footer, ...rest }) {
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const gutter = fullBleed ? space.lg : layout.gutter;
  const pad = contentPad(insets.bottom, inHub ? 0 : insets.top, gutter, tabBar);
  const frame =
    fullBleed || layout.width <= layout.contentMaxWidth
      ? null
      : { maxWidth: layout.contentMaxWidth, width: '100%', alignSelf: 'center' };
  const layoutStyle = [styles.screen, style];
  if (scroll && footer !== undefined) {
    // footer 는 내용 길이와 상관없이 하단 탭 바로 위에 고정한다
    return (
      <View style={layoutStyle}>
        <ScrollView
          ref={scrollRef}
          style={styles.screen}
          contentContainerStyle={[pad, frame, styles.gap, footer && styles.aboveFooter, contentStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          {...rest}
        >
          {children}
        </ScrollView>
        {footer ? (
          <View style={[styles.footer, frame, { paddingHorizontal: gutter, marginBottom: tabBar ? TAB_BAR_BASE + insets.bottom : insets.bottom }]}>
            {footer}
          </View>
        ) : null}
      </View>
    );
  }
  if (scroll) {
    return (
      <ScrollView
        ref={scrollRef}
        style={layoutStyle}
        contentContainerStyle={[pad, frame, styles.gap, contentStyle]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        {...rest}
      >
        {children}
      </ScrollView>
    );
  }
  return <View style={[layoutStyle, pad, frame, styles.gap, contentStyle]}>{children}</View>;
}

/** 뒤로 버튼과 화면 제목 */
export function BackHeader({ title }) {
  const navigation = useNavigation();
  return (
    <View style={styles.backRow}>
      <Pressable
        onPress={() => navigation.goBack()}
        style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="뒤로"
      >
        <Icon name="chevron-back" size={24} color={colors.ink} />
      </Pressable>
      {title ? (
        <Text style={styles.backTitle} numberOfLines={1}>
          {title}
        </Text>
      ) : null}
    </View>
  );
}

/** 카드로 감싸지 않는 목록 줄 (최소 60) */
export function ListRow({ icon, title, sub, right, onPress, accessibilityLabel }) {
  const body = (
    <>
      {icon ? <Icon name={icon} size={22} color={colors.ink} /> : null}
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle} numberOfLines={2}>
          {title}
        </Text>
        {sub ? <Text style={type.meta}>{sub}</Text> : null}
      </View>
      {right !== undefined ? right : onPress ? <Icon name="chevron-forward" size={18} color={colors.sub} /> : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || [title, sub].filter(Boolean).join(', ')}
    >
      {body}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, icon, accessibilityLabel, accessibilityRole = 'button' }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}
      accessibilityRole={accessibilityRole}
      accessibilityState={accessibilityRole === 'switch' ? { checked: Boolean(selected) } : { selected: Boolean(selected) }}
      accessibilityLabel={accessibilityLabel || label}
    >
      {icon ? <Icon name={icon} size={16} color={selected ? colors.onAccent : colors.ink} /> : null}
      <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

/** 작은 전환 버튼 — 보이는 높이 34, 터치 영역 60x48 */
export function SegmentSwitch({ options, value, onChange }) {
  return (
    <View style={styles.seg}>
      {options.map((option, index) => {
        const on = option.id === value;
        return (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            style={styles.segTouch}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={option.label}
          >
            <View
              style={[
                styles.segFace,
                index === 0 && styles.segFirst,
                index === options.length - 1 && styles.segLast,
                on && styles.segFaceOn
              ]}
            >
              <Text style={[styles.segText, on && styles.segTextOn]}>{option.label}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** 빈 화면: 한 문장과 버튼 하나 */
export function EmptyState({ message, actionLabel, onAction }) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyMessage}>{message}</Text>
      {actionLabel ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

/** 하단 고정 줄. 보조 동작은 왼쪽(children), 추가 버튼은 어느 화면에서나 오른쪽 */
export function ActionBar({ children, addLabel, addIcon = 'add', onAdd }) {
  return (
    <View style={styles.actionBar}>
      {children}
      {addLabel && onAdd ? (
        <View style={styles.addSlot}>
          <Button label={addLabel} icon={addIcon} onPress={onAdd} />
        </View>
      ) : null}
    </View>
  );
}

export function Empty({ message = '없음' }) {
  return (
    <View style={styles.empty}>
      <Text style={type.meta}>{message}</Text>
    </View>
  );
}

const BUTTON = {
  primary: { box: 'btnPrimary', text: 'btnTextPrimary', color: colors.onAccent },
  secondary: { box: 'btnSecondary', text: 'btnTextSecondary', color: colors.cobalt },
  text: { box: 'btnPlain', text: 'btnTextSecondary', color: colors.cobalt },
  danger: { box: 'btnDanger', text: 'btnTextDanger', color: colors.danger }
};

export function Button({ label, onPress, variant = 'primary', disabled, icon, accessibilityLabel }) {
  const kind = BUTTON[variant === 'ghost' ? 'secondary' : variant] || BUTTON.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.btn, styles[kind.box], pressed && styles.pressed, disabled && styles.btnDisabled]}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      accessibilityLabel={accessibilityLabel || label}
    >
      {icon ? <Icon name={icon} size={20} color={disabled ? colors.sub : kind.color} /> : null}
      {label ? <Text style={[styles.btnText, styles[kind.text], disabled && styles.btnTextDisabled]}>{label}</Text> : null}
    </Pressable>
  );
}

export function Field({ label, value, onChangeText, multiline, placeholder, ...rest }) {
  return (
    <View style={styles.field}>
      {label ? <Text style={type.caption}>{label}</Text> : null}
      <TextInput
        style={[styles.fieldInput, multiline && styles.fieldArea]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.sub}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        accessibilityLabel={label || placeholder}
        {...rest}
      />
    </View>
  );
}

export function Surface({ children, style, inset = true }) {
  return <View style={[styles.surface, inset && styles.surfaceInset, style]}>{children}</View>;
}

/** 지금 보고 있는 여행 표시 — 여행 선택은 오늘 화면에서 한다 */
export function TripLabel({ trip }) {
  if (!trip) return null;
  const range = formatRange(trip.startDate, trip.endDate);
  return (
    <Text style={type.caption} numberOfLines={1}>
      {[trip.title, range].filter(Boolean).join(' · ')}
    </Text>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: colors.bg },
  gap: { gap: space.lg },
  actionBar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  addSlot: { marginLeft: 'auto' },
  aboveFooter: { paddingBottom: space.lg },
  footer: { borderTopWidth: 1, borderTopColor: colors.hair, paddingVertical: space.xs, backgroundColor: colors.bg },
  pressed: { opacity: 0.6 },

  backRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginLeft: -space.md },
  backBtn: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  backTitle: { ...type.title, flex: 1 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 60,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.hair
  },
  rowPressed: { backgroundColor: colors.soft },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 17, fontWeight: '600', color: colors.ink },

  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: TOUCH,
    minWidth: TOUCH,
    paddingHorizontal: space.lg,
    borderRadius: radius.input,
    backgroundColor: colors.soft
  },
  chipOn: { backgroundColor: colors.cobalt },
  chipText: { fontSize: 15, fontWeight: '600', color: colors.ink },
  chipTextOn: { color: colors.onAccent, fontWeight: '700' },

  seg: { flexDirection: 'row' },
  segTouch: { minWidth: 60, height: TOUCH, justifyContent: 'center' },
  segFace: { height: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md, backgroundColor: colors.soft },
  segFirst: { borderTopLeftRadius: radius.input, borderBottomLeftRadius: radius.input },
  segLast: { borderTopRightRadius: radius.input, borderBottomRightRadius: radius.input },
  segFaceOn: { backgroundColor: colors.cobalt },
  segText: { fontSize: 15, fontWeight: '600', color: colors.ink },
  segTextOn: { color: colors.onAccent, fontWeight: '700' },

  emptyState: { gap: space.lg, paddingVertical: space.xl, alignItems: 'flex-start' },
  emptyMessage: { ...type.body },
  empty: { paddingVertical: space.xl },

  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.button,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    minHeight: TOUCH,
    minWidth: TOUCH
  },
  btnPrimary: { backgroundColor: colors.cobalt, minHeight: 52 },
  btnSecondary: { backgroundColor: colors.soft },
  btnPlain: { paddingHorizontal: space.sm },
  btnDanger: { backgroundColor: colors.dangerSoft },
  // 흐리게 하지 않고 바탕을 빼서, 햇빛 아래에서도 글씨가 읽히게 한다
  btnDisabled: { backgroundColor: colors.soft },
  btnText: { fontSize: 15, fontWeight: '600' },
  btnTextPrimary: { color: colors.onAccent, fontSize: 17, fontWeight: '700' },
  btnTextSecondary: { color: colors.cobalt },
  btnTextDanger: { color: colors.danger },
  btnTextDisabled: { color: colors.sub },

  field: { gap: space.sm },
  fieldInput: {
    minHeight: TOUCH,
    fontSize: 17,
    color: colors.ink,
    paddingVertical: space.md,
    paddingHorizontal: space.md,
    borderRadius: radius.input,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.control
  },
  fieldArea: { minHeight: 120, textAlignVertical: 'top' },

  surface: { backgroundColor: colors.bg, borderRadius: radius.block, overflow: 'hidden', borderWidth: 1, borderColor: colors.hair },
  surfaceInset: { padding: space.lg },

  leg: { flexDirection: 'row', alignItems: 'center', gap: space.sm, alignSelf: 'flex-start', minHeight: TOUCH, marginLeft: space.lg },
  legLabel: { fontSize: 13, color: colors.sub },
  legLink: { fontSize: 13, fontWeight: '700', color: colors.cobalt }
});
