import { Facts, HelpDetails, InfoPanel, displayDate } from "@/components/information";
import { useFocusedRefresh } from "@/hooks/useFocusedRefresh";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { refreshPages } from "@/shared/refresh-pages";
import { useInbox } from "@/notifications/inbox";
import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import { useRouter, type Href } from "expo-router";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Alert } from "@/components/feedback";
import { api } from "@/api/client";
import { notificationRoute } from "@/shared/notification-route";
import { IconButton } from "@/components/icon-button";
import { Button, Card, PageHeader, PageList, StatusBadge } from "@/components/ui";
import { colors } from "@/theme/tokens";

export default function NotificationsScreen() {
  const router = useRouter();
  const { refresh: refreshInbox } = useInbox();
  const [items, setItems] = useState<any[]>([]);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const search = useDebouncedValue(query);
  const [error, setError] = useState("");
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const version = useRef(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  async function load(more = false, isCurrent = refresh.active, preserve = false) {
    const current = ++version.current;
    setLoading(true);
    try {
      let result = await api.getNotifications({
        search,
        filter,
        ...(more && nextCursor ? { cursor: nextCursor } : {}),
      });
      if (preserve && !more)
        result = {
          ...result,
          ...(await refreshPages(result, items.length, (cursor) => {
            if (!isCurrent()) throw new Error("Refresh canceled");
            return api.getNotifications({ search, filter, cursor });
          })),
        };
      if (current !== version.current || !isCurrent()) return;
      setError("");
      setItems((old) =>
        more
          ? [...old, ...result.data.filter((row) => !old.some((item) => item.id === row.id))]
          : result.data,
      );
      setNextCursor(result.nextCursor);
      setUnreadCount(result.unreadCount);
      void refreshInbox();
      if (!more)
        setSelected((old) =>
          preserve ? old.filter((id) => result.data.some((item) => item.id === id)) : [],
        );
    } catch (e) {
      if (current === version.current && isCurrent())
        setError(e instanceof Error ? e.message : "Unable to load notifications.");
    } finally {
      if (current === version.current && isCurrent()) setLoading(false);
    }
  }
  const refresh = useFocusedRefresh(
    async (context) => {
      if ((busy && context.reason !== "manual") || (context.reason === "poll" && loading)) return;
      await load(false, context.current, true);
    },
    [search, filter],
    30000,
  );
  const unread = unreadCount;
  const visible = items;
  async function open(item: any) {
    if (busy) return;
    setBusy(true);
    const route = notificationRoute(item);
    if (route) router.push(route as Href);
    try {
      await api.markNotificationRead(item.id);
      setItems((old) =>
        filter === "unread"
          ? old.filter((row) => row.id !== item.id)
          : old.map((row) =>
              row.id === item.id ? { ...row, read_at: new Date().toISOString() } : row,
            ),
      );
      setSelected((old) => old.filter((id) => id !== item.id));
      void refreshInbox();
      setUnreadCount((old) => Math.max(0, old - Number(!item.read_at)));
    } catch {
      Alert.alert(
        "Read status not saved",
        "The notification remains new. You can still open its destination and retry marking it read later.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    setBusy(true);
    try {
      await api.deleteNotifications(selected);
      setItems((old) => old.filter((item) => !selected.includes(item.id)));
      setSelected([]);
      await refresh();
    } catch (e) {
      Alert.alert("Unable to delete notifications", e instanceof Error ? e.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }
  async function markAll() {
    setBusy(true);
    try {
      await api.markAllNotificationsRead();
      await refresh();
    } catch (e) {
      Alert.alert(
        "Unable to mark notifications read",
        e instanceof Error ? e.message : "Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const allSelected = visible.length > 0 && visible.every((item) => selected.includes(item.id));
  return (
    <PageList
      data={visible}
      keyExtractor={(item) => item.id}
      extraData={{ selected, busy }}
      refreshing={loading}
      onRefresh={() => void refresh()}
      header={
        <>
          <PageHeader
            title="Notifications"
            subtitle={`${unread} new · Tap a notification to open it.`}
            action={
              <IconButton
                label="Refresh notifications"
                busy={loading}
                onPress={() => void refresh()}
              />
            }
          />
          <TextInput
            accessibilityLabel="Search notifications"
            placeholder="Search notifications"
            value={query}
            onChangeText={setQuery}
            style={{
              minHeight: 48,
              padding: 12,
              color: colors.text,
              backgroundColor: colors.surface,
              borderRadius: 12,
            }}
          />
          <HelpDetails title="About selecting notifications">
            <Text style={styles.time}>
              Select all selects this loaded list (up to 100 at a time).
            </Text>
          </HelpDetails>
          <View style={styles.toolbar}>
            {["all", "unread", "failed"].map((value) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: filter === value }}
                onPress={() => setFilter(value)}
                style={[styles.filter, filter === value && styles.active]}
              >
                <Text style={{ color: filter === value ? colors.white : colors.text }}>
                  {value === "unread" ? "New" : value === "failed" ? "Issues" : "All"}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.toolbar}>
            <Button
              label={allSelected ? "Deselect all" : "Select all"}
              small
              secondary
              onPress={
                busy || !visible.length
                  ? undefined
                  : () =>
                      setSelected((old) =>
                        allSelected
                          ? old.filter((id) => !visible.some((item) => item.id === id))
                          : [...new Set([...old, ...visible.map((item) => item.id)])].slice(0, 100),
                      )
              }
            />
            {!!selected.length && (
              <Button
                label={`Delete (${selected.length})`}
                small
                danger
                onPress={busy ? undefined : remove}
              />
            )}
            {!!unread && (
              <Button label="Mark all read" small secondary onPress={busy ? undefined : markAll} />
            )}
          </View>
          {!!error && (
            <Card subtle>
              <Text accessibilityRole="alert">{error}</Text>
              <Button label="Retry notifications" onPress={() => void refresh()} />
            </Card>
          )}
        </>
      }
      renderItem={({ item }) => (
        <Card key={item.id} style={[{ padding: 12, gap: 8 }, !item.read_at && styles.newCard]}>
          <View style={styles.row}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={`Select ${item.title || item.type}`}
              accessibilityState={{ checked: selected.includes(item.id), disabled: busy }}
              disabled={busy}
              onPress={() =>
                setSelected((old) =>
                  old.includes(item.id)
                    ? old.filter((id) => id !== item.id)
                    : [...old, item.id].slice(0, 100),
                )
              }
              style={styles.checkbox}
            >
              <Ionicons
                name={selected.includes(item.id) ? "checkbox" : "square-outline"}
                color={colors.primary}
                size={26}
              />
            </Pressable>
            {!item.read_at && <Text style={styles.newText}>NEW</Text>}
            <StatusBadge label={item.status || "sent"} />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.title || item.type}`}
            disabled={busy}
            onPress={() => open(item)}
            style={styles.notice}
          >
            <Text style={styles.title}>{item.title || item.type}</Text>
            {!!item.body && (
              <Text style={styles.body} numberOfLines={3}>
                {item.body}
              </Text>
            )}
            <Facts items={[{ label: "Received", value: displayDate(item.created_at) }]} />
            {!!item.error_message && (
              <InfoPanel title="Delivery needs attention" tone="warning">
                <Text style={styles.error}>{item.error_message}</Text>
              </InfoPanel>
            )}
            {!!notificationRoute(item) && <Text style={styles.newText}>View details →</Text>}
          </Pressable>
          {!!item.deliveries?.length && (
            <Facts
              items={item.deliveries.map((d: any, index: number) => ({
                label: `${d.channel} delivery ${index + 1}`,
                value: d.status,
              }))}
            />
          )}
        </Card>
      )}
      footer={
        <>
          {!!nextCursor && (
            <Button
              label={loading ? "Loading…" : "Load more notifications"}
              secondary
              onPress={loading ? undefined : () => void load(true)}
            />
          )}
        </>
      }
      empty={
        <Card>
          <Text style={styles.body}>
            {loading ? "Loading notifications…" : "No notifications in this view."}
          </Text>
        </Card>
      }
    />
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filter: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: colors.surface,
  },
  active: { backgroundColor: colors.primary },
  newCard: { borderLeftColor: colors.primary, borderLeftWidth: 3 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  checkbox: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  check: { fontSize: 26, color: colors.primary },
  newText: { color: colors.primary, fontWeight: "800", fontSize: 12 },
  notice: { gap: 6, minHeight: 48 },
  title: { color: colors.text, fontWeight: "800", fontSize: 15 },
  body: { color: colors.muted, lineHeight: 22 },
  time: { color: colors.muted, fontSize: 12, lineHeight: 20 },
  error: { color: colors.danger },
});
