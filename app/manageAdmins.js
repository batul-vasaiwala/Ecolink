import { useState, useEffect } from "react";
import { View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet, Alert } from "react-native";
import Icon from "react-native-vector-icons/MaterialCommunityIcons"; 
import { supabase } from "./supabaseClient";

export default function ManageAdmins() {
  const [admins, setAdmins] = useState([]);
  const [email, setEmail] = useState("");

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, email, role")
      .eq("role", "admin");

    if (error) {
      console.log(error);
      Alert.alert("Error", error.message);
    } else {
      setAdmins(data);
    }
  };

  const promoteToAdmin = async () => {
    if (!email) return Alert.alert("Error", "Enter email");

    const { data: user, error: fetchError } = await supabase
      .from("profiles")
      .select("id, role")
      .eq("email", email)
      .single();

    if (fetchError || !user) {
      return Alert.alert("Error", "No user found with this email");
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", user.id);

    if (updateError) {
      return Alert.alert("Error", updateError.message);
    }

    Alert.alert("Success", "User promoted to Admin");
    setEmail("");
    fetchAdmins();
  };

  const renderAdmin = ({ item }) => (
    <View style={styles.adminCard}>
      <Icon name="account-tie" size={24} color="#39D98A" style={{ marginRight: 8 }} />
      <View>
        <Text style={styles.adminName}>{item.full_name || "Unnamed"}</Text>
        <Text style={styles.adminEmail}>{item.email}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Icon name="shield-account" size={26} color="#39D98A" />
        <Text style={styles.title}>Manage Admins</Text>
      </View>

      <FlatList
        data={admins}
        keyExtractor={(item) => item.id}
        renderItem={renderAdmin}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No admins found yet.</Text>
        }
        contentContainerStyle={{ paddingBottom: 20 }}
      />

      <View style={styles.inputContainer}>
        <View style={styles.subHeader}>
          <Icon name="account-plus" size={22} color="#39D98A" />
          <Text style={styles.subTitle}>Promote Citizen to Admin</Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder="Enter user email"
          placeholderTextColor="#aaa"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
        />
        <TouchableOpacity style={styles.button} onPress={promoteToAdmin}>
          <Text style={styles.buttonText}>Promote</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#121212" },

  header: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  title: { fontSize: 22, fontWeight: "700", marginLeft: 8, color: "#fff" },

  subHeader: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  subTitle: { fontSize: 16, fontWeight: "600", marginLeft: 6, color: "#fff" },

  adminCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E1E1E",
    padding: 14,
    marginBottom: 10,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 3,
  },
  adminName: { fontSize: 16, fontWeight: "600", color: "#fff" },
  adminEmail: { fontSize: 14, color: "#bbb", marginTop: 2 },

  emptyText: {
    textAlign: "center",
    color: "#888",
    fontStyle: "italic",
    marginVertical: 20,
  },

  inputContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 2,
  },
  input: {
    borderWidth: 1,
    borderColor: "#333",
    padding: 10,
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: "#2A2A2A",
    color: "#fff",
  },
  button: { backgroundColor: "#39D98A", padding: 12, borderRadius: 8 },
  buttonText: { color: "#121212", textAlign: "center", fontWeight: "bold" },
});
