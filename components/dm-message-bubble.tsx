import { useAppColors } from '@/hooks/use-app-colors';
import type { ReactNode } from 'react';
import {
  Image,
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
      <Image
        accessible={false}
        source={require('../assets/dm-bubble-tail.png')}
        resizeMode="stretch"
        style={[
          styles.tail,
          own ? styles.outgoingTail : styles.incomingTail,
          { tintColor: backgroundColor },
        ]}
      />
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
  tail: {
    position: 'absolute',
    bottom: 0,
    width: 18,
    height: 28,
  },
  incomingTail: { left: -14 },
  outgoingTail: {
    right: -14,
    transform: [{ scaleX: -1 }],
  },
});
