import { useAppColors } from '@/hooks/use-app-colors';
import type { ReactNode } from 'react';
import {
  Pressable,
  type PressableProps,
  StyleSheet,
} from 'react-native';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  own: boolean;
  deleted?: boolean;
  focused?: boolean;
  children: ReactNode;
};

export default function DmMessageBubble({
  own,
  deleted = false,
  focused = false,
  children,
  ...pressableProps
}: Props) {
  const colors = useAppColors();
  const backgroundColor = deleted
    ? colors.surface
    : own
      ? colors.accent
      : colors.surface;

  return (
    <Pressable
      {...pressableProps}
      style={[
        styles.bubble,
        own ? styles.outgoing : styles.incoming,
        { backgroundColor },
        focused ? { borderWidth: 2, borderColor: colors.text } : null,
      ]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 18,
    overflow: 'visible',
    gap: 5,
  },
  incoming: { borderBottomLeftRadius: 0 },
  outgoing: { borderBottomRightRadius: 0 },
});
