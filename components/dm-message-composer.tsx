import { Ionicons } from '@expo/vector-icons';
import { useAppColors } from '@/hooks/use-app-colors';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  sending: boolean;
  canSend: boolean;
  inputAccessibilityLabel?: string;
  sendAccessibilityLabel?: string;
};

export default function DmMessageComposer({
  value,
  onChangeText,
  onSend,
  sending,
  canSend,
  inputAccessibilityLabel = 'Message text',
  sendAccessibilityLabel = 'Send message',
}: Props) {
  const colors = useAppColors();

  return (
    <View style={[styles.composer, { borderTopColor: colors.surface }]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="Message"
        placeholderTextColor={colors.tertiaryText}
        multiline
        maxLength={2000}
        editable={!sending}
        accessibilityLabel={inputAccessibilityLabel}
        style={[
          styles.input,
          { color: colors.text, backgroundColor: colors.surface },
        ]}
      />
      <Pressable
        onPress={onSend}
        disabled={!canSend}
        accessibilityRole="button"
        accessibilityLabel={sendAccessibilityLabel}
        style={styles.sendButton}>
        {sending ? (
          <ActivityIndicator color="#151515" size="small" />
        ) : (
          <Ionicons
            name="send"
            size={22}
            color={canSend ? '#151515' : '#858585'}
            style={styles.sendIcon}
          />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 9,
    paddingBottom: 8,
    gap: 10,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 112,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: 'center',
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendIcon: {
    transform: [{ translateX: 1 }, { translateY: 1 }],
  },
});
