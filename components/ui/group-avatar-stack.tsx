import AppText from '@/components/app-text';
import { GroupAvatar } from '@/components/group-dm-inbox-section';
import UserAvatar from '@/components/user-avatar';
import { useAppColors } from '@/hooks/use-app-colors';
import { StyleSheet, View } from 'react-native';

export type GroupAvatarMember = {
  id: string;
  displayName: string;
  avatarUrl?: string;
};

type Props = {
  members?: GroupAvatarMember[];
  extra?: number;
  compact?: boolean;
  details?: boolean;
};

export default function GroupAvatarStack({
  members = [],
  extra = 0,
  compact = false,
  details = false,
}: Props) {
  const colors = useAppColors();

  return (
    <View style={[styles.container, compact && styles.compactContainer]} pointerEvents="none">
      {members.length ? (
        <>
          {members.slice(0, compact ? 2 : 4).map((member, index) => (
            <View
              key={member.id}
              style={[
                compact ? styles.compactAvatar : details ? styles.detailsAvatar : styles.avatar,
                compact
                  ? {
                      left: members.length === 1 ? 8 : index === 0 ? 0 : 16,
                      top: members.length === 1 ? 8 : index === 0 ? 0 : 16,
                      borderColor: colors.background,
                      zIndex: index + 1,
                    }
                  : {
                      marginLeft: index ? (details ? -19 : -13) : 0,
                      borderColor: details ? colors.surface : colors.background,
                    },
              ]}>
              <UserAvatar
                displayName={member.displayName}
                avatarUrl={member.avatarUrl}
                size={compact ? 34 : details ? 56 : 40}
              />
            </View>
          ))}
          {extra > 0 && !compact ? (
            <AppText variant="caption" tone="secondary">
              +{extra}
            </AppText>
          ) : null}
        </>
      ) : (
        <GroupAvatar />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  compactContainer: {
    width: 52,
    height: 52,
  },
  compactAvatar: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  detailsAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
