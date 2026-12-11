import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../Text';
import { colors, radius, space, TOUCH, type } from '../../theme';
import { Icon } from '../../ui';
import { fileSizeLabel } from '../../voucherFiles';

function Action({ icon, label, color, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={20} color={color} />
    </Pressable>
  );
}

/** 티켓의 PDF 목록. 이름을 누르면 열린다. onShare·onOpen 이 없으면(저장 전) 빼기만 한다 */
export function VoucherFiles({ files, onOpen, onShare, onRemove }) {
  if (!files.length) return null;
  return (
    <View style={styles.root}>
      {files.map((file) => (
        <View key={file.id || file.uri} style={styles.row}>
          <Pressable
            onPress={onOpen ? () => onOpen(file) : undefined}
            disabled={!onOpen}
            style={({ pressed }) => [styles.main, pressed && styles.pressed]}
            accessibilityRole={onOpen ? 'button' : 'text'}
            accessibilityLabel={onOpen ? `${file.name} 열기` : file.name}
          >
            <Icon name="document-text" size={22} color={colors.danger} />
            <View style={styles.text}>
              <Text style={styles.name} numberOfLines={1}>
                {file.name}
              </Text>
              {file.size ? <Text style={type.caption}>{fileSizeLabel(file.size)}</Text> : null}
            </View>
          </Pressable>
          {onShare ? <Action icon="share-outline" label={`${file.name} 공유`} color={colors.cobalt} onPress={() => onShare(file)} /> : null}
          <Action icon="trash-outline" label={`${file.name} 삭제`} color={colors.sub} onPress={() => onRemove(file)} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.md, borderRadius: radius.input, backgroundColor: colors.soft },
  main: { flex: 1, minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.xs },
  text: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: colors.ink },
  action: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 }
});
