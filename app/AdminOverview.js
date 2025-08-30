// AdminOverview.js
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  TouchableOpacity,
  TextInput,
  Platform,
  ScrollView,
} from "react-native";
import { supabase } from "./supabaseClient"; 
import {
  VictoryPie,
  VictoryChart,
  VictoryLine,
  VictoryBar,
  VictoryAxis,
  VictoryTheme,
  VictoryTooltip,
} from "victory-native";
import { format, subDays, eachDayOfInterval } from "date-fns";

/*
  AdminOverview
  - Summary cards
  - Charts:
     - Reports trend (line)
     - Pickups trend (bar)
     - Roles distribution (pie)
  - Quick stats
  - Recent activity list (combined)
  - Date-range quick filters
*/

export default function AdminOverview() {
  const [loading, setLoading] = useState(true);

  // raw data
  const [profiles, setProfiles] = useState([]);
  const [wasteReports, setWasteReports] = useState([]);
  const [pickups, setPickups] = useState([]);
  const [ewallets, setEwallets] = useState([]);
  const [rewards, setRewards] = useState([]);

  // UI controls
  const [daysRange, setDaysRange] = useState(30);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchAll();
  }, [daysRange]);

  async function fetchAll() {
    setLoading(true);
    try {
      // load everything we'll need (limit ranges to reasonable numbers)
      const sinceIso = subDays(new Date(), Math.max(90, daysRange)).toISOString();

      const [pRes, wRes, puRes, eRes, rRes] = await Promise.all([
        supabase.from("profiles").select("id,full_name,email,role,created_at"),
        supabase
          .from("waste_reports")
          .select("id,user_id,description,status,created_at")
          .gte("created_at", sinceIso),
        supabase
          .from("scheduled_pickups")
          .select("id,user_id,description,status,created_at")
          .gte("created_at", sinceIso),
        supabase
          .from("ewallet")
          .select("ewallet_id,user_id,points,total_earned,wallet_balance,history,rewards_redeemed,rewards_unlocked,last_updated"),
        supabase.from("rewards").select("reward_id,reward_name,required_points,active"),
      ]);

      if (pRes.error) throw pRes.error;
      if (wRes.error) throw wRes.error;
      if (puRes.error) throw puRes.error;
      if (eRes.error) throw eRes.error;
      if (rRes.error) throw rRes.error;

      setProfiles(pRes.data || []);
      setWasteReports(wRes.data || []);
      setPickups(puRes.data || []);
      setEwallets(eRes.data || []);
      setRewards(rRes.data || []);
    } catch (err) {
      console.error("Fetch error", err);
      // you can show Alert here if you want
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  // Derived aggregates
  const stats = useMemo(() => {
    const totalUsers = profiles.length;
    const rolesCount = profiles.reduce((acc, p) => {
      const r = p.role || "citizen";
      acc[r] = (acc[r] || 0) + 1;
      return acc;
    }, {});
    const totalReports = wasteReports.length;
    const totalPickups = pickups.length;
    const totalRewards = rewards.length;

    // Points aggregates from ewallet table
    let totalPointsDistributed = 0;
    let totalPointsRedeemed = 0;
    let totalWalletBalance = 0;
    ewallets.forEach((w) => {
      totalPointsDistributed += Number(w.total_earned || 0);
      totalWalletBalance += Number(w.wallet_balance || 0) || 0;

      // parse history to find redeemed points (history assumed JSON-string or null)
      if (w.history) {
        try {
          const hist = typeof w.history === "string" ? JSON.parse(w.history) : w.history;
          for (const h of hist || []) {
            // heuristics: if points string starts with '-' or has points_used or activity contains 'Redeemed'
            if (h.points && String(h.points).trim().startsWith("-")) {
              const num = parseInt(String(h.points).replace(/[^\d-]/g, ""), 10) || 0;
              totalPointsRedeemed += Math.abs(num);
            } else if (h.points_used) {
              totalPointsRedeemed += Number(h.points_used || 0);
            } else if (h.activity && String(h.activity).toLowerCase().includes("redeem")) {
              const maybe = Number(h.points || 0);
              totalPointsRedeemed += maybe;
            }
          }
        } catch (e) {
          // ignore parse errors
        }
      }

      // also if rewards_redeemed exists (text), we can't easily compute numeric; skip
    });

    return {
      totalUsers,
      rolesCount,
      totalReports,
      totalPickups,
      totalRewards,
      totalPointsDistributed,
      totalPointsRedeemed,
      totalWalletBalance,
    };
  }, [profiles, wasteReports, pickups, rewards, ewallets]);

  // Trend data helpers (daily counts for last N days)
  const buildDailySeries = (rows, dateKey = "created_at") => {
    const end = new Date();
    const start = subDays(end, daysRange - 1);
    const days = eachDayOfInterval({ start, end });
    const map = {};
    days.forEach((d) => (map[format(d, "yyyy-MM-dd")] = 0));
    (rows || []).forEach((r) => {
      if (!r?.[dateKey]) return;
      const d = format(new Date(r[dateKey]), "yyyy-MM-dd");
      if (map[d] === undefined) return;
      map[d] += 1;
    });
    return days.map((d) => ({ x: format(d, "MM-dd"), y: map[format(d, "yyyy-MM-dd")] }));
  };

  const reportTrend = useMemo(() => buildDailySeries(wasteReports, "created_at"), [wasteReports, daysRange]);
  const pickupTrend = useMemo(() => buildDailySeries(pickups, "created_at"), [pickups, daysRange]);

  // Recent activity (merge and sort)
  const recentActivity = useMemo(() => {
    const activities = [];

    wasteReports.forEach((r) => activities.push({
      id: `wr-${r.id}`,
      type: "Waste Report",
      user: r.user_id,
      info: r.description || "-",
      date: r.created_at,
      status: r.status || "unknown",
    }));

    pickups.forEach((p) => activities.push({
      id: `pu-${p.id}`,
      type: "Pickup Request",
      user: p.user_id,
      info: p.description || "-",
      date: p.created_at,
      status: p.status || "unknown",
    }));

    // parse ewallet.history into recent events
    ewallets.forEach((w) => {
      if (!w.history) return;
      try {
        const hist = typeof w.history === "string" ? JSON.parse(w.history) : w.history;
        (hist || []).forEach((h, idx) => {
          activities.push({
            id: `ew-${w.ewallet_id}-${idx}`,
            type: h.activity || (h.reward ? "Redemption" : "Wallet Event"),
            user: w.user_id,
            info: h.activity || h.reward || JSON.stringify(h),
            date: h.date || w.last_updated || new Date().toISOString(),
            status: "",
          });
        });
      } catch (e) {
        // ignore
      }
    });

    // sort descending by date and take top 30
    activities.sort((a, b) => new Date(b.date) - new Date(a.date));
    return activities.slice(0, 30);
  }, [wasteReports, pickups, ewallets]);

  // small utility to format big numbers
  const formatNum = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${n}`);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#39D98A" />
        <Text style={{ color: "#aaa", marginTop: 8 }}>Loading admin overview…</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.page}>
      <View style={styles.headerRow}>
        <Text style={styles.pageTitle}>Admin Overview</Text>

        <View style={styles.rangeControls}>
          <TouchableOpacity style={[styles.rangeBtn, daysRange === 7 && styles.rangeActive]} onPress={() => setDaysRange(7)}>
            <Text style={[styles.rangeText, daysRange === 7 && styles.rangeTextActive]}>7d</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.rangeBtn, daysRange === 30 && styles.rangeActive]} onPress={() => setDaysRange(30)}>
            <Text style={[styles.rangeText, daysRange === 30 && styles.rangeTextActive]}>30d</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.rangeBtn, daysRange === 90 && styles.rangeActive]} onPress={() => setDaysRange(90)}>
            <Text style={[styles.rangeText, daysRange === 90 && styles.rangeTextActive]}>90d</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.refreshBtn} onPress={() => { setRefreshing(true); fetchAll(); }}>
            <Text style={styles.refreshText}>{refreshing ? "Refreshing..." : "Refresh"}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Summary cards */}
      <View style={styles.cardsRow}>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>👥 Users</Text>
          <Text style={styles.cardValue}>{formatNum(stats.totalUsers)}</Text>
          <Text style={styles.cardSub}>Roles: {Object.keys(stats.rolesCount).map(k => `${k}(${stats.rolesCount[k]})`).join(", ")}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>🗑 Waste Reports</Text>
          <Text style={styles.cardValue}>{formatNum(stats.totalReports)}</Text>
          <Text style={styles.cardSub}>In last {daysRange} days: {reportTrend.reduce((s, p) => s + p.y, 0)}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>🚛 Pickups</Text>
          <Text style={styles.cardValue}>{formatNum(stats.totalPickups)}</Text>
          <Text style={styles.cardSub}>In last {daysRange} days: {pickupTrend.reduce((s, p) => s + p.y, 0)}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>🎁 Rewards</Text>
          <Text style={styles.cardValue}>{formatNum(stats.totalRewards)}</Text>
          <Text style={styles.cardSub}>Redeemed pts: {formatNum(stats.totalPointsRedeemed)}</Text>
        </View>
      </View>

      {/* Charts row */}
      <View style={styles.chartsRow}>
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Reports Trend (last {daysRange} days)</Text>
          <VictoryChart theme={VictoryTheme.material} height={200}>
            <VictoryLine
              data={reportTrend}
              interpolation="monotoneX"
              style={{ data: { stroke: "#39D98A" } }}
            />
            <VictoryAxis fixLabelOverlap />
            <VictoryAxis dependentAxis />
          </VictoryChart>
        </View>

        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Pickups Trend (last {daysRange} days)</Text>
          <VictoryChart theme={VictoryTheme.material} height={200}>
            <VictoryBar
              data={pickupTrend}
              style={{ data: { fill: "#6FCF97" } }}
              barRatio={0.8}
            />
            <VictoryAxis fixLabelOverlap />
            <VictoryAxis dependentAxis />
          </VictoryChart>
        </View>
      </View>

      {/* Pie chart for roles */}
      <View style={styles.pieRow}>
        <View style={styles.pieCard}>
          <Text style={styles.chartTitle}>User Roles Distribution</Text>
          <VictoryPie
            data={Object.entries(stats.rolesCount).map(([role, value]) => ({ x: role, y: value }))}
            colorScale={["#39D98A", "#6FCF97", "#f6c85f", "#f2726f", "#9b59b6"]}
            height={200}
            labelRadius={({ innerRadius }) => 50}
            labels={({ datum }) => `${datum.x}\n${datum.y}`}
          />
        </View>

        <View style={styles.pieCard}>
          <Text style={styles.chartTitle}>Points (Distributed vs Redeemed)</Text>
          <VictoryPie
            data={[
              { x: "Distributed", y: stats.totalPointsDistributed || 0 },
              { x: "Redeemed", y: stats.totalPointsRedeemed || 0 },
            ]}
            colorScale={["#39D98A", "#ff6b6b"]}
            height={200}
            labels={({ datum }) => `${datum.x}\n${formatNum(datum.y)}`}
          />
        </View>
      </View>

      {/* Recent activities */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <FlatList
          data={recentActivity}
          keyExtractor={(i) => i.id}
          renderItem={({ item }) => (
            <View style={styles.activityRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.activityType}>{item.type}</Text>
                <Text style={styles.activityInfo}>{item.info}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.activityDate}>{format(new Date(item.date), "yyyy-MM-dd HH:mm")}</Text>
                <Text style={styles.activityStatus}>{item.status}</Text>
              </View>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: "#222", marginVertical: 6 }} />}
        />
      </View>

      {/* Latest rewards list */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Rewards List</Text>
        <FlatList
          data={rewards}
          keyExtractor={(r) => r.reward_id}
          horizontal
          renderItem={({ item }) => (
            <View style={styles.rewardItem}>
              <Text style={styles.rewardName}>{item.reward_name}</Text>
              <Text style={styles.rewardSmall}>{item.required_points} pts</Text>
              <Text style={styles.rewardSmall}>{item.active ? "Active" : "Inactive"}</Text>
            </View>
          )}
        />
      </View>

      <View style={{ height: 60 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#0f1111", padding: 12 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0f1111" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  pageTitle: { color: "#fff", fontSize: 24, fontWeight: "700" },
  rangeControls: { flexDirection: "row", alignItems: "center" },
  rangeBtn: { padding: 8, borderRadius: 8, backgroundColor: "transparent", marginRight: 8 },
  rangeActive: { backgroundColor: "#1b1f1f" },
  rangeText: { color: "#aaa" },
  rangeTextActive: { color: "#fff" },
  refreshBtn: { padding: 8, backgroundColor: "#39D98A", borderRadius: 8 },
  refreshText: { color: "#000", fontWeight: "700" },

  cardsRow: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  card: { width: "48%", backgroundColor: "#161819", padding: 12, borderRadius: 12, marginBottom: 8 },
  cardLabel: { color: "#9aa9a0", fontSize: 12 },
  cardValue: { color: "#fff", fontSize: 20, fontWeight: "700", marginVertical: 6 },
  cardSub: { color: "#9aa9a0", fontSize: 12 },

  chartsRow: { flexDirection: "row", justifyContent: "space-between", gap: 8, marginBottom: 12 },
  chartCard: { width: "100%", backgroundColor: "#161819", borderRadius: 12, padding: 8, marginBottom: 12 },

  pieRow: { flexDirection: "row", justifyContent: "space-between", gap: 8, marginBottom: 12 },
  pieCard: { width: "48%", backgroundColor: "#161819", borderRadius: 12, padding: 8 },

  section: { marginTop: 12, backgroundColor: "#161819", padding: 12, borderRadius: 12 },
  sectionTitle: { color: "#fff", fontSize: 18, fontWeight: "700", marginBottom: 8 },

  activityRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
  activityType: { color: "#fff", fontWeight: "700" },
  activityInfo: { color: "#cfcfcf", fontSize: 13 },
  activityDate: { color: "#9aa9a0", fontSize: 12 },
  activityStatus: { color: "#9aa9a0", fontSize: 12 },

  rewardItem: { backgroundColor: "#0f1411", padding: 12, borderRadius: 10, marginRight: 8, minWidth: 140 },
  rewardName: { color: "#fff", fontWeight: "700" },
  rewardSmall: { color: "#9aa9a0", fontSize: 13 },
});
