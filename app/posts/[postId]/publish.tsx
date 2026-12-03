import { Facts, InfoPanel, displayDate } from "@/components/information";
import { useFocusedRefresh } from "@/hooks/useFocusedRefresh";
import { EssentialSection } from "@/components/essential";
import { publishActions } from "@/shared/publish-actions";
import { useCapabilities } from "@/auth/capabilities";
import { Alert } from "@/components/feedback";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { api } from "@/api/client";
import { Button, Card, PageHeader, PageScroll, StatusBadge } from "@/components/ui";
import { useResponsive } from "@/hooks/useResponsive";
import { colors, spacing } from "@/theme/tokens";
import type { MarketingPost } from "@/types/domain";

export default function PublishDecisionScreen() {
  const can = useCapabilities();
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const router = useRouter();
  const [post, setPost] = useState<MarketingPost>();
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const [working, setWorking] = useState(false);
  const [loadError, setLoadError] = useState("");
  const { wide } = useResponsive();

  async function load(isCurrent = refresh.active) {
    if (!postId) return;
    setLoadError("");
    try {
      const [nextPost, clients] = await Promise.all([api.getPost(postId), api.getClients()]);
      if (!isCurrent()) return;
      setTimezone(
        clients.find((client) => client.id === nextPost.clientId)?.timezone ||
          Intl.DateTimeFormat().resolvedOptions().timeZone,
      );
      setPost(nextPost);
    } catch (error) {
      if (!isCurrent()) return;
      setLoadError(error instanceof Error ? error.message : "Unable to load post.");
    }
  }

  const refresh = useFocusedRefresh(
    (context) => (working ? Promise.resolve() : load(context.current)),
    [postId],
  );

  if (!post) {
    return (
      <PageScroll>
        <Card subtle>
          <Text style={styles.title}>{loadError ? "Post unavailable" : "Loading post…"}</Text>
          {!!loadError && <Text style={styles.sub}>{loadError}</Text>}
          {!!loadError && (
            <Text onPress={refresh} style={styles.retry}>
              Try again
            </Text>
          )}
        </Card>
      </PageScroll>
    );
  }

  async function keep() {
    setWorking(true);
    try {
      await api.keepSchedule(post!.id);
      Alert.alert("Schedule kept", "BrandSparQ will publish at the scheduled time.");
      if (router.canGoBack()) router.back();
      else router.replace({ pathname: "/calendar", params: { clientId: post!.clientId } });
    } catch (error) {
      Alert.alert("Unable to update", error instanceof Error ? error.message : "Try again.");
    } finally {
      setWorking(false);
    }
  }

  async function publishNow() {
    setWorking(true);
    try {
      await api.publishNow(post!.id);
      Alert.alert("Queued to publish", "BrandSparQ has started the publishing job.");
      if (router.canGoBack()) router.back();
      else router.replace({ pathname: "/calendar", params: { clientId: post!.clientId } });
    } catch (error) {
      Alert.alert("Unable to publish", error instanceof Error ? error.message : "Try again.");
    } finally {
      setWorking(false);
    }
  }

  const actions = publishActions(post);
  return (
    <PageScroll>
      <PageHeader
        title="Ready to publish?"
        subtitle={`${post.clientName || "Client"} · ${post.platform.toUpperCase()}`}
        action={<StatusBadge label={post.status} />}
      />

      <Card style={styles.scheduleCard}>
        <Facts
          items={[
            {
              label: "Scheduled",
              value: displayDate(post.scheduledPublishAt, timezone, "No time selected"),
            },
            { label: "Publishing time zone", value: timezone },
          ]}
        />
        <Text style={styles.sub}>{post.title}</Text>
      </Card>

      <Card subtle>
        <InfoPanel title="Publishing status">
          <Text style={styles.sub}>{actions.message}</Text>
        </InfoPanel>
      </Card>
      <View style={[styles.actions, wide && styles.actionsWide]}>
        {actions.keep && can("calendar_manage", post.clientId) && (
          <Button
            label={working ? "Updating…" : "Keep schedule"}
            onPress={working ? undefined : keep}
          />
        )}
        {actions.resume && can("calendar_manage", post.clientId) && (
          <Button
            label="Resume schedule"
            onPress={
              working
                ? undefined
                : async () => {
                    setWorking(true);
                    try {
                      await api.pausedAction(post.id, "resume");
                      await refresh();
                    } catch (error) {
                      Alert.alert(
                        "Unable to resume",
                        error instanceof Error ? error.message : "Try again.",
                      );
                    } finally {
                      setWorking(false);
                    }
                  }
            }
          />
        )}
        {actions.reschedule && can("calendar_manage", post.clientId) && (
          <Button
            label="Reschedule"
            secondary
            onPress={working ? undefined : () => router.push(`/posts/${post.id}/reschedule`)}
          />
        )}
        {actions.publish && can("publish", post.clientId) && (
          <Button label="Publish now" secondary onPress={working ? undefined : publishNow} />
        )}
        <Button
          label="Open post"
          secondary
          onPress={working ? undefined : () => router.push(`/posts/${post.id}`)}
        />
        {post.status === "failed" && can("system_manage") && (
          <Button label="Open System Health" onPress={() => router.push("/system")} />
        )}
      </View>

      <EssentialSection title="Publishing options explained" defaultOpen={false}>
        <Text style={styles.sub}>
          Keeping the schedule leaves the approved calendar intact. Rescheduling moves the post.
          Publish Now sends it to the publishing queue immediately.
        </Text>
      </EssentialSection>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "700",
  },
  scheduleCard: {
    minHeight: 110,
    justifyContent: "center",
    backgroundColor: "#F7FBFF",
  },
  label: {
    color: colors.primary,
    fontSize: 12,
    textTransform: "uppercase",
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  time: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "700",
  },
  sub: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  actions: {
    gap: spacing.sm,
  },
  actionsWide: {
    flexDirection: "row",
  },
  action: {
    flex: 1,
  },
  controlTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
  retry: {
    color: colors.primary,
    fontWeight: "800",
  },
});
