import { supabase } from '@/lib/supabase';
import type { NotificationDestination } from '@/types/notification-destination';
import { FunctionsHttpError } from '@supabase/supabase-js';

export type NotificationCampaignStatus =
  | 'draft'
  | 'scheduled'
  | 'sending'
  | 'sent'
  | 'failed'
  | 'cancelled';

export type NotificationCampaign = {
  id: string;
  title: string | null;
  message: string | null;
  categoryId: string | null;
  destinationKind: 'overall' | 'type' | 'theme' | 'genre' | 'franchise' | null;
  homeBannerEnabled: boolean;
  homeBannerDurationHours: number;
  homeBannerTitle: string | null;
  homeBannerMessage: string | null;
  optionId: string | null;
  audience: 'test' | 'all';
  status: NotificationCampaignStatus;
  scheduledAt: string | null;
  startedAt: string | null;
  sentAt: string | null;
  targetCount: number;
  acceptedCount: number;
  failedCount: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
};

type NotificationCampaignRow = {
  id: string;
  title: string | null;
  message: string | null;
  category_id: string | null;
  destination_kind: NotificationCampaign['destinationKind'];
  home_banner_enabled: boolean;
  home_banner_duration_hours: number;
  home_banner_title: string | null;
  home_banner_message: string | null;
  option_id: string | null;
  audience: NotificationCampaign['audience'];
  status: NotificationCampaignStatus;
  scheduled_at: string | null;
  started_at: string | null;
  sent_at: string | null;
  target_count: number;
  accepted_count: number;
  failed_count: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
};

type CampaignListResponse = {
  success?: boolean;
  campaigns?: NotificationCampaignRow[];
  error?: string;
};

function mapCampaign(
  row: NotificationCampaignRow
): NotificationCampaign {
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    categoryId: row.category_id,
    destinationKind: row.destination_kind,
    homeBannerEnabled: row.home_banner_enabled === true,
    homeBannerDurationHours: row.home_banner_duration_hours ?? 72,
    homeBannerTitle: row.home_banner_title ?? null,
    homeBannerMessage: row.home_banner_message ?? null,
    optionId: row.option_id,
    audience: row.audience,
    status: row.status,
    scheduledAt: row.scheduled_at,
    startedAt: row.started_at,
    sentAt: row.sent_at,
    targetCount: row.target_count,
    acceptedCount: row.accepted_count,
    failedCount: row.failed_count,
    lastError: row.last_error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getNotificationCampaignHistory():
  Promise<NotificationCampaign[]> {
  const { data, error } =
    await supabase.functions.invoke<CampaignListResponse>(
      'manage-notification-campaigns',
      {
        body: { action: 'list' },
      }
    );

  if (error) {
    let reason: string | null = null;

    if (error instanceof FunctionsHttpError) {
      try {
        const response: unknown =
          await error.context.clone().json();

        if (
          response !== null &&
          typeof response === 'object' &&
          'error' in response &&
          typeof response.error === 'string'
        ) {
          reason = response.error;
        }
      } catch {
        // Fall back to a general error message.
      }
    }

    throw new Error(
      reason ?? 'Unable to load notification history.'
    );
  }

  if (
    data?.success !== true ||
    !Array.isArray(data.campaigns)
  ) {
    throw new Error(
      data?.error ??
        'Unable to load notification history.'
    );
  }

  return data.campaigns.map(mapCampaign);
}


export type SaveNotificationDraftInput = {
  id?: string | null;
  title: string;
  message: string;
  destination: NotificationDestination | null;
  homeBannerEnabled?: boolean;
  homeBannerDurationHours?: number;
  homeBannerTitle?: string;
  homeBannerMessage?: string;
};

type SaveNotificationDraftResponse = {
  success?: boolean;
  campaignId?: string;
  error?: string;
};

export async function saveNotificationCampaignDraft(
  input: SaveNotificationDraftInput
): Promise<string> {
  const { data, error } =
    await supabase.functions.invoke<SaveNotificationDraftResponse>(
      'manage-notification-campaigns',
      {
        body: {
          action: 'save-draft',
          id: input.id ?? null,
          title: input.title,
          message: input.message,
          destination: input.destination,
          homeBannerEnabled: input.homeBannerEnabled ?? false,
          homeBannerDurationHours: input.homeBannerDurationHours ?? 72,
          homeBannerTitle: input.homeBannerTitle ?? null,
          homeBannerMessage: input.homeBannerMessage ?? null,
        },
      }
    );

  if (error) {
    let reason: string | null = null;

    if (error instanceof FunctionsHttpError) {
      try {
        const response: unknown =
          await error.context.clone().json();

        if (
          response !== null &&
          typeof response === 'object' &&
          'error' in response &&
          typeof response.error === 'string'
        ) {
          reason = response.error;
        }
      } catch {
        // Fall back to a general error message.
      }
    }

    throw new Error(
      reason ?? 'Unable to save notification draft.'
    );
  }

  if (
    data?.success !== true ||
    typeof data.campaignId !== 'string'
  ) {
    throw new Error(
      data?.error ?? 'Unable to save notification draft.'
    );
  }

  return data.campaignId;
}

export type ScheduleNotificationCampaignInput = {
  id: string;
  title: string;
  message: string;
  destination: NotificationDestination;
  scheduledAt: string;
  expoPushToken: string;
};

export type ScheduleAllNotificationCampaignInput = {
  id: string;
  title: string;
  message: string;
  destination: NotificationDestination;
  scheduledAt: string;
  expectedDeviceCount: number;
  homeBannerEnabled: boolean;
  homeBannerDurationHours: number;
  homeBannerTitle: string | null;
  homeBannerMessage: string | null;
};

export type ScheduledAudiencePreview = {
  deviceCount: number;
  userCount: number;
};

export async function previewScheduledBroadcastAudience():
  Promise<ScheduledAudiencePreview> {
  const { data, error } = await supabase.functions.invoke<{
    success?: boolean;
    deviceCount?: number;
    userCount?: number;
    error?: string;
  }>('manage-notification-campaigns', { body: { action: 'preview-all' } });
  if (error || data?.success !== true ||
      typeof data.deviceCount !== 'number' ||
      typeof data.userCount !== 'number') {
    let reason = data?.error;
    if (error instanceof FunctionsHttpError) {
      try {
        const response: unknown = await error.context.clone().json();
        if (response && typeof response === 'object' && 'error' in response &&
            typeof response.error === 'string') reason = response.error;
      } catch { /* Leave the fallback. */ }
    }
    throw new Error(reason ?? 'Unable to check registered recipients.');
  }
  return { deviceCount: data.deviceCount, userCount: data.userCount };
}

export type EditScheduledNotificationCampaignInput = {
  id: string;
  title: string;
  message: string;
  destination: NotificationDestination;
  scheduledAt?: string;
  homeBannerEnabled: boolean;
  homeBannerDurationHours: number;
  homeBannerTitle: string | null;
  homeBannerMessage: string | null;
};

export type RescheduleNotificationCampaignInput = {
  id: string;
  scheduledAt: string;
};

type CampaignMutationResponse = {
  success?: boolean;
  campaignId?: string;
  scheduledAt?: string;
  error?: string;
};

async function invokeCampaignMutation(
  body: Record<string, unknown>,
  fallbackMessage: string
): Promise<string> {
  const { data, error } =
    await supabase.functions.invoke<CampaignMutationResponse>(
      'manage-notification-campaigns',
      { body }
    );

  if (error) {
    let reason: string | null = null;

    if (error instanceof FunctionsHttpError) {
      try {
        const response: unknown =
          await error.context.clone().json();

        if (
          response !== null &&
          typeof response === 'object' &&
          'error' in response &&
          typeof response.error === 'string'
        ) {
          reason = response.error;
        }
      } catch {
        // Fall back to the general error message.
      }
    }

    throw new Error(reason ?? fallbackMessage);
  }

  if (
    data?.success !== true ||
    typeof data.campaignId !== 'string'
  ) {
    throw new Error(data?.error ?? fallbackMessage);
  }

  return data.campaignId;
}

export async function scheduleNotificationCampaign(
  input: ScheduleNotificationCampaignInput
): Promise<string> {
  return invokeCampaignMutation(
    {
      action: 'schedule',
      id: input.id,
      title: input.title,
      message: input.message,
      destination: input.destination,
      scheduledAt: input.scheduledAt,
      expoPushToken: input.expoPushToken,
    },
    'Unable to schedule notification.'
  );
}

export async function scheduleAllNotificationCampaign(
  input: ScheduleAllNotificationCampaignInput
): Promise<string> {
  return invokeCampaignMutation({
    action: 'schedule', audience: 'all', id: input.id,
    title: input.title, message: input.message,
    destination: input.destination, scheduledAt: input.scheduledAt,
    expectedDeviceCount: input.expectedDeviceCount,
    homeBannerEnabled: input.homeBannerEnabled,
    homeBannerDurationHours: input.homeBannerDurationHours,
    homeBannerTitle: input.homeBannerTitle,
    homeBannerMessage: input.homeBannerMessage,
  }, 'Unable to schedule a notification for all users.');
}

export async function editScheduledNotificationCampaign(
  input: EditScheduledNotificationCampaignInput
): Promise<string> {
  return invokeCampaignMutation(
    {
      action: 'edit-scheduled',
      id: input.id,
      title: input.title,
      message: input.message,
      destination: input.destination,
      scheduledAt: input.scheduledAt,
      homeBannerEnabled: input.homeBannerEnabled,
      homeBannerDurationHours: input.homeBannerDurationHours,
    homeBannerTitle: input.homeBannerTitle,
    homeBannerMessage: input.homeBannerMessage,
    },
    'Unable to save scheduled notification changes.'
  );
}

export async function rescheduleNotificationCampaign(
  input: RescheduleNotificationCampaignInput
): Promise<string> {
  return invokeCampaignMutation(
    {
      action: 'reschedule',
      id: input.id,
      scheduledAt: input.scheduledAt,
    },
    'Unable to reschedule notification.'
  );
}

export async function deleteNotificationCampaignDraft(
  campaignId: string
): Promise<string> {
  return invokeCampaignMutation(
    {
      action: 'delete-draft',
      id: campaignId,
    },
    'Unable to delete notification draft.'
  );
}

export async function cancelNotificationCampaign(
  campaignId: string
): Promise<string> {
  return invokeCampaignMutation(
    {
      action: 'cancel',
      id: campaignId,
    },
    'Unable to cancel notification.'
  );
}
