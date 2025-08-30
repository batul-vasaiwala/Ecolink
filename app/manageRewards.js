import { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Switch,
} from "react-native";
import { supabase } from "./supabaseClient";

export default function ManageRewards() {
  const [rewards, setRewards] = useState([]);
  const [rewardName, setRewardName] = useState("");
  const [requiredPoints, setRequiredPoints] = useState("");
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);

  useEffect(() => {
    fetchRewards();
  }, []);

  // Fetch all rewards
  const fetchRewards = async () => {
    const { data, error } = await supabase
      .from("rewards")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.log(error);
      Alert.alert("Error", error.message);
    } else {
      setRewards(data);
    }
  };

  const toggleRewardStatus = async (reward) => {
  const { data, error } = await supabase
    .from("rewards")
    .update({ active: !reward.active })
    .eq("reward_id", reward.reward_id)
    .select();

  if (error) {
    console.log(error);
    Alert.alert("Error", error.message);
  } else {
    // Update local state immediately
    setRewards((prev) =>
      prev.map((r) => (r.reward_id === reward.reward_id ? data[0] : r))
    );
  }
};

  // Add a new reward
  const addReward = async () => {
    if (!rewardName || !requiredPoints) {
      return Alert.alert("Error", "Reward name and required points are required");
    }

    const newReward = {
      reward_name: rewardName,
      required_points: parseInt(requiredPoints, 10),
      description,
      active,
    };

    const { data, error } = await supabase
      .from("rewards")
      .insert([newReward])
      .select(); // returning inserted row(s)

    if (error) {
      console.log(error);
      Alert.alert("Error", error.message);
    } else {
      Alert.alert("Success", "Reward added!");
      setRewardName("");
      setDescription("");
      setRequiredPoints("");
      setActive(true);
      // Immediately update the list
      setRewards([data[0], ...rewards]);
    }
  };

  // Render reward card
 const renderReward = ({ item }) => (
  <View style={styles.rewardCard}>
    <Text style={styles.rewardTitle}>{item.reward_name}</Text>
    <Text style={styles.rewardDescription}>
      {item.description || "No description"}
    </Text>
    <Text style={styles.rewardPoints}>
      🎁 Requires {item.required_points} pts
    </Text>
    
    <View style={styles.switchContainer}>
      <Text style={styles.switchLabel}>
        {item.active ? "Active" : "Inactive"}
      </Text>
      <Switch
        value={item.active}
        onValueChange={() => toggleRewardStatus(item)}
      />
    </View>
  </View>
);


  return (
    <View style={styles.container}>
      <Text style={styles.title}>🎁 Manage Rewards</Text>

      <FlatList
        data={rewards}
        keyExtractor={(item) => item.reward_id}
        renderItem={renderReward}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No rewards available yet.</Text>
        }
        contentContainerStyle={{ paddingBottom: 20 }}
      />

      <View style={styles.inputContainer}>
        <Text style={styles.subTitle}>Add New Reward</Text>

        <TextInput
          style={styles.input}
          placeholder="Reward Name"
          placeholderTextColor="#aaa"
          value={rewardName}
          onChangeText={setRewardName}
        />
        <TextInput
          style={styles.input}
          placeholder="Required Points"
          placeholderTextColor="#aaa"
          value={requiredPoints}
          onChangeText={setRequiredPoints}
          keyboardType="numeric"
        />
        <TextInput
          style={styles.input}
          placeholder="Description (optional)"
          placeholderTextColor="#aaa"
          value={description}
          onChangeText={setDescription}
        />

        <View style={styles.switchContainer}>
          <Text style={styles.switchLabel}>Active</Text>
          <Switch value={active} onValueChange={setActive} />
        </View>

        <TouchableOpacity style={styles.button} onPress={addReward}>
          <Text style={styles.buttonText}>Add Reward</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#121212" },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 16, color: "#fff" },
  subTitle: { fontSize: 16, fontWeight: "600", marginBottom: 8, color: "#ccc" },

  rewardCard: {
    backgroundColor: "#1f1f1f",
    padding: 14,
    marginBottom: 10,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  rewardTitle: { fontSize: 16, fontWeight: "600", color: "#fff" },
  rewardDescription: { fontSize: 14, color: "#ccc", marginTop: 2 },
  rewardPoints: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#39D98A",
    marginTop: 4,
  },
  rewardStatus: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: 6,
  },

  emptyText: {
    textAlign: "center",
    color: "#888",
    fontStyle: "italic",
    marginVertical: 20,
  },

  inputContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: "#1f1f1f",
    borderRadius: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: "#333",
    padding: 10,
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: "#2a2a2a",
    color: "#fff",
  },
  switchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  switchLabel: { fontSize: 14, fontWeight: "500", marginRight: 8, color: "#ccc" },
  button: { backgroundColor: "#39D98A", padding: 12, borderRadius: 8 },
  buttonText: { color: "#fff", textAlign: "center", fontWeight: "bold" },
});
