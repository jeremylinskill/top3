import { MESSAGE_REACTIONS } from '@/components/message-reaction-picker';
import { useAppColors } from '@/hooks/use-app-colors';
import type { MessageReactionRow } from '@/lib/supabase/message-reactions';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  reactions: MessageReactionRow[];
  userId: string;
  own: boolean;
  onPress: () => void;
  disabled?: boolean;
};

export default function MessageReactionChips({
  reactions,
  userId,
  own,
  onPress,
  disabled = false,
}: Props) {
  const colors = useAppColors();

  if (!reactions.length) return null;

  return (
    <View style={[styles.container, own && styles.ownContainer]}>
      {MESSAGE_REACTIONS.map(({ value, label }) => {
        const matching = reactions.filter((row) => row.emoji === value);
        if (!matching.length) return null;

        const selected = matching.some((row) => row.user_id === userId);

        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={`${label}, ${matching.length} reaction${matching.length === 1 ? '' : 's'}`}
            accessibilityHint="Opens message reaction options"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={(event) => {
              event.stopPropagation();
              onPress();
            }}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: selected
                  ? colors.secondarySurface
                  : colors.surface,
                opacity: pressed ? 0.7 : 1,
              },
            ]}>
            <Text style={styles.emoji}>{value}</Text>
            {matching.length > 1 ? (
              <Text style={[styles.count, { color: colors.tertiaryText }]}>
                {matching.length}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: -18,
    right: -10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    zIndex: 20,
    elevation: 5,
  },
  ownContainer: {
    right: undefined,
    left: -10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 30,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
    elevation: 4,
  },
  emoji: {
    fontSize: 15,
    lineHeight: 24,
    minWidth: 22,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  count: {
    fontSize: 12,
  },
});
