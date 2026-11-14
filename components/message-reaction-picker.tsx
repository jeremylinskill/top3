import { useAppColors } from '@/hooks/use-app-colors';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export const MESSAGE_REACTIONS = [
  { value: '👍', label: 'Thumbs up' },
  { value: '❤️', label: 'Heart' },
  { value: '😂', label: 'Laugh' },
  { value: '😮', label: 'Surprised' },
  { value: '😢', label: 'Sad' },
] as const;

export type MessageReaction =
  (typeof MESSAGE_REACTIONS)[number]['value'];

type Props = {
  selected?: MessageReaction | null;
  disabled?: boolean;
  onSelect: (reaction: MessageReaction) => void;
};

export default function MessageReactionPicker({
  selected = null,
  disabled = false,
  onSelect,
}: Props) {
  const colors = useAppColors();

  return (
    <View style={styles.container}>
      {MESSAGE_REACTIONS.map(({ value, label }) => {
        const active = selected === value;

        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={`${label} reaction`}
            accessibilityState={{ selected: active, disabled }}
            disabled={disabled}
            onPress={() => onSelect(value)}
            style={({ pressed }) => [
              styles.option,
              active && {
                backgroundColor: colors.secondarySurface,
              },
              pressed && !disabled && styles.pressed,
            ]}>
            <Text style={styles.emoji}>{value}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 0,
    marginTop: 14,
    marginBottom: 4,
  },
  option: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 26,
  },
  pressed: {
    opacity: 0.65,
  },
});
