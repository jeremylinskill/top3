import "@supabase/functions-js/edge-runtime.d.ts";
import { isNotificationGenre } from "../_shared/notification-genres.ts";
import { CAMPAIGN_OPTION_FIELDS, isAvailableFranchiseCampaignOption } from "../_shared/franchise-campaign-destination.ts";
import { withSupabase } from "@supabase/server";
import type { SupabaseClient } from "npm:@supabase/supabase-js@^2";

const HISTORY_LIMIT = 50;
const MAX_BROADCAST_DEVICES = 500;
const HOME_BANNER_DURATIONS = [24, 72, 168] as const;

function parseHomeBannerSettings(payload: Record<string, unknown>):
  { enabled: boolean; hours: number } | null {
  const enabled = payload.homeBannerEnabled ?? false;
  const hours = payload.homeBannerDurationHours ?? 72;
  if (typeof enabled !== "boolean" || typeof hours !== "number" ||
      !HOME_BANNER_DURATIONS.some(value => value === hours)) return null;
  return { enabled, hours };
}
function parseHomeBannerCopy(
  payload: Record<string, unknown>, fallbackTitle: string, fallbackMessage: string,
  required: boolean
): { title: string | null; message: string | null } | null {
  const t = payload.homeBannerTitle;
  const m = payload.homeBannerMessage;
  if (t !== undefined && t !== null && typeof t !== 'string') return null;
  if (m !== undefined && m !== null && typeof m !== 'string') return null;
  const title = typeof t === 'string' ? t.trim() : fallbackTitle;
  const message = typeof m === 'string' ? m.trim() : fallbackMessage;
  if (title.length > 100 || message.length > 220) return null;
  if (required && (!title || !message)) return null;
  return { title: title || null, message: message || null };
}
const EXPO_TOKEN_PATTERN = /^(ExpoPushToken|ExponentPushToken)\[[^\]]+\]$/;

async function inspectBroadcastAudience(admin: any): Promise<
  | { ok: true; deviceCount: number; userCount: number }
  | { ok: false; status: number; error: string }
> {
  const { data, error } = await admin
    .from("push_tokens")
    .select("id,user_id,expo_push_token")
    .order("id", { ascending: true })
    .limit(MAX_BROADCAST_DEVICES + 1);

  if (error || !Array.isArray(data)) {
    return { ok: false, status: 500, error: "Unable to preview registered devices." };
  }
  if (data.length > MAX_BROADCAST_DEVICES) {
    return { ok: false, status: 409,
      error: `More than ${MAX_BROADCAST_DEVICES} devices are registered. Queued delivery is required before scheduling for all users.` };
  }
  if (data.some((row) =>
    typeof row.id !== "string" ||
    typeof row.user_id !== "string" ||
    typeof row.expo_push_token !== "string" ||
    !EXPO_TOKEN_PATTERN.test(row.expo_push_token)
  )) {
    return { ok: false, status: 409, error: "An invalid registered push token needs attention before broadcasting." };
  }
  if (new Set(data.map((row) => row.expo_push_token)).size !== data.length) {
    return { ok: false, status: 409, error: "Duplicate push tokens need attention before broadcasting." };
  }
  return { ok: true,
    deviceCount: data.length,
    userCount: new Set(data.map((row) => row.user_id)).size };
}


type CampaignStatus =
  | "draft"
  | "scheduled"
  | "sending"
  | "sent"
  | "failed"
  | "cancelled";

type CampaignAudience = "test" | "all";
type DestinationKind = "overall" | "type" | "theme" | "genre" | "franchise";

type CampaignHistoryDatabase = {
  public: {
    Tables: {
      notification_campaigns: {
        Row: {
          id: string;
          created_by: string | null;
          title: string | null;
          message: string | null;
          category_id: string | null;
          destination_kind: DestinationKind | null;
          option_id: string | null;
          audience: CampaignAudience;
          status: CampaignStatus;
          scheduled_at: string | null;
          started_at: string | null;
          sent_at: string | null;
          target_count: number;
          accepted_count: number;
          failed_count: number;
          last_error: string | null;
          created_at: string;
          updated_at: string;
          target_push_token_id: string | null;
          home_banner_enabled: boolean;
          home_banner_duration_hours: number;
          home_banner_title: string | null;
          home_banner_message: string | null;
        };
        Insert: {
          created_by?: string | null;
          title?: string | null;
          message?: string | null;
          category_id?: string | null;
          destination_kind?: DestinationKind | null;
          option_id?: string | null;
          audience?: CampaignAudience;
          status?: CampaignStatus;
          scheduled_at?: string | null;
          target_push_token_id?: string | null;
          home_banner_enabled?: boolean;
          home_banner_duration_hours?: number;
          home_banner_title?: string | null;
          home_banner_message?: string | null;
          updated_at?: string;
        };
        Update: {
          audience?: CampaignAudience;
          title?: string | null;
          message?: string | null;
          category_id?: string | null;
          destination_kind?: DestinationKind | null;
          option_id?: string | null;
          status?: CampaignStatus;
          scheduled_at?: string | null;
          target_push_token_id?: string | null;
          home_banner_enabled?: boolean;
          home_banner_duration_hours?: number;
          home_banner_title?: string | null;
          home_banner_message?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
    CompositeTypes: {};
  };
};

export default {
  fetch: withSupabase(
    { auth: "user" },
    async (request, ctx) => {
      if (request.method !== "POST") {
        return Response.json(
          { error: "Method not allowed." },
          { status: 405 }
        );
      }

      const userId = ctx.userClaims?.id;

      if (!userId) {
        return Response.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }

      // Administrator privileges are checked on the
      // server, never trusted from the client.
      const { data: profile, error: profileError } =
        await ctx.supabaseAdmin
          .from("profiles")
          .select("is_admin")
          .eq("id", userId)
          .maybeSingle();

      if (profileError) {
        console.error(
          "Campaign admin verification failed:",
          profileError.message
        );

        return Response.json(
          { error: "Unable to verify administrator access." },
          { status: 500 }
        );
      }

      const adminProfile = profile as
        | { is_admin: boolean }
        | null;

      if (!adminProfile?.is_admin) {
        return Response.json(
          { error: "Administrator access required." },
          { status: 403 }
        );
      }

      let body: unknown;

      try {
        body = await request.json();
      } catch {
        return Response.json(
          { error: "Invalid request." },
          { status: 400 }
        );
      }

      if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body) ||
        !("action" in body) ||
        body.action !== "preview-all" &&
        body.action !== "list" &&
        body.action !== "save-draft" &&
        body.action !== "delete-draft" &&
        body.action !== "schedule" &&
        body.action !== "cancel" &&
        body.action !== "edit-scheduled" &&
        body.action !== "reschedule"
      ) {
        return Response.json(
          { error: "Unsupported campaign action." },
          { status: 400 }
        );
      }

      // Do not accept new/edited scheduled tests before the delivery
      // worker and its triggering mechanism have been verified. This
      // server-side guard also protects older client builds.
      // Existing drafts, history, and cancellation remain available.
      if (
        body.action === "schedule" &&
        Deno.env.get("SCHEDULED_TEST_CREATION_ENABLED") !== "true" &&
        Deno.env.get("SCHEDULED_BROADCAST_CREATION_ENABLED") !== "true"
      ) {
        return Response.json(
          { error: "Scheduled delivery is not enabled." },
          { status: 503 }
        );
      }

      const campaignAdmin =
        ctx.supabaseAdmin as unknown as
          SupabaseClient<CampaignHistoryDatabase>;

      if (body.action === "preview-all") {
        const audience = await inspectBroadcastAudience(ctx.supabaseAdmin);
        if (!audience.ok) {
          return Response.json({ error: audience.error }, { status: audience.status });
        }
        return Response.json({ success: true, deviceCount: audience.deviceCount,
          userCount: audience.userCount, maxDevices: MAX_BROADCAST_DEVICES });
      }

      if (body.action === "schedule") {
        const payload = body as Record<string, unknown>;
        const invalid = (message: string) =>
          Response.json({ error: message }, { status: 400 });

        const isBroadcast = payload.audience === "all";
        const homeBanner = parseHomeBannerSettings(payload);
        if (!homeBanner) return invalid("Invalid Home banner settings.");
        if (!isBroadcast && homeBanner.enabled)
          return invalid("A Home banner requires an all-user broadcast.");
        if (payload.audience !== undefined &&
            payload.audience !== "test" && payload.audience !== "all") {
          return invalid("Invalid notification audience.");
        }
        const flag = isBroadcast
          ? "SCHEDULED_BROADCAST_CREATION_ENABLED"
          : "SCHEDULED_TEST_CREATION_ENABLED";
        if (Deno.env.get(flag) !== "true") {
          return Response.json({ error: "Scheduling is not enabled for this audience." },
            { status: 503 });
        }
        if (isBroadcast) {
          if (!Number.isSafeInteger(payload.expectedDeviceCount) ||
              (payload.expectedDeviceCount as number) < 1) {
            return invalid("Preview all registered devices before scheduling.");
          }
          const audience = await inspectBroadcastAudience(ctx.supabaseAdmin);
          if (!audience.ok) {
            return Response.json({ error: audience.error }, { status: audience.status });
          }
          if (audience.deviceCount === 0 ||
              audience.deviceCount !== payload.expectedDeviceCount) {
            return Response.json({
              error: "The registered audience changed. Preview again before scheduling."
            }, { status: 409 });
          }
        }

        if (
          typeof payload.title !== "string" ||
          typeof payload.message !== "string"
        ) {
          return invalid("Notification title and message are required.");
        }

        const title = payload.title.trim();
        const message = payload.message.trim();

        if (
          !title || title.length > 100 ||
          !message || message.length > 220
        ) {
          return invalid("Invalid notification title or message.");
        }

        const bannerCopy = parseHomeBannerCopy(payload, title, message,
          isBroadcast && homeBanner.enabled);
        if (!bannerCopy) return invalid('Invalid Home banner title or message.');
        const rawScheduledAt = payload.scheduledAt;

        if (
          typeof rawScheduledAt !== "string" ||
          !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(
            rawScheduledAt
          )
        ) {
          return invalid("A UTC scheduling time is required.");
        }

        const scheduledDate = new Date(rawScheduledAt);

        if (
          !Number.isFinite(scheduledDate.getTime()) ||
          scheduledDate.toISOString() !== rawScheduledAt ||
          scheduledDate.getTime() <= Date.now() + 60000
        ) {
          return invalid("Choose a valid future scheduling time.");
        }

        const draftId = payload.id;

        if (
          typeof draftId !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            draftId
          )
        ) {
          return invalid("A valid saved draft is required.");
        }

        const rawDestination = payload.destination;

        if (
          !rawDestination ||
          typeof rawDestination !== "object" ||
          Array.isArray(rawDestination)
        ) {
          return invalid("A destination is required.");
        }

        const destination =
          rawDestination as Record<string, unknown>;
        const categoryId = destination.categoryId;
        const kind = destination.kind;
        const rawOptionId = destination.optionId;

        if (
          typeof categoryId !== "string" ||
          ![
            "albums", "artists", "books", "games",
            "movies", "podcasts", "songs", "tv"
          ].includes(categoryId) ||
          (kind !== "overall" &&
           kind !== "type" &&
           kind !== "theme" &&
            kind !== "franchise" &&
            kind !== "genre")
        ) {
          return invalid("Invalid notification destination.");
        }

        let optionId: string | null = null;

        if (kind === "overall") {
          if (rawOptionId !== null && rawOptionId !== undefined) {
            return invalid("Overall destinations cannot have options.");
          }
        } else {
          if (
            typeof rawOptionId !== "string" ||
            !/^[a-zA-Z0-9_-]{1,128}$/.test(rawOptionId)
          ) {
            return invalid("Invalid destination option.");
          }

          if (kind === "genre") {
            if (!isNotificationGenre(categoryId, rawOptionId)) {
              return invalid("Genre is not available for this category.");
            }
            optionId = rawOptionId;
          } else {
            const { data: matchedOption, error: optionError } =
              await ctx.supabaseAdmin
                .from("collection_options")
                .select(CAMPAIGN_OPTION_FIELDS)
                .eq("id", rawOptionId)
                .eq("category_id", categoryId)
                .eq("kind", kind)
                .eq("active", true)
                .maybeSingle();

            if (optionError) {
              console.error(
                "Scheduling destination verification failed:",
                optionError.message
              );
              return Response.json(
                { error: "Unable to verify destination." },
                { status: 500 }
              );
            }

            if (!matchedOption || (kind === "franchise" && !isAvailableFranchiseCampaignOption(matchedOption))) {
              return invalid("Destination is no longer available.");
            }

            optionId = rawOptionId;
          }
        }

        let targetDeviceId: string | null = null;
        if (!isBroadcast) {
          const rawToken = payload.expoPushToken;
          if (
            typeof rawToken !== "string" ||
            rawToken.trim().length > 300 ||
            !EXPO_TOKEN_PATTERN.test(rawToken.trim())
          ) {
            return invalid("A valid test device is required.");
          }
          const { data: device, error: deviceError } =
            await ctx.supabaseAdmin
              .from("push_tokens")
              .select("id")
              .eq("user_id", userId)
              .eq("expo_push_token", rawToken.trim())
              .maybeSingle();
          if (deviceError) {
            console.error("Scheduling device verification failed:", deviceError.message);
            return Response.json({ error: "Unable to verify test device." },
              { status: 500 });
          }
          const verifiedDevice = device as { id: string } | null;
          if (!verifiedDevice) {
            return Response.json({ error: "Test device is not registered." },
              { status: 403 });
          }
          targetDeviceId = verifiedDevice.id;
        }

        const scheduledAt = scheduledDate.toISOString();
        const scheduledFields = {
          title,
          message,
          category_id: categoryId,
          destination_kind: kind as DestinationKind,
          option_id: optionId,
          audience: (isBroadcast ? "all" : "test") as CampaignAudience,
          status: "scheduled" as const,
          scheduled_at: scheduledAt,
          target_push_token_id: targetDeviceId,
          home_banner_enabled: isBroadcast && homeBanner.enabled,
          home_banner_duration_hours: homeBanner.hours,
          home_banner_title: bannerCopy.title,
          home_banner_message: bannerCopy.message,
          updated_at: new Date().toISOString(),
        };

        const { data: updated, error: updateError } =
          await campaignAdmin
            .from("notification_campaigns")
            .update(scheduledFields)
            .eq("id", draftId)
            .eq("status", "draft")
            .eq("created_by", userId)
            .select("id")
            .maybeSingle();

        if (updateError) {
          console.error(
            "Unable to schedule draft:",
            updateError.message
          );
          return Response.json(
            { error: "Unable to schedule notification." },
            { status: 500 }
          );
        }

        if (!updated) {
          return Response.json(
            { error: "Draft not found or no longer editable." },
            { status: 404 }
          );
        }

        return Response.json({
          success: true,
          campaignId: updated.id,
          scheduledAt,
        });

      }

      if (body.action === "edit-scheduled") {
        // Editing and rescheduling must respect the flag for the
        // campaign's audience, not merely either scheduling flag.
        const allowedScheduledAudiences: CampaignAudience[] = [];
        if (Deno.env.get("SCHEDULED_TEST_CREATION_ENABLED") === "true") {
          allowedScheduledAudiences.push("test");
        }
        if (Deno.env.get("SCHEDULED_BROADCAST_CREATION_ENABLED") === "true") {
          allowedScheduledAudiences.push("all");
        }
        if (allowedScheduledAudiences.length === 0) {
          return Response.json(
            { error: "Scheduled delivery is not enabled." },
            { status: 503 }
          );
        }

        const payload = body as Record<string, unknown>;

        const invalid = (message: string) =>
          Response.json({ error: message }, { status: 400 });

        const homeBanner = parseHomeBannerSettings(payload);
        if (!homeBanner) return invalid("Invalid Home banner settings.");
        const campaignId = payload.id;

        if (
          typeof campaignId !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            campaignId
          )
        ) {
          return invalid("Invalid campaign identifier.");
        }

        if (
          typeof payload.title !== "string" ||
          typeof payload.message !== "string"
        ) {
          return invalid(
            "Notification title and message are required."
          );
        }

        const title = payload.title.trim();
        const message = payload.message.trim();

        if (
          !title ||
          title.length > 100 ||
          !message ||
          message.length > 220
        ) {
          return invalid(
            "Invalid notification title or message."
          );
        }

        const bannerCopy = parseHomeBannerCopy(payload, title, message, homeBanner.enabled);
        if (!bannerCopy) return invalid('Invalid Home banner title or message.');
        const rawScheduledAt = payload.scheduledAt;

        if (
          typeof rawScheduledAt !== "string" ||
          !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(
            rawScheduledAt
          )
        ) {
          return invalid("A UTC scheduling time is required.");
        }

        const scheduledDate = new Date(rawScheduledAt);

        if (
          !Number.isFinite(scheduledDate.getTime()) ||
          scheduledDate.toISOString() !== rawScheduledAt ||
          scheduledDate.getTime() <= Date.now() + 60000
        ) {
          return invalid(
            "Choose a valid future scheduling time."
          );
        }

        const rawDestination = payload.destination;

        if (
          !rawDestination ||
          typeof rawDestination !== "object" ||
          Array.isArray(rawDestination)
        ) {
          return invalid("A destination is required.");
        }

        const destination =
          rawDestination as Record<string, unknown>;

        const categoryId = destination.categoryId;
        const kind = destination.kind;
        const rawOptionId = destination.optionId;

        if (
          typeof categoryId !== "string" ||
          ![
            "albums",
            "artists",
            "books",
            "games",
            "movies",
            "podcasts", "songs",
            "tv",
          ].includes(categoryId) ||
          (
            kind !== "overall" &&
            kind !== "type" &&
            kind !== "theme" &&
            kind !== "franchise" &&
            kind !== "genre"
          )
        ) {
          return invalid("Invalid notification destination.");
        }

        let optionId: string | null = null;

        if (kind === "overall") {
          if (
            rawOptionId !== null &&
            rawOptionId !== undefined
          ) {
            return invalid(
              "Overall destinations cannot have options."
            );
          }
        } else {
          if (
            typeof rawOptionId !== "string" ||
            !/^[a-zA-Z0-9_-]{1,128}$/.test(rawOptionId)
          ) {
            return invalid("Invalid destination option.");
          }

          if (kind === "genre") {
            if (!isNotificationGenre(categoryId, rawOptionId)) {
              return invalid("Genre is not available for this category.");
            }
            optionId = rawOptionId;
          } else {
            const { data: matchedOption, error: optionError } =
              await ctx.supabaseAdmin
                .from("collection_options")
                .select(CAMPAIGN_OPTION_FIELDS)
                .eq("id", rawOptionId)
                .eq("category_id", categoryId)
                .eq("kind", kind)
                .eq("active", true)
                .maybeSingle();

            if (optionError) {
              console.error(
                "Scheduled edit destination verification failed:",
                optionError.message
              );

              return Response.json(
                { error: "Unable to verify destination." },
                { status: 500 }
              );
            }

            if (!matchedOption || (kind === "franchise" && !isAvailableFranchiseCampaignOption(matchedOption))) {
              return invalid(
                "Destination is no longer available."
              );
            }

            optionId = rawOptionId;
          }
        }

        const { data: existing, error: existingError } = await campaignAdmin
          .from("notification_campaigns")
          .select("audience")
          .eq("id", campaignId)
          .eq("created_by", userId)
          .eq("status", "scheduled")
          .maybeSingle();
        if (existingError || !existing ||
            !allowedScheduledAudiences.includes(existing.audience)) {
          return Response.json({ error: "Scheduled campaign is unavailable." }, { status: 404 });
        }
        if (existing.audience !== "all" && homeBanner.enabled)
          return invalid("Only all-user campaigns can display a Home banner.");

        // Update content and delivery time atomically.
        // The target device, audience and status stay unchanged.
        // The conditional update prevents editing after
        // the delivery worker claims the notification.
        const { data: updated, error: updateError } =
          await campaignAdmin
            .from("notification_campaigns")
            .update({
              title,
              message,
              category_id: categoryId,
              destination_kind: kind as DestinationKind,
              option_id: optionId,
              scheduled_at: scheduledDate.toISOString(),
              home_banner_enabled: existing.audience === "all" && homeBanner.enabled,
              home_banner_duration_hours: homeBanner.hours,
              home_banner_title: bannerCopy.title,
              home_banner_message: bannerCopy.message,
              updated_at: new Date().toISOString(),
            })
            .eq("id", campaignId)
            .eq("created_by", userId)
            .in("audience", allowedScheduledAudiences)
            .eq("status", "scheduled")
            .select("id")
            .maybeSingle();

        if (updateError) {
          console.error(
            "Unable to edit scheduled notification:",
            updateError.message
          );

          return Response.json(
            {
              error:
                "Unable to save scheduled notification changes.",
            },
            { status: 500 }
          );
        }

        if (!updated) {
          return Response.json(
            {
              error:
                "Scheduled notification not found or no longer editable.",
            },
            { status: 404 }
          );
        }

        return Response.json({
          success: true,
          campaignId: updated.id,
        });
      }

      if (body.action === "reschedule") {
        // Editing and rescheduling must respect the flag for the
        // campaign's audience, not merely either scheduling flag.
        const allowedScheduledAudiences: CampaignAudience[] = [];
        if (Deno.env.get("SCHEDULED_TEST_CREATION_ENABLED") === "true") {
          allowedScheduledAudiences.push("test");
        }
        if (Deno.env.get("SCHEDULED_BROADCAST_CREATION_ENABLED") === "true") {
          allowedScheduledAudiences.push("all");
        }
        if (allowedScheduledAudiences.length === 0) {
          return Response.json(
            { error: "Scheduled delivery is not enabled." },
            { status: 503 }
          );
        }

        const payload = body as Record<string, unknown>;
        const campaignId = payload.id;
        const rawScheduledAt = payload.scheduledAt;

        if (
          typeof campaignId !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            campaignId
          )
        ) {
          return Response.json(
            { error: "Invalid campaign identifier." },
            { status: 400 }
          );
        }

        if (
          typeof rawScheduledAt !== "string" ||
          !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(
            rawScheduledAt
          )
        ) {
          return Response.json(
            { error: "A UTC scheduling time is required." },
            { status: 400 }
          );
        }

        const scheduledDate = new Date(rawScheduledAt);

        if (
          !Number.isFinite(scheduledDate.getTime()) ||
          scheduledDate.toISOString() !== rawScheduledAt ||
          scheduledDate.getTime() <= Date.now() + 60000
        ) {
          return Response.json(
            { error: "Choose a valid future scheduling time." },
            { status: 400 }
          );
        }

        const scheduledAt = scheduledDate.toISOString();

        // Conditional status and ownership checks prevent
        // rescheduling after a worker claims the campaign.
        const { data: updated, error: updateError } =
          await campaignAdmin
            .from("notification_campaigns")
            .update({
              scheduled_at: scheduledAt,
              updated_at: new Date().toISOString(),
            })
            .eq("id", campaignId)
            .eq("created_by", userId)
            .in("audience", allowedScheduledAudiences)
            .eq("status", "scheduled")
            .select("id")
            .maybeSingle();

        if (updateError) {
          console.error(
            "Unable to reschedule notification:",
            updateError.message
          );

          return Response.json(
            { error: "Unable to reschedule notification." },
            { status: 500 }
          );
        }

        if (!updated) {
          return Response.json(
            {
              error:
                "Scheduled notification not found or no longer editable.",
            },
            { status: 404 }
          );
        }

        return Response.json({
          success: true,
          campaignId: updated.id,
          scheduledAt,
        });
      }

      if (body.action === "cancel") {
        const payload = body as Record<string, unknown>;
        const campaignId = payload.id;

        if (
          typeof campaignId !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            campaignId
          )
        ) {
          return Response.json(
            { error: "Invalid campaign identifier." },
            { status: 400 }
          );
        }

        // A conditional update prevents cancellation after
        // a worker has claimed the scheduled campaign.
        const { data: cancelled, error: cancelError } =
          await campaignAdmin
            .from("notification_campaigns")
            .update({
              status: "cancelled",
              updated_at: new Date().toISOString(),
            })
            .eq("id", campaignId)
            .eq("created_by", userId)
            .in("audience", ["test", "all"])
            .eq("status", "scheduled")
            .select("id")
            .maybeSingle();

        if (cancelError) {
          console.error(
            "Unable to cancel notification:",
            cancelError.message
          );

          return Response.json(
            { error: "Unable to cancel notification." },
            { status: 500 }
          );
        }

        if (!cancelled) {
          return Response.json(
            {
              error:
                "Scheduled notification not found or no longer cancellable.",
            },
            { status: 404 }
          );
        }

        return Response.json({
          success: true,
          campaignId: cancelled.id,
        });
      }

      if (body.action === "delete-draft") {
        const payload = body as Record<string, unknown>;
        const campaignId = payload.id;

        if (
          typeof campaignId !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            campaignId
          )
        ) {
          return Response.json(
            { error: "Invalid draft identifier." },
            { status: 400 }
          );
        }

        // Enforce draft-only deletion on the server. A campaign that has
        // been scheduled, claimed, sent or cancelled cannot be deleted.
        // The admin check above and creator check below both apply.
        const { data: deleted, error: deleteError } =
          await campaignAdmin
            .from("notification_campaigns")
            .delete()
            .eq("id", campaignId)
            .eq("created_by", userId)
            .eq("status", "draft")
            .select("id")
            .maybeSingle();

        if (deleteError) {
          console.error(
            "Unable to delete notification draft:",
            deleteError.message
          );
          return Response.json(
            { error: "Unable to delete notification draft." },
            { status: 500 }
          );
        }

        if (!deleted) {
          return Response.json(
            { error: "Draft not found or no longer deletable." },
            { status: 404 }
          );
        }

        return Response.json({
          success: true,
          campaignId: deleted.id,
        });
      }

      if (body.action === "save-draft") {
        const payload = body as Record<string, unknown>;
        const invalid = (message: string) =>
          Response.json({ error: message }, { status: 400 });

        if (
          typeof payload.title !== "string" ||
          typeof payload.message !== "string"
        ) {
          return invalid("Draft title and message must be text.");
        }

        const title = payload.title.trim();
        const message = payload.message.trim();

        if (title.length > 100 || message.length > 220) {
          return invalid("Draft title or message is too long.");
        }

        const homeBanner = parseHomeBannerSettings(payload);
        if (!homeBanner) return invalid("Invalid Home banner settings.");
        const bannerCopy = parseHomeBannerCopy(payload, title, message, false);
        if (!bannerCopy) return invalid('Invalid Home banner title or message.');
        const rawId = payload.id;
        let draftId: string | null = null;

        if (rawId !== undefined && rawId !== null) {
          if (
            typeof rawId !== "string" ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              rawId
            )
          ) {
            return invalid("Invalid draft identifier.");
          }

          draftId = rawId;
        }

        let categoryId: string | null = null;
        let destinationKind: DestinationKind | null = null;
        let optionId: string | null = null;

        if (payload.destination !== null) {
          const rawDestination = payload.destination;

          if (
            !rawDestination ||
            typeof rawDestination !== "object" ||
            Array.isArray(rawDestination)
          ) {
            return invalid("Invalid draft destination.");
          }

          const destination =
            rawDestination as Record<string, unknown>;

          const category = destination.categoryId;
          const kind = destination.kind;
          const option = destination.optionId;

          if (
            typeof category !== "string" ||
            ![
              "albums",
              "artists",
              "books",
              "games",
              "movies",
              "podcasts", "songs",
              "tv",
            ].includes(category) ||
            (
              kind !== "overall" &&
              kind !== "type" &&
              kind !== "theme" &&
              kind !== "franchise" &&
              kind !== "genre"
            )
          ) {
            return invalid("Invalid draft destination.");
          }

          if (kind === "overall") {
            if (option !== null && option !== undefined) {
              return invalid("Overall destinations cannot have options.");
            }
          } else {
            if (
              typeof option !== "string" ||
              option.trim().length < 1 ||
              option.trim().length > 128
            ) {
              return invalid("Invalid draft destination option.");
            }

            if (kind === 'genre' && !isNotificationGenre(category, option)) {
              return invalid('Genre is not available for this category.');
            }
            if (kind === 'franchise') {
              const { data: matchedOption, error: optionError } = await ctx.supabaseAdmin
                .from('collection_options').select(CAMPAIGN_OPTION_FIELDS)
                .eq('id', option.trim()).eq('category_id', category).eq('kind', kind).eq('active', true).maybeSingle();
              if (optionError) return Response.json({ error: 'Unable to verify destination.' }, { status: 500 });
              if (!isAvailableFranchiseCampaignOption(matchedOption)) return invalid('Destination is no longer available.');
            }
            optionId = option.trim();
          }

          categoryId = category;
          destinationKind = kind;
        }

        const draftFields = {
          title,
          message,
          category_id: categoryId,
          destination_kind: destinationKind,
          option_id: optionId,
          home_banner_enabled: homeBanner.enabled,
          home_banner_duration_hours: homeBanner.hours,
          home_banner_title: bannerCopy.title,
          home_banner_message: bannerCopy.message,
          updated_at: new Date().toISOString(),
        };

        if (draftId) {
          // The status guard prevents editing sent, scheduled,
          // cancelled, or currently sending campaigns.
          const { data: updated, error: updateError } =
            await campaignAdmin
              .from("notification_campaigns")
              .update(draftFields)
              .eq("id", draftId)
              .eq("status", "draft")
              .eq("created_by", userId)
              .select("id")
              .maybeSingle();

          if (updateError) {
            console.error(
              "Unable to update notification draft:",
              updateError.message
            );

            return Response.json(
              { error: "Unable to save notification draft." },
              { status: 500 }
            );
          }

          if (!updated) {
            return Response.json(
              { error: "Draft not found or no longer editable." },
              { status: 404 }
            );
          }

          return Response.json({
            success: true,
            campaignId: updated.id,
          });
        }

        const { data: created, error: createError } =
          await campaignAdmin
            .from("notification_campaigns")
            .insert({
              ...draftFields,
              created_by: userId,
              audience: "test",
              status: "draft",
            })
            .select("id")
            .single();

        if (createError || !created) {
          console.error(
            "Unable to create notification draft:",
            createError?.message ?? "No campaign returned."
          );

          return Response.json(
            { error: "Unable to save notification draft." },
            { status: 500 }
          );
        }

        return Response.json({
          success: true,
          campaignId: created.id,
        });
      }

      const campaignFields =
        "id,title,message,category_id,destination_kind,option_id,audience,status,scheduled_at,started_at,sent_at,target_count,accepted_count,failed_count,last_error,created_at,updated_at,home_banner_enabled,home_banner_duration_hours,home_banner_title,home_banner_message" as const;

      // Read active campaigns in pages to avoid silently
      // losing older drafts or scheduled notifications.
      const activeCampaigns: Array<{
        id: string;
        created_at: string;
        [key: string]: unknown;
      }> = [];

      const pageSize = 100;
      let offset = 0;

      while (true) {
        const { data, error } = await campaignAdmin
          .from("notification_campaigns")
          .select(campaignFields)
          .in("status", ["draft", "scheduled"])
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(offset, offset + pageSize - 1);

        if (error) {
          console.error(
            "Unable to retrieve active campaigns:",
            error.message
          );
          return Response.json(
            { error: "Unable to load notification history." },
            { status: 500 }
          );
        }

        if (!data?.length) {
          break;
        }

        activeCampaigns.push(...data);
        offset += data.length;
      }

      // Completed campaigns retain the existing history limit.
      const { data: history, error: historyError } =
        await campaignAdmin
          .from("notification_campaigns")
          .select(campaignFields)
          .in("status", [
            "sending", "sent", "failed", "cancelled"
          ])
          .order("updated_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(HISTORY_LIMIT);

      if (historyError) {
        console.error(
          "Unable to retrieve notification history:",
          historyError.message
        );
        return Response.json(
          { error: "Unable to load notification history." },
          { status: 500 }
        );
      }

      const campaigns = [
        ...activeCampaigns,
        ...(history ?? []),
      ].sort((a, b) => {
        const aSortDate =
          a.status === "draft" || a.status === "scheduled"
            ? a.created_at
            : typeof a.updated_at === "string"
              ? a.updated_at
              : a.created_at;

        const bSortDate =
          b.status === "draft" || b.status === "scheduled"
            ? b.created_at
            : typeof b.updated_at === "string"
              ? b.updated_at
              : b.created_at;

        const dateOrder = bSortDate.localeCompare(aSortDate);

        return dateOrder !== 0
          ? dateOrder
          : b.id.localeCompare(a.id);
      });

      return Response.json({
        success: true,
        campaigns,
      });
    }
  ),
};
