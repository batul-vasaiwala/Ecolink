import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from "@react-native-picker/picker";
import { useEffect, useState, useRef } from "react";
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Animated,
  Dimensions,
  View,
  Switch
} from "react-native";
import { addPoints } from './ewallet';
import { supabase } from "./supabaseClient";
import { useRouter } from "expo-router";

const { width } = Dimensions.get("window");

export default function AdminDashboard() {
  const [reports, setReports] = useState([]);
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState("pickups");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [filterDate, setFilterDate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Hamburger Menu
  const router = useRouter();
  const [isMenuOpen, setMenuOpen] = useState(false);
  const slideAnim = useRef(new Animated.Value(-width)).current;

  const toggleMenu = () => {
    const toValue = isMenuOpen ? -width : 0;
    setMenuOpen(!isMenuOpen);

    Animated.timing(slideAnim, {
      toValue,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: wasteReports } = await supabase.from("waste_reports").select("*").order("created_at", { ascending: false });
    const { data: scheduledPickups } = await supabase.from("scheduled_pickups").select("*").order("created_at", { ascending: false });
    setReports(wasteReports || []);
    setPickups(scheduledPickups || []);
    setLoading(false);
  };

  const applyFilters = (data) => {
    return data
      .filter(item => {
        const statusMatch = statusFilter === "all" || item.status === statusFilter;
        const searchText = searchQuery.toLowerCase();
        const textMatch =
          item.description?.toLowerCase().includes(searchText) ||
          item.type?.toLowerCase().includes(searchText) ||
          String(item.full_name || item.profiles?.full_name || "").toLowerCase().includes(searchText);
        const sameDate = !filterDate || item.created_at.substring(0, 10) === filterDate;
        return statusMatch && textMatch && sameDate;
      })
      .sort((a, b) => {
        // Items with no status first
        if (!a.status && b.status) return -1;
        if (a.status && !b.status) return 1;
        return 0;
      });
  };

  const dataToRender = selectedTab === "pickups" ? applyFilters(pickups) : applyFilters(reports);

  const updateStatus = async (table, id, status, comment, userId) => {
    if (!status) return alert("Please select a status");

    const { error } = await supabase.from(table).update({ status, comment }).eq("id", id);
    if (error) return alert("Update failed: " + error.message);

    if (status === 'approved') addPoints(userId, table === 'scheduled_pickups' ? 15 : 10);

    await supabase.from('notifications').insert({
      user_id: userId,
      message: `Your ${table === 'scheduled_pickups' ? 'pickup request' : 'waste report'} has been ${status}`,
      type: status,
    });

    fetchData();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={styles.logoText}>
          Eco<Text style={styles.logoHighlight}>Link</Text>
        </Text>
        <TouchableOpacity onPress={toggleMenu} style={{ padding: 8 }}>
          <Ionicons name="menu" size={32} color="#000" />
        </TouchableOpacity>
      </View>
      <Text style={styles.subtitle}>Admin Dashboard</Text>

      {/* Filters */}
      <View style={styles.filterContainer}>
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by keyword"
          placeholderTextColor="#999"
          style={styles.searchInput}
        />
        <View style={styles.row}>
          <View style={styles.pickerWrapper}>
            <Picker selectedValue={statusFilter} onValueChange={setStatusFilter} style={styles.filterPicker}>
              <Picker.Item label="All Statuses" value="all" />
              <Picker.Item label="Approved" value="approved" />
              <Picker.Item label="Rejected" value="rejected" />
              <Picker.Item label="Pending" value="" />
            </Picker>
          </View>
          <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.dateButton}>
            <Text style={styles.dateButtonText}>{filterDate || "Pick Date"}</Text>
          </TouchableOpacity>
        </View>
        {filterDate && (
          <TouchableOpacity onPress={() => setFilterDate(null)}>
            <Text style={styles.clearDateText}>Clear Date Filter</Text>
          </TouchableOpacity>
        )}
      </View>

      {showDatePicker && (
        <DateTimePicker
          value={filterDate ? new Date(filterDate) : new Date()}
          mode="date"
          display="default"
          onChange={(e, d) => { setShowDatePicker(false); if (d) setFilterDate(d.toISOString().substring(0, 10)); }}
        />
      )}

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity onPress={() => setSelectedTab("pickups")} style={[styles.tabButton, selectedTab === "pickups" && styles.activeTab]}>
          <Text style={styles.tabText}>Pickups</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setSelectedTab("reports")} style={[styles.tabButton, selectedTab === "reports" && styles.activeTab]}>
          <Text style={styles.tabText}>Waste Reports</Text>
        </TouchableOpacity>
      </View>

      {/* Data */}
      {loading ? (
        <ActivityIndicator size="large" color="#fff" />
      ) : (
        <FlatList
          data={dataToRender}
          renderItem={({ item }) => (
            <RequestCard item={item} table={selectedTab === "pickups" ? "scheduled_pickups" : "waste_reports"} onUpdate={updateStatus} />
          )}
          keyExtractor={(item) => item.id.toString()}
        />
      )}

      {/* Sliding Menu */}
      <Animated.View style={[styles.menu, { transform: [{ translateX: slideAnim }] }]}>
        <Text style={styles.menuTitle}>Admin Menu</Text>
        <TouchableOpacity style={styles.menuItem} onPress={() => { toggleMenu(); router.push("/manageRewards"); }}>
          <Text style={styles.menuText}>Manage Rewards</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => { toggleMenu(); router.push("/manageAdmins"); }}>
          <Text style={styles.menuText}>Manage Admin</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => { toggleMenu(); router.push("/login"); }}>
          <Text style={styles.menuText}>Overview</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={() => { toggleMenu(); router.replace("/login"); }}>
          <Ionicons name="log-out-outline" size={22} color="#fff" />
          <Text style={[styles.menuText, { color: "#ff6b6b" }]}>Logout</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ================== RequestCard ==================
const RequestCard = ({ item, table, onUpdate }) => {
  const [status, setStatus] = useState(item.status || "");
  const [comment, setComment] = useState(item.comment || "");
  const [expanded, setExpanded] = useState(false);
  const [fullName, setFullName] = useState("");
  const [isEditable, setIsEditable] = useState(!status || status === "pending");

  useEffect(() => {
    const fetchUserName = async () => {
      const { data } = await supabase.from("profiles").select("full_name").eq("id", item.user_id).single();
      if (data?.full_name) setFullName(data.full_name);
    };
    fetchUserName();
  }, [item.user_id]);

  return (
    <View style={[styles.card,status && status.toLowerCase() !== "pending"  ? { backgroundColor: "#f0f0f0", opacity: 0.85 } : {}]}>
      {item.is_urgent && (
        <View style={styles.urgentBadge}><Text style={styles.urgentText}>!</Text></View>
      )}
      <Text style={styles.itemTitle}>{item.type || (table === "waste_reports" ? "Waste Report" : "Pickup Request")}</Text>
      <Text style={styles.summaryText}>{item.description?.slice(0,50) || "No description"}...</Text>
      <Text style={styles.submissionTextCompact}>{new Date(item.created_at).toLocaleString()}</Text>

      <TouchableOpacity onPress={() => setExpanded(!expanded)}>
        <Text style={styles.toggleText}>{expanded ? "Hide Details" : "View Details"}</Text>
      </TouchableOpacity>

      {expanded && (
        <>
          {status && !isEditable && (
            <View style={styles.reenableRow}>
              <Text style={{color:"#555"}}>Enable Editing:</Text>
              <Switch value={isEditable} onValueChange={setIsEditable} />
            </View>
          )}

          <View style={styles.detailSection}>
            <Text style={styles.detailLabel}>Full Name:</Text>
            <Text style={styles.detailValue}>{fullName || "Loading..."}</Text>

            {item.location && <>
              <Text style={styles.detailLabel}>Location:</Text>
              <Text style={styles.detailValue}>{item.location}</Text>
            </>}
            {item.full_address && <>
              <Text style={styles.detailLabel}>Accurate Address:</Text>
              <Text style={styles.detailValue}>{item.full_address}</Text>
            </>}
            {item.pickup_date && <>
              <Text style={styles.detailLabel}>Pickup Date:</Text>
              <Text style={styles.detailValue}>{item.pickup_date}</Text>
            </>}
            {item.pickup_time && <>
              <Text style={styles.detailLabel}>Pickup Time:</Text>
              <Text style={styles.detailValue}>{item.pickup_time}</Text>
            </>}
            <Text style={styles.detailLabel}>Quantity:</Text>
            <Text style={styles.detailValue}>{item.quantity || "N/A"}</Text>
            <Text style={styles.detailLabel}>Description:</Text>
            <Text style={styles.detailValue}>{item.description || "N/A"}</Text>
            <Text style={styles.detailLabel}>Submitted At:</Text>
            <Text style={styles.detailValue}>{new Date(item.created_at).toLocaleString()}</Text>

            {item.image_url && <>
              <Text style={styles.detailLabel}>Image:</Text>
              <Image source={{ uri: item.image_url }} style={styles.image} resizeMode="contain" />
            </>}
          </View>

          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Add Comment"
            style={[styles.input, !isEditable && { backgroundColor: "#ddd" }]}
            multiline
            placeholderTextColor="#aaa"
            editable={isEditable}
          />

          <Picker selectedValue={status} onValueChange={setStatus} enabled={isEditable}
          >
            <Picker.Item label="Select Status" value="" />
            <Picker.Item label="Approved" value="approved" />
            <Picker.Item label="Rejected" value="rejected" />
          </Picker>

          <TouchableOpacity
            onPress={() => onUpdate(table, item.id, status, comment, item.user_id)}
            style={[styles.button, !isEditable && { backgroundColor: "#999" }]}
            disabled={!isEditable}
          >
            <Text style={styles.buttonText}>Update Status</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
};

// ================== Styles ==================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#57ba81', padding: 20 },
  logoText: { fontSize: 32, fontWeight: 'bold', color: '#fff', textAlign: 'left' },
  logoHighlight: { color: '#000' },
  subtitle: { fontSize: 16, color: '#fff', marginBottom: 20, textAlign: 'left' },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  tabRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 16, gap: 10 },
  tabButton: { paddingVertical: 8, paddingHorizontal: 20, backgroundColor: '#ccc', borderRadius: 20 },
  activeTab: { backgroundColor: '#6FCF97' },
  tabText: { color: '#fff', fontWeight: '600' },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, elevation: 6, position: "relative" },
  itemTitle: { fontWeight: 'bold', fontSize: 16, color: '#27AE60', marginBottom: 6 },
  summaryText: { fontSize: 12, color: '#333', marginBottom: 4 },
  submissionTextCompact: { fontSize: 11, color: '#7f8c8d', marginBottom: 4 },
  toggleText: { color: '#2980b9', fontWeight: '600', marginVertical: 6, textAlign: 'right' },
  detailSection: { backgroundColor: '#f9f9f9', padding: 10, borderRadius: 10, marginBottom: 10 },
  detailLabel: { fontWeight: 'bold', marginTop: 8, color: '#34495e' },
  detailValue: { marginBottom: 6, fontSize: 15, color: '#2c3e50' },
  input: { borderWidth: 1, borderColor: '#6FCF97', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#fff', color: '#333', marginBottom: 10 },
  button: { backgroundColor: '#6FCF97', paddingVertical: 14, borderRadius: 30, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  image: { width: '100%', height: 200, borderRadius: 8, marginTop: 8 },
  filterContainer: { marginBottom: 12 },
  searchInput: { backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: "#27AE60", paddingVertical: 8, paddingHorizontal: 12, color: "#333", fontSize: 14, marginBottom: 8, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  pickerWrapper: { flex: 1, backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: "#27AE60", overflow: "hidden" },
  filterPicker: { height: 50 },
  dateButton: { backgroundColor: "#f8fefb", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: "#30952b", justifyContent: "center", alignItems: "center", height:50 },
  dateButtonText: { color: "#30952b", fontWeight: "600", fontSize: 14 },
  clearDateText: { color: "#fff", textDecorationLine: "underline", marginTop: 4, fontSize: 12, alignSelf: "flex-end" },
  menu: { position: "absolute", top: 0, left: 0, width: width * 0.7, height: "100%", backgroundColor: "#1f1c1c", padding: 20, elevation: 20, zIndex: 999, shadowColor: "#000", shadowOpacity: 0.5, shadowOffset: { width: 2, height: 2 }, shadowRadius: 5 },
  menuTitle: { fontSize: 20, fontWeight: "bold", color: "#39D98A", marginBottom: 20 },
  menuItem: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#444", flexDirection:"row", alignItems:"center", gap:6 },
  menuText: { fontSize: 16, color: "#fff" },
  urgentBadge: { position: "absolute", top: 10, right: 10, width: 20, height: 20, borderRadius: 10, backgroundColor: "#e74c3c", justifyContent: "center", alignItems: "center", zIndex: 10 },
  urgentText: { color: "#fff", fontWeight: "bold", fontSize: 12 },
  reenableRow: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginBottom: 10, gap: 8 },
});
