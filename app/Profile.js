import { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { supabase } from "./supabaseClient";
import { Ionicons } from "@expo/vector-icons"; // for pencil icon

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [points, setPoints] = useState(0);
  const [editingField, setEditingField] = useState(null); // which field is being edited
  const [loading, setLoading] = useState(true);

  // Fetch profile + points
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const { data: sessionData } = await supabase.auth.getSession();
        const user = sessionData?.session?.user;
        if (!user) return;

        // get profile
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, age, phone, email")
          .eq("id", user.id)
          .single();

        if (error) throw error;

        setProfile(data);

        // get points
        const { data: w, error: wError } = await supabase
          .from("ewallet")
          .select("points")
          .eq("user_id", user.id)
          .single();

        if (wError) throw wError;

        setPoints(w?.points ?? 0);
      } catch (e) {
        console.log("Load error:", e);
        Alert.alert("Error", "Could not load profile.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Update profile
  const updateProfile = async (field, value) => {
    try {
      setLoading(true);
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user;
      if (!user) return;

      const { error } = await supabase
        .from("profiles")
        .update({ [field]: value, updated_at: new Date() })
        .eq("id", user.id);

      if (error) throw error;

      setProfile({ ...profile, [field]: value });
      Alert.alert("Success", `${field} updated successfully!`);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setEditingField(null);
      setLoading(false);
    }
  };

  if (loading) {
    return <ActivityIndicator style={{ flex: 1 }} size="large" color="#2c7" />;
  }

  if (!profile) {
    return <Text style={{ padding: 20 }}>No profile found.</Text>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Profile</Text>

      {/* Show total points */}
      <View style={styles.pointsBox}>
        <Text style={styles.pointsText}>Total Points: {points}</Text>
      </View>

      {/* Show editable fields */}
      {Object.entries(profile).map(([key, value]) => (
        <View key={key} style={styles.fieldRow}>
          {editingField === key ? (
            <TextInput
              style={styles.input}
              value={String(value || "")}
              onChangeText={(text) => setProfile({ ...profile, [key]: text })}
              onBlur={() => updateProfile(key, profile[key])}
              autoFocus
            />
          ) : (
            <>
              <Text style={styles.label}>{key.replace("_", " ")}:</Text>
              <Text style={styles.value}>{String(value || "—")}</Text>
              <TouchableOpacity onPress={() => setEditingField(key)}>
                <Ionicons name="pencil" size={20} color="#3fefacff" />
              </TouchableOpacity>
            </>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#121212", 
    padding: 20 
  },
  title: { 
    fontSize: 28, 
    fontWeight: "bold", 
    color: "#fff", 
    marginBottom: 20, 
    textAlign: "center",
    letterSpacing: 1
  },
  pointsBox: {
    backgroundColor: "#1DB954", // Spotify green vibe
    padding: 18,
    borderRadius: 16,
    marginBottom: 25,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  pointsText: { 
    fontSize: 20, 
    fontWeight: "700", 
    color: "#fff", 
    textAlign: "center",
    letterSpacing: 0.5
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E1E1E",
    padding: 16,
    borderRadius: 14,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  label: { 
    fontSize: 15, 
    fontWeight: "600", 
    color: "#bbb", 
    flex: 1 
  },
  value: { 
    fontSize: 16, 
    color: "#eee", 
    flex: 2, 
    fontWeight: "500"
  },
  input: {
    flex: 2,
    borderBottomWidth: 1,
    borderColor: "#444",
    fontSize: 16,
    paddingVertical: 4,
    color: "#fff",
  },
});
