import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function HelpPage() {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);

  const faqs = [
    {
      q: "How do I earn points?",
      a: "You earn points by reporting waste, requesting pickups, and helping the community. Each action gives you reward points.",
    },
    {
      q: "How can I redeem points?",
      a: "Currently, points can be used inside the app for rewards. Soon, we’ll integrate real coupon partners.",
    },
    {
      q: "I forgot my password. What should I do?",
      a: "Go to Login > Forgot Password and follow the steps to reset via your registered email.",
    },
    {
      q: "How do I contact support?",
      a: "Scroll down to the Contact Support section. You can email, call, or start a chat with us.",
    },
  ];

  const filteredFaqs = faqs.filter((item) =>
    item.q.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Help & Support</Text>

      {/* Search Bar */}
      <View style={styles.searchBox}>
        <Ionicons name="search" size={20} color="#aaa" style={{ marginRight: 8 }} />
        <TextInput
          placeholder="Search FAQs..."
          placeholderTextColor="#888"
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* FAQ Section */}
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        {filteredFaqs.map((item, index) => (
          <View key={index} style={styles.card}>
            <TouchableOpacity
              onPress={() => setExpanded(expanded === index ? null : index)}
              style={styles.cardHeader}
            >
              <Text style={styles.cardQuestion}>{item.q}</Text>
              <Ionicons
                name={expanded === index ? "chevron-up" : "chevron-down"}
                size={20}
                color="#fff"
              />
            </TouchableOpacity>
            {expanded === index && (
              <Text style={styles.cardAnswer}>{item.a}</Text>
            )}
          </View>
        ))}

        {/* Contact Support Section */}
        <Text style={styles.sectionTitle}>Contact Support</Text>
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.contactRow}
            onPress={() => Linking.openURL("mailto:support@helpmate.com")}
          >
            <Ionicons name="mail" size={20} color="#1DB954" />
            <Text style={styles.contactText}>support@helpmate.com</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.contactRow}
            onPress={() => Linking.openURL("tel:+123456789")}
          >
            <Ionicons name="call" size={20} color="#1DB954" />
            <Text style={styles.contactText}>+1 234 567 89</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.contactRow}
            onPress={() => Linking.openURL("https://wa.me/123456789")}
          >
            <Ionicons name="chatbubble-ellipses" size={20} color="#1DB954" />
            <Text style={styles.contactText}>Live Chat on WhatsApp</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} /> 
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", padding: 20 },
  title: { fontSize: 28, fontWeight: "bold", color: "#fff", marginBottom: 20, textAlign: "center" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E1E1E",
    padding: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  searchInput: { color: "#fff", flex: 1, fontSize: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: "#bbb", marginBottom: 12, marginTop: 10 },
  card: {
    backgroundColor: "#1E1E1E",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardQuestion: { fontSize: 16, fontWeight: "600", color: "#fff", flex: 1, marginRight: 8 },
  cardAnswer: { fontSize: 15, color: "#ddd", marginTop: 8, lineHeight: 22 },
  contactRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  contactText: { marginLeft: 10, fontSize: 16, color: "#fff" },
});
