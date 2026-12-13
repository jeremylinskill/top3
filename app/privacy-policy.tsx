import AppText from '@/components/app-text';
import PageHeader from '@/components/page-header';
import ScreenHeader, { SCREEN_HEADER_HEIGHT } from '@/components/screen-header';
import { SPACING } from '@/constants/spacing';
import { useAppColors } from '@/hooks/use-app-colors';
import { useHomeStickyHeader } from '@/hooks/use-home-sticky-header';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated from 'react-native-reanimated';

type PolicySectionProps = {
  title: string;
  children: React.ReactNode;
};

type PolicySubsectionProps = {
  title: string;
  children: React.ReactNode;
};

type BulletListProps = {
  items: string[];
};

function PolicySection({
  title,
  children,
}: PolicySectionProps) {
  return (
    <View style={styles.section}>
      <AppText
        variant="sectionTitle"
        style={styles.sectionTitle}>
        {title}
      </AppText>
      {children}
    </View>
  );
}

function PolicySubsection({
  title,
  children,
}: PolicySubsectionProps) {
  return (
    <View style={styles.subsection}>
      <AppText
        variant="headline"
        style={styles.subsectionTitle}>
        {title}
      </AppText>
      {children}
    </View>
  );
}

function Paragraph({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppText
      variant="legalBody"
      style={styles.body}>
      {children}
    </AppText>
  );
}

function BulletList({ items }: BulletListProps) {
  return (
    <View style={styles.bulletList}>
      {items.map((item) => (
        <View key={item} style={styles.bulletRow}>
          <AppText
            variant="legalBody"
            style={styles.bullet}>
            •
          </AppText>
          <AppText
            variant="legalBody"
            style={styles.bulletText}>
            {item}
          </AppText>
        </View>
      ))}
    </View>
  );
}

export default function PrivacyPolicyScreen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const bottomScrollClearance = Math.max(48, insets.bottom + 24);
  // Use the same UI-thread scroll-linked header as the updated app screens.
  const ignoreInformationScroll = useCallback((_offsetY: number) => {}, []);
  const ignoreInformationScrolled = useCallback((_scrolled: boolean) => {}, []);
  const { scrollHandler: onInformationScroll, headerStyle: informationHeaderStyle } =
    useHomeStickyHeader(ignoreInformationScroll, ignoreInformationScrolled);

  return (
    <SafeAreaView
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
        },
      ]}
      edges={['left', 'right']}>
      <Reanimated.View
        pointerEvents="box-none"
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: insets.top + SCREEN_HEADER_HEIGHT + 16,
            zIndex: 30,
          },
          informationHeaderStyle,
        ]}>
        <ScreenHeader
          showBackButton
          overlay
          featheredBackdrop
          androidStatusBarGlass
        />
      </Reanimated.View>

      <Reanimated.ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: SCREEN_HEADER_HEIGHT + insets.top,
            paddingBottom: bottomScrollClearance,
          },
        ]}
        onScroll={onInformationScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}>
        <View style={styles.pageHeaderContainer}>
          <PageHeader
            title="Privacy Policy"
            subtitle="How Top 3 handles your information."
          />
        </View>

        <View style={styles.meta}>
          <AppText variant="legalMeta">
            Effective Date: August 25, 2026
          </AppText>
          <AppText variant="legalMeta">
            Last Updated: December 13, 2026
          </AppText>
        </View>

        <Paragraph>
          Top 3 is a social discovery app that lets people
          create and share ranked Top 3 lists, discover
          people with similar tastes, and interact with
          other members of the Top 3 community.
        </Paragraph>

        <Paragraph>
          This Privacy Policy explains what information
          Top 3 collects and processes, how that information
          is used and shared, the choices available to you,
          and how you can request access to, correction of,
          or deletion of your information.
        </Paragraph>

        <Paragraph>
          Top 3 is operated by Jeremy Linskill, based in
          Toronto, Ontario, Canada.
        </Paragraph>

        <Paragraph>
          If you have questions about this Privacy Policy or
          Top 3&apos;s privacy practices, contact
          support@top3taste.com.
        </Paragraph>

        <PolicySection title="1. Information We Collect and Process">
          <Paragraph>
            The information Top 3 collects or processes
            depends on how you use the service.
          </Paragraph>

          <PolicySubsection title="Account and Authentication Information">
            <Paragraph>
              When you create or use a Top 3 account, we
              process information necessary to create,
              authenticate, and maintain your account.
            </Paragraph>

            <BulletList
              items={[
                'Your email address.',
                'Authentication information necessary to create and maintain your account.',
                'Information provided through an authentication provider if you choose to sign in using Apple or Google.',
              ]}
            />

            <Paragraph>
              Email and password authentication is handled
              using Supabase Auth. Top 3 does not itself store
              your password in its application database.
            </Paragraph>

            <Paragraph>
              If you use Sign in with Apple, Apple may
              provide Top 3 with information such as your name
              and email address, depending on the information
              you choose to share and Apple&apos;s privacy
              settings. Top 3 uses authentication information
              provided by Apple to authenticate your account
              through Supabase.
            </Paragraph>

            <Paragraph>
              If you use Google Sign-In, Google provides
              authentication information necessary to
              authenticate your Top 3 account through
              Supabase.
            </Paragraph>

            <Paragraph>
              Top 3 does not receive your Apple ID password,
              Google password, or the password for another
              third-party identity provider.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Profile Information">
            <Paragraph>
              You may provide information for your Top 3
              profile, including:
            </Paragraph>

            <BulletList
              items={[
                'Username.',
                'Display name.',
                'Optional biography.',
                'Optional profile image or avatar.',
                'Account visibility setting.',
              ]}
            />

            <Paragraph>
              Some profile information is intended to be
              visible to other people as part of Top 3&apos;s
              social experience, subject to the privacy and
              access controls described below.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Profile Images and Photo-Library Access">
            <Paragraph>
              If you choose to add or change a profile image,
              Top 3 requests permission to access your
              device&apos;s photo library so that you can
              select an image.
            </Paragraph>

            <Paragraph>
              Top 3 accesses the photo library when you choose
              to use a feature that requires selecting an
              image. The selected profile image is uploaded
              and stored using Top 3&apos;s cloud
              infrastructure.
            </Paragraph>

            <Paragraph>
              Top 3 does not currently request camera
              permission.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Lists and Other Content You Create">
            <Paragraph>
              Top 3 stores information you create or publish
              through the service, including:
            </Paragraph>

            <BulletList
              items={[
                'Top 3 lists.',
                'Categories and topics associated with lists.',
                'Ranked items within your lists.',
                'Comments.',
                'Other content you intentionally submit through Top 3.',
              ]}
            />

            <Paragraph>
              Published lists are designed to be shared and
              discovered by other people, subject to your
              account visibility and Top 3&apos;s access
              controls.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Social Activity">
            <Paragraph>
              Top 3 stores information about interactions
              within the service, including:
            </Paragraph>

            <BulletList
              items={[
                'Accounts you follow.',
                'Accounts that follow you.',
                'Follow requests.',
                'Likes.',
                'Comments.',
                'Blocking relationships.',
                'Interactions that generate in-app notifications.',
              ]}
            />

            <Paragraph>
              We use this information to provide Top 3&apos;s
              social features and to determine what content
              and people you can see or interact with.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Push Notifications">
            <Paragraph>
              If you choose to enable push notifications, Top 3
              receives and stores a push notification token
              associated with your device and Top 3 account. This
              token is used to deliver notifications about
              activity relevant to your account, such as likes,
              comments, and new followers.
            </Paragraph>

            <Paragraph>
              Top 3 uses Apple Push Notification service and
              Expo&apos;s notification infrastructure to deliver
              push notifications. Information necessary to
              deliver a notification, including the push
              notification token and notification content, may
              be processed by these service providers.
            </Paragraph>

            <Paragraph>
              You can turn Top 3 push notifications on or off
              through Top 3&apos;s notification settings. You can
              also manage notification permissions through your
              device settings.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Reports and Moderation Information">
            <Paragraph>
              If you report a user, list, comment, or other
              supported content, Top 3 may collect:
            </Paragraph>

            <BulletList
              items={[
                'Your Top 3 user identifier.',
                'The user associated with the reported content.',
                'The type of content being reported.',
                'The identifier of the reported content.',
                'The reason for the report.',
                'Any additional details you choose to provide.',
              ]}
            />

            <Paragraph>
              This information is used to review reports,
              enforce Top 3&apos;s rules, protect users,
              investigate misuse, and maintain the safety and
              integrity of the service.
            </Paragraph>

            <Paragraph>
              Information associated with reports and
              moderation actions may be retained where
              reasonably necessary for safety, moderation,
              recordkeeping, dispute resolution, prevention
              of abuse, or legal compliance.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Search Information">
            <Paragraph>
              When you search for entertainment content,
              information necessary to perform the search is
              sent to the relevant service used to retrieve
              results.
            </Paragraph>

            <Paragraph>
              Depending on the type of content, Top 3
              currently uses services including:
            </Paragraph>

            <BulletList
              items={[
                'The Movie Database (TMDb) for movies and television.',
                'Google Books for books.',
                'Open Library as a book-search source or fallback.',
                'Apple Music for songs, albums, and artists.',
                'Apple services, including iTunes Search and Lookup services and Apple Podcasts chart data, for podcasts.',
                'IGDB/Twitch for video games.',
              ]}
            />

            <Paragraph>
              Some provider requests are made through
              Top 3&apos;s backend infrastructure rather than
              directly from your device.
            </Paragraph>

            <Paragraph>
              Search terms or other information necessary to
              retrieve results may therefore be transmitted
              to the relevant content provider or processed
              through Top 3&apos;s backend services.
            </Paragraph>

            <Paragraph>
              Top 3 also maintains a limited list of up to 10
              recent searches on your device to make it
              easier to return to previous searches. This
              recent-search history is stored locally on the
              device and associated locally with your Top 3
              account rather than stored as part of your
              server-side Top 3 profile.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Media Previews and Trailers">
            <Paragraph>
              Top 3 may allow you to play media associated
              with items displayed in the app.
            </Paragraph>

            <BulletList
              items={[
                'Music previews may be provided using Apple Music media.',
                "Podcast previews may use playable episode media identified through Apple's podcast services, and the audio itself may be delivered by the podcast publisher or another media host.",
                'Movie and television trailers may be discovered through TMDb and played using YouTube.',
              ]}
            />

            <Paragraph>
              When you choose to play external media, your
              device may communicate with the relevant media
              provider to retrieve or play that content.
            </Paragraph>

            <Paragraph>
              Those providers may process technical
              information associated with the request
              according to their own privacy practices.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Usage and Analytics Information">
            <Paragraph>
              Top 3 uses product analytics to understand how
              people use the app and to improve the service.
            </Paragraph>

            <Paragraph>
              Analytics may include information about
              interactions such as:
            </Paragraph>

            <BulletList
              items={[
                'Creating an account.',
                'Completing onboarding.',
                'Starting, completing, publishing, or editing a list.',
                'Performing a search.',
                'Adding an item to a list.',
                'Viewing Discover.',
                'Viewing a profile.',
                'Following another user.',
                'Liking a collection.',
                'Adding a comment.',
                'Viewing Taste Match.',
                'Viewing or sharing a collection.',
                'Opening a notification.',
              ]}
            />

            <Paragraph>
              Analytics events may include limited contextual
              information such as the relevant category,
              source, ranking position, or number of ranked
              items.
            </Paragraph>

            <Paragraph>
              When you are signed in, analytics activity may
              be associated with your Top 3 user identifier so
              that we can understand how the service is being
              used.
            </Paragraph>

            <Paragraph>
              Top 3 currently uses Amplitude to provide
              product analytics.
            </Paragraph>

            <Paragraph>
              Amplitude may process a pseudonymous device
              identifier generated for analytics purposes. When
              you are signed in, Top 3 also associates analytics
              activity with your Top 3 user identifier.
            </Paragraph>

            <Paragraph>
              Top 3 configures the Amplitude SDK to disable
              advertising ID, Android App Set ID, ID for
              Vendors, IP-address-based tracking, carrier,
              device manufacturer, device model, and
              language tracking. Operating-system name,
              operating-system version, and platform
              tracking remain enabled for product analytics.
            </Paragraph>

            <Paragraph>
              Top 3 uses Amplitude for product analytics
              rather than third-party advertising.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Device and Local Application Information">
            <Paragraph>
              Top 3 stores certain information locally on your
              device that is necessary to operate the app,
              maintain your authentication session, remember
              application state, and provide features such as
              recent searches.
            </Paragraph>

            <Paragraph>
              This may include authentication/session
              information, locally cached application data,
              and application preferences.
            </Paragraph>
          </PolicySubsection>
        </PolicySection>

        <PolicySection title="2. Information We Do Not Intentionally Collect">
          <Paragraph>
            Based on the features currently offered in Top 3,
            Top 3 does not intentionally collect:
          </Paragraph>

          <BulletList
            items={[
              'Precise device location collected through location services such as GPS.',
              'Device contacts or address-book information.',
              'Health or fitness information.',
              'Microphone recordings.',
              'Images or video captured through your device camera by Top 3.',
              'Financial or payment-card information.',
              'Government identification numbers.',
              'Information for third-party targeted advertising.',
            ]}
          />

          <Paragraph>
            Top 3 does not request device location permissions
            or use device location services to determine your
            location. However, backend infrastructure providers
            such as Supabase may process IP addresses and derive
            approximate geographic information, such as country,
            for service operations, security, and abuse prevention.
          </Paragraph>

          <Paragraph>
            Top 3 does not currently display third-party
            advertising.
          </Paragraph>

          <Paragraph>
            Top 3 does not sell your personal information.
          </Paragraph>

          <Paragraph>
            Top 3 does not use your personal information to
            track you across apps or websites owned by other
            companies for advertising purposes.
          </Paragraph>
        </PolicySection>

        <PolicySection title="3. How We Use Information">
          <Paragraph>
            We use information processed through Top 3 to:
          </Paragraph>

          <BulletList
            items={[
              'Create and authenticate accounts.',
              'Maintain your account and profile.',
              'Allow you to create, edit, publish, and manage Top 3 lists.',
              'Enable external sharing of eligible published public lists, verify list ownership when preparing sharing links, and generate associated webpages and personalized link previews.',
              'Provide search and content-discovery functionality.',
              'Retrieve content information, previews, and trailers.',
              'Operate following, likes, comments, notifications, and other social features.',
              'Deliver push notifications when you choose to enable them.',
              'Provide Taste Match and other discovery experiences.',
              'Apply your public or private account settings.',
              'Process follow requests for private accounts.',
              'Enforce blocking relationships.',
              'Operate reporting and moderation tools.',
              'Detect, investigate, and prevent misuse or abuse.',
              'Maintain the security and integrity of Top 3.',
              'Provide customer and privacy support.',
              'Understand how people use Top 3.',
              'Diagnose problems and improve the product.',
              'Comply with applicable legal obligations.',
              'Protect the rights, safety, and security of Top 3 and its users.',
            ]}
          />

          <Paragraph>
            We do not use information collected through Top 3
            to build profiles for third-party targeted
            advertising.
          </Paragraph>
        </PolicySection>

        <PolicySection title="4. Public and Private Information">
          <Paragraph>
            Top 3 is a social service. Some information you
            choose to provide or publish is therefore
            intended to be seen by other people.
          </Paragraph>

          <Paragraph>
            Depending on your account settings and how you
            use Top 3, this may include:
          </Paragraph>

          <BulletList
            items={[
              'Username.',
              'Display name.',
              'Profile image.',
              'Biography.',
              'Published Top 3 lists.',
              'Comments.',
              'Social information surfaced by Top 3.',
            ]}
          />

          <Paragraph>
            If your account is public, your profile
            information and published lists may be visible to
            other Top 3 users.
          </Paragraph>

          <Paragraph>
            When external sharing is enabled, eligible published
            lists associated with public accounts may be accessed
            through shared links on the Top 3 website without
            requiring a Top 3 account or sign-in.
          </Paragraph>

          <Paragraph>
            This applies to eligible previously published lists as
            well as newly published lists. You and other Top 3 users
            may share links to your eligible public lists through
            messaging services, social media, email, and other
            external services.
          </Paragraph>

          <Paragraph>
            Shared webpages may display your display name, username,
            profile image, list title, category, ranked items, and
            associated content information and artwork.
          </Paragraph>

          <Paragraph>
            Automatically generated link previews may include your
            display name or a portion of it, your list title,
            category, ranked items, associated artwork, and Top 3
            branding and promotional messaging.
          </Paragraph>

          <Paragraph>
            Top 3 does not include your email address, private
            messages, authentication credentials, or unpublished
            lists in these public sharing features.
          </Paragraph>

          <Paragraph>
            Lists associated with private accounts, unpublished
            lists, removed lists, and lists belonging to banned or
            deleted accounts are excluded from public sharing.
          </Paragraph>

          <Paragraph>
            Making your account private, unpublishing or deleting a
            list, or deleting your account prevents subsequent
            access to the affected content through Top 3&apos;s
            public sharing endpoints, subject to the limitations of
            previously distributed or cached content.
          </Paragraph>

          <Paragraph>
            Top 3 requests that search engines do not index or
            archive individual shared-list webpages. However, these
            requests do not make public content private or guarantee
            that third parties will not discover, copy, store, or
            redistribute it.
          </Paragraph>

          <Paragraph>
            Blocking another user does not necessarily prevent that
            person from viewing an otherwise eligible public list
            through a signed-out webpage. Top 3 cannot reliably
            identify anonymous visitors.
          </Paragraph>

          <Paragraph>
            If your account is private, access to your
            published lists is restricted according to
            Top 3&apos;s private-account and approved-follower
            rules.
          </Paragraph>

          <Paragraph>
            Your profile may still appear in user search so
            that other users can find you and request to
            follow you.
          </Paragraph>

          <Paragraph>
            Blocking another user further restricts
            visibility and interaction between the accounts
            according to Top 3&apos;s blocking features.
          </Paragraph>

          <Paragraph>
            You should avoid including sensitive personal
            information in your username, biography,
            comments, lists, or other content you choose to
            make visible through Top 3.
          </Paragraph>
        </PolicySection>

        <PolicySection title="5. How We Share Information">
          <Paragraph>
            Top 3 does not sell your personal information.
          </Paragraph>

          <Paragraph>
            Information may be disclosed where necessary to
            operate Top 3, provide features you request,
            maintain the safety and security of the service,
            comply with legal obligations, or work with
            service providers that support the operation of
            Top 3.
          </Paragraph>

          <PolicySubsection title="Infrastructure and Service Providers">
            <Paragraph>
              Top 3 relies on third-party service providers
              for certain technical functions.
            </Paragraph>

            <Paragraph>
              Supabase is used for services including
              authentication, database functionality, cloud
              storage, realtime functionality, and backend
              infrastructure.
            </Paragraph>

            <Paragraph>
              Cloudflare is used for website hosting, content delivery, security,
              public sharing infrastructure, and the generation of
              social sharing images. Cloudflare may process
              information necessary to provide these services,
              including technical request information and public
              list content used to generate sharing previews.
            </Paragraph>

            <Paragraph>
              Amplitude is used to understand product usage
              and improve Top 3.
            </Paragraph>

            <Paragraph>
              Expo is used for application infrastructure and
              delivery of push notifications where those
              features are enabled.
            </Paragraph>

            <Paragraph>
              Apple is used when you choose Sign in with
              Apple, for Apple platform or content services
              used by Top 3, and for delivery of push
              notifications through Apple Push Notification
              service.
            </Paragraph>

            <Paragraph>
              Google is used when you choose Google Sign-In
              and for services such as Google Books where
              applicable.
            </Paragraph>

            <Paragraph>
              These providers may process information
              necessary to perform the services Top 3 uses.
            </Paragraph>

            <Paragraph>
              Third-party service providers that process
              personal information on Top 3&apos;s behalf are
              expected to provide protections for personal
              information consistent with applicable privacy
              requirements and the services they provide.
            </Paragraph>

            <Paragraph>
              Their handling of information is also subject
              to their applicable terms, privacy policies,
              and data-processing practices.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Content, Search, and Media Providers">
            <Paragraph>
              Top 3 uses third-party services to retrieve
              information and media relating to entertainment
              and cultural content.
            </Paragraph>

            <Paragraph>
              Depending on the feature you use, a search
              query, content request, or media request may be
              transmitted to services including:
            </Paragraph>

            <BulletList
              items={[
                'TMDb.',
                'Google Books.',
                'Open Library.',
                'Apple Music.',
                'Apple podcast discovery services, including iTunes Search and Lookup and Apple Podcasts chart data.',
                'IGDB/Twitch.',
                'YouTube.',
                'Podcast publishers or media hosts when a podcast audio preview is played.',
              ]}
            />

            <Paragraph>
              Top 3 does not intentionally provide these
              content providers with your Top 3 password or
              your complete Top 3 social profile merely to
              perform a content search or retrieve media.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Other Users and People Viewing Shared Content">
            <Paragraph>
              Information you intentionally publish through
              Top 3 may be visible to other users according to
              the social and privacy features of the service.
            </Paragraph>

            <Paragraph>
              Eligible published public lists and associated profile
              information may also be accessible to people outside
              Top 3 through shared webpages, as described in the
              Sharing Outside Top 3 section above.
            </Paragraph>

            <Paragraph>
              When a link is shared externally, messaging services,
              social media platforms, and other third-party services
              may retrieve, display, and store the information and
              images associated with that link. Their handling of
              this information is subject to their own privacy
              practices.
            </Paragraph>
          </PolicySubsection>

          <PolicySubsection title="Legal, Safety, and Security Reasons">
            <Paragraph>
              We may disclose information where reasonably
              necessary to:
            </Paragraph>

            <BulletList
              items={[
                'Comply with applicable law, regulation, legal process, or lawful government request.',
                'Investigate fraud, abuse, harassment, threats, or other misuse.',
                "Enforce Top 3's rules or agreements.",
                'Protect the rights or property of Top 3 or others.',
                'Protect the safety and security of users or the public.',
              ]}
            />
          </PolicySubsection>

          <PolicySubsection title="Business Changes">
            <Paragraph>
              If Top 3 is transferred to a company or other
              organization in connection with a merger,
              acquisition, financing, reorganization, sale
              of assets, or similar transaction, information
              associated with the service may be transferred
              as part of that transaction, subject to
              applicable law.
            </Paragraph>
          </PolicySubsection>
        </PolicySection>

        <PolicySection title="6. Analytics">
          <Paragraph>
            Top 3 uses Amplitude to understand how users
            interact with the app.
          </Paragraph>

          <Paragraph>
            Analytics help us understand which features are
            being used, whether important product flows are
            being completed, and where the product may need
            improvement.
          </Paragraph>

          <Paragraph>
            Top 3&apos;s analytics implementation is intended
            for product analytics rather than advertising.
          </Paragraph>

          <Paragraph>
            Top 3 does not use Amplitude to serve third-party
            targeted advertisements or to track users across
            unrelated companies&apos; apps or websites for
            advertising purposes.
          </Paragraph>

          <Paragraph>
            When you delete your Top 3 account, Top 3 submits a
            request to Amplitude to delete analytics
            information associated with your Top 3 user
            identifier.
          </Paragraph>

          <Paragraph>
            Deletion requests processed by third-party
            services may not be completed instantaneously.
          </Paragraph>
        </PolicySection>

        <PolicySection title="7. Data Retention">
          <Paragraph>
            Top 3 generally retains account-associated
            information while your account remains active and
            as needed to provide the features of the service.
          </Paragraph>

          <Paragraph>
            Push notification tokens associated with your
            Top 3 account may be removed when you disable Top 3
            push notifications and are removed as part of the
            applicable account-deletion process.
          </Paragraph>

          <Paragraph>
            When you delete content or your account, Top 3
            removes or requests deletion of information as
            described in this Privacy Policy and according to
            the application&apos;s implemented deletion
            processes.
          </Paragraph>

          <Paragraph>
            Some information may be retained where reasonably
            necessary for:
          </Paragraph>

          <BulletList
            items={[
              'Moderation and safety records.',
              'Security and prevention of abuse.',
              'Investigation of misuse.',
              'Dispute resolution.',
              'Compliance with legal obligations.',
              'Other legitimate operational purposes permitted by applicable law.',
            ]}
          />

          <Paragraph>
            Reported or moderated content may therefore be
            retained in limited moderation records even when
            it is no longer publicly visible through Top 3.
          </Paragraph>

          <Paragraph>
            Third-party processors, backup systems, or other
            technical systems may require additional time to
            complete deletion after a deletion request is
            initiated.
          </Paragraph>

          <Paragraph>
            Previously shared links, screenshots, downloaded images,
            and cached social or messaging previews may remain
            available outside Top 3 after the original list is
            changed, made private, unpublished, removed, or deleted.
            Top 3 cannot guarantee the removal of copies retained by
            other people or independent third-party services.
          </Paragraph>

          <Paragraph>
            Top 3 does not intentionally retain personal
            information longer than reasonably necessary for
            the purposes for which it is processed, subject
            to legitimate legal, safety, security,
            moderation, and operational requirements.
          </Paragraph>
        </PolicySection>

        <PolicySection title="8. Account and Data Deletion">
          <Paragraph>
            You can permanently delete your Top 3 account
            using the account-deletion controls available
            within the app.
          </Paragraph>

          <Paragraph>
            The deletion flow communicates that account
            deletion is permanent.
          </Paragraph>

          <Paragraph>
            When account deletion succeeds, Top 3&apos;s
            implemented deletion process is designed to
            remove the authentication account and associated
            Top 3 account data according to Top 3&apos;s
            database and account relationships.
          </Paragraph>

          <Paragraph>
            This includes account-associated information such
            as:
          </Paragraph>

          <BulletList
            items={[
              'Your profile.',
              'Published lists.',
              'Comments.',
              'Likes.',
              'Follows and follow relationships.',
              'Other account-associated records handled by the deletion process.',
            ]}
          />

          <Paragraph>Where applicable, Top 3 also:</Paragraph>

          <BulletList
            items={[
              'Removes your stored profile image.',
              'Removes push notification tokens associated with the deleted Top 3 account.',
              'Submits a request to Amplitude to delete analytics information associated with your Top 3 user identifier.',
              'Revokes associated Sign in with Apple authorization for Apple-authenticated accounts.',
            ]}
          />

          <Paragraph>
            When account deletion succeeds, Top 3 also clears
            the recent-search history stored locally for that
            Top 3 account on the device used to perform the
            deletion.
          </Paragraph>

          <Paragraph>
            Some information may be retained where reasonably
            necessary for moderation records, safety and
            security, prevention of abuse, investigation of
            misuse, dispute resolution, legal obligations, or
            other legitimate purposes permitted by
            applicable law.
          </Paragraph>

          <Paragraph>
            Third-party deletion requests may require
            additional time to complete.
          </Paragraph>

          <Paragraph>
            Other cached or operating-system-managed
            information may remain temporarily until cleared
            by the application or operating system, or until
            the app is removed from the device.
          </Paragraph>

          <Paragraph>
            You may contact support@top3taste.com if you
            have questions about deleting your account or
            personal information.
          </Paragraph>
        </PolicySection>

        <PolicySection title="9. Your Privacy Choices and Rights">
          <Paragraph>
            Depending on where you live, you may have legal
            rights concerning your personal information.
          </Paragraph>

          <Paragraph>These may include rights to:</Paragraph>

          <BulletList
            items={[
              'Request information about personal information Top 3 holds about you.',
              'Request access to your personal information.',
              'Request correction of inaccurate information.',
              'Withdraw consent where processing is based on consent, subject to applicable legal restrictions.',
              'Request deletion of personal information.',
              'Object to or restrict certain uses of personal information where applicable.',
              'Make a complaint to an applicable privacy regulator.',
            ]}
          />

          <Paragraph>
            You can manage certain information directly
            within Top 3, including profile information,
            account visibility, following relationships,
            blocks, push notification preferences, and account
            deletion.
          </Paragraph>

          <Paragraph>
            You can change device permissions, such as
            photo-library and notification access, through
            your device settings.
          </Paragraph>

          <Paragraph>
            You can prevent future public access to your lists
            through Top 3&apos;s external sharing features by making
            your account private, or by unpublishing or deleting
            individual lists. These actions do not necessarily
            remove copies that have already been distributed outside
            Top 3.
          </Paragraph>

          <Paragraph>
            We encourage you to review your account visibility and
            published lists before participating in external
            sharing.
          </Paragraph>

          <Paragraph>
            To make a privacy request, contact
            support@top3taste.com.
          </Paragraph>

          <Paragraph>
            We may need to verify your identity before
            fulfilling certain requests in order to protect
            your account and information.
          </Paragraph>
        </PolicySection>

        <PolicySection title="10. Security">
          <Paragraph>
            Top 3 uses technical safeguards intended to help
            protect personal information and relies on
            established service providers for authentication,
            database infrastructure, storage, and other
            technical services.
          </Paragraph>

          <Paragraph>
            Access to Top 3 data and functionality is
            controlled through the application&apos;s
            authentication, authorization, and backend
            security mechanisms.
          </Paragraph>

          <Paragraph>
            However, no internet service, application,
            transmission method, or storage system can
            guarantee absolute security.
          </Paragraph>

          <Paragraph>
            You are responsible for protecting access to your
            account and device.
          </Paragraph>

          <Paragraph>
            If you believe your Top 3 account or information
            may have been compromised, please contact
            support@top3taste.com.
          </Paragraph>
        </PolicySection>

        <PolicySection title="11. International Processing">
          <Paragraph>
            Top 3 is operated from Ontario, Canada.
          </Paragraph>

          <Paragraph>
            Some third-party services used to operate Top 3
            may process or store information outside Ontario
            or Canada.
          </Paragraph>

          <Paragraph>
            As a result, information processed by those
            providers may be subject to the laws of the
            jurisdictions in which they operate or process
            information, including lawful access requirements
            applicable in those jurisdictions.
          </Paragraph>

          <Paragraph>
            The specific processing locations used by
            third-party providers may change according to
            their infrastructure and service arrangements.
          </Paragraph>
        </PolicySection>

        <PolicySection title="12. Children and Teen Users">
          <Paragraph>
            Top 3 is intended for users who are 13 years of
            age or older.
          </Paragraph>

          <Paragraph>
            Children under 13 are not permitted to create a
            Top 3 account.
          </Paragraph>

          <Paragraph>
            Top 3 is not designed or directed specifically to
            children under 13, and we do not knowingly seek
            to collect personal information from children
            under 13.
          </Paragraph>

          <Paragraph>
            Top 3 does not currently collect a user&apos;s
            birthdate or perform age verification as part of
            account creation. Users are responsible for
            complying with Top 3&apos;s minimum-age
            requirement.
          </Paragraph>

          <Paragraph>
            If we learn that a child under 13 has created an
            account or provided personal information through
            Top 3, we may take steps to remove the account and
            associated information as appropriate.
          </Paragraph>

          <Paragraph>
            If you are a parent or guardian and believe that
            a child under 13 has provided personal
            information to Top 3, please contact
            support@top3taste.com.
          </Paragraph>

          <Paragraph>
            We recognize that teenagers may require
            additional care when making privacy decisions and
            aim to provide understandable information and
            privacy controls that allow users to make
            informed choices about their participation in
            Top 3.
          </Paragraph>

          <Paragraph>
            Teen users should carefully consider the information
            they include in public profiles and published lists,
            particularly because public content may be shared with
            people outside Top 3. We encourage younger users to
            discuss their privacy choices with a parent, guardian,
            or trusted adult.
          </Paragraph>
        </PolicySection>

        <PolicySection title="13. Third-Party Services and Content">
          <Paragraph>
            Top 3 uses and interacts with third-party services
            for authentication, infrastructure, analytics,
            push notifications, content search, metadata,
            previews, trailers, and other functionality.
          </Paragraph>

          <Paragraph>
            Third-party services operate under their own
            terms and privacy policies.
          </Paragraph>

          <Paragraph>
            When you interact with functionality that
            communicates directly or indirectly with a
            third-party provider, that provider may process
            information associated with the request according
            to its own privacy practices.
          </Paragraph>

          <Paragraph>
            Top 3 does not control the independent privacy
            practices of third-party services except to the
            extent a provider processes information on
            Top 3&apos;s behalf under its service relationship
            with Top 3.
          </Paragraph>

          <Paragraph>
            We encourage you to review the privacy policies
            of third-party services you choose to interact
            with.
          </Paragraph>
        </PolicySection>

        <PolicySection title="14. Changes to This Privacy Policy">
          <Paragraph>
            We may update this Privacy Policy as Top 3
            evolves, its data practices change, or applicable
            requirements change.
          </Paragraph>

          <Paragraph>
            When we update this policy, we will update the
            Last Updated date at the top of the policy.
          </Paragraph>

          <Paragraph>
            If a change materially affects how personal
            information is collected, used, or disclosed,
            Top 3 will provide additional notice or obtain
            consent where required by applicable law.
          </Paragraph>
        </PolicySection>

        <PolicySection title="15. Contact">
          <Paragraph>
            If you have questions, concerns, complaints, or
            requests concerning this Privacy Policy or your
            personal information, contact:
          </Paragraph>

          <View style={styles.contact}>
            <AppText
              variant="headline"
              style={styles.contactName}>
              Jeremy Linskill
            </AppText>
            <AppText variant="legalBody">
              Toronto, Ontario, Canada
            </AppText>
            <AppText variant="legalBody">
              support@top3taste.com
            </AppText>
          </View>
        </PolicySection>
      </Reanimated.ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  content: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SCREEN_HEADER_HEIGHT,
    paddingBottom: 48,
  },

  pageHeaderContainer: {
    marginHorizontal: -SPACING.xl,
  },

  meta: {
    marginTop: SPACING.sm,
    marginBottom: SPACING.lg,
  },

  section: {
    marginTop: SPACING.xl,
  },

  sectionTitle: {
    marginBottom: SPACING.md,
  },

  subsection: {
    marginTop: SPACING.lg,
  },

  subsectionTitle: {
    marginBottom: SPACING.sm,
  },

  body: {
    marginBottom: SPACING.md,
  },

  bulletList: {
    marginBottom: SPACING.md,
  },

  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },

  bullet: {
    width: 18,
  },

  bulletText: {
    flex: 1,
  },

  contact: {
    marginBottom: SPACING.md,
  },

  contactName: {
    marginBottom: 4,
  },

});