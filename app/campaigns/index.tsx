import { Facts } from "@/components/information";
import { useFocusedRefresh } from "@/hooks/useFocusedRefresh";
import { Link } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "@/api/client";
import { Button, Card, PageHeader, PageScroll, StatusBadge } from "@/components/ui";
import { colors, spacing } from "@/theme/tokens";

export default function CampaignsScreen() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(24);
  const filtered = campaigns.filter((row) =>
    `${row.name || ""} ${row.client_name || ""} ${row.objective || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  async function load(isCurrent = refresh.active) {
    setError("");
    try {
      const result = await api.getCampaigns();
      if (isCurrent()) setCampaigns(result.data);
    } catch (err) {
      if (!isCurrent()) return;
      setError(err instanceof Error ? err.message : "Unable to load campaigns.");
    }
  }

  const refresh = useFocusedRefresh((context) => load(context.current), []);
  return (
    <PageScroll>
      <PageHeader title="Campaigns" subtitle="Plans, progress, and published content." />
      {error && (
        <Card subtle>
          <Text style={styles.title}>Campaigns unavailable</Text>
          <Text style={styles.meta}>{error}</Text>
          <Pressable onPress={refresh}>
            <Text style={styles.retry}>Try again</Text>
          </Pressable>
        </Card>
      )}
      <TextInput
        accessibilityLabel="Search campaigns"
        placeholder="Search campaigns"
        value={search}
        onChangeText={(value) => {
          setSearch(value);
          setVisibleCount(24);
        }}
        style={{
          minHeight: 48,
          padding: 12,
          color: colors.text,
          backgroundColor: colors.surface,
          borderRadius: 12,
        }}
      />
      <Text style={{ color: colors.muted }}>{filtered.length} matching campaigns</Text>
      <View style={styles.grid}>
        {filtered.slice(0, visibleCount).map((campaign) => (
          <Link key={campaign.id} href={`/campaigns/${campaign.id}`} asChild>
            <Pressable style={styles.item}>
              <Card style={styles.card}>
                <View style={styles.row}>
                  <StatusBadge label={campaign.status || "draft"} />
                  <Text style={styles.client}>{campaign.client_name || campaign.client_id}</Text>
                </View>
                <Text style={styles.title} numberOfLines={2}>
                  {campaign.name}
                </Text>
                <Text style={styles.meta}>{campaign.objective || "General campaign"}</Text>
                <View style={styles.stats}>
                  <Facts
                    items={[
                      { label: "Posts", value: campaign.post_count || 0 },
                      { label: "Review", value: campaign.review_count || 0 },
                      { label: "Published", value: campaign.published_count || 0 },
                    ]}
                  />
                </View>
              </Card>
            </Pressable>
          </Link>
        ))}
        {!campaigns.length && (
          <Card subtle>
            <Text style={styles.meta}>No campaigns yet.</Text>
          </Card>
        )}
      </View>
      {filtered.length > visibleCount && (
        <Button
          label="Show more campaigns"
          secondary
          onPress={() => setVisibleCount((count) => count + 24)}
        />
      )}
    </PageScroll>
  );
}
const styles = StyleSheet.create({
  grid: { gap: spacing.sm },
  item: { width: "100%" },
  card: { minHeight: 0, gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  client: { color: colors.muted, fontSize: 12, fontWeight: "800" },
  title: { color: colors.text, fontSize: 16, fontWeight: "700" },
  meta: { color: colors.muted, lineHeight: 21 },
  stats: { marginTop: "auto", gap: 12 },
  stat: { color: colors.primary, fontWeight: "800", fontSize: 12 },
  retry: { color: colors.primary, fontWeight: "800" },
});
