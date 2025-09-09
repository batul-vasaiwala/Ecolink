import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Clipboard } from 'react-native';



import {
  Alert,
  FlatList, ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { supabase } from './supabaseClient';

export default function EwalletScreen() {
  const router = useRouter();
  const [points, setPoints] = useState(0);
  const [history, setHistory] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [userId, setUserId] = useState(null);

 
  useEffect(() => {
    fetchWallet();
    fetchRewards();
  }, []);

  // fetch ewallet data
  const fetchWallet = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData?.session?.user;
    if (!user) return;

    setUserId(user.id);

    const { data, error } = await supabase
      .from('ewallet')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error) {
      console.error(error);
      return;
    }

    if (data) {
      setPoints(data.points || 0);
      setHistory(data.history ? JSON.parse(data.history) : []);
    }
  };


  // const fetchRewards = async () => {
  //   const { data, error } = await supabase
  //     .from('rewards')
  //     .select('*')
  //     .eq('active', true)
  //     .order('required_points', { ascending: true });

  //   if (error) {
  //     console.error(error);
  //     return;
  //   }
  //   setRewards(data || []);
  // };
  const fetchRewards = async () => {
  try {
    const API_KEY = "8d4f9246ea6c31ba7135ce3f8ea82a88";

    // Build the API URL
    const url = `https://feed.linkmydeals.com/getOffers/?API_KEY=${API_KEY}&format=json`;

    // Attempt to fetch offers from LinkMyDeals
    const response = await fetch(url);
    const result = await response.json();
    console.log("LinkMyDeals API Response:", result);

    let couponsWithPoints = [];

    if (result?.result && result.offers?.length > 0) {
      // Map API offers to app format
      couponsWithPoints = result.offers.map((offer) => ({
        reward_id: offer["LMD ID"]?.toString() || Math.random().toString(),
        title: offer.Title || offer["Offer Text"] || "LinkMyDeals Coupon",
        required_points: 50, // default points
        code: offer.Code || "N/A",
        link: offer.URL || offer["Affiliate Link"] || "https://www.amazon.in",
        type: offer.Type || "Coupon",
        store: offer.Store || "Unknown",
      }));
    } else {
      console.warn("⚠️ API returned no offers, falling back to Supabase rewards...");
      // If API returns empty → fallback to Supabase
      const { data, error } = await supabase
        .from('rewards')
        .select('*')
        .eq('active', true)
        .order('required_points', { ascending: true });

      if (error) {
        console.error("Supabase Error:", error);
        setRewards([]); // fallback empty
        return;
      }

      couponsWithPoints = data || [];
    }

    setRewards(couponsWithPoints);
  } catch (error) {
    console.error("Error fetching LinkMyDeals API, falling back to Supabase:", error);

    // Fallback: Supabase rewards
    const { data, error: dbError } = await supabase
      .from('rewards')
      .select('*')
      .eq('active', true)
      .order('required_points', { ascending: true });

    if (dbError) {
      console.error("Supabase Error:", dbError);
      setRewards([]); // final fallback
      return;
    }

    setRewards(data || []);
  }
};


  // const fetchRewards = async () => {
  // try {
  //   // 1. Try API Coupons First
  //   const response = await fetch(
  //     'https://fetch-coupons.p.rapidapi.com/',
  //     {
  //       method: 'GET',
  //       headers: {
  //         'x-rapidapi-key': 'fb472f8146msheee431dbca92c78p12ad6bjsncf3d45d16430',
  //         'x-rapidapi-host': 'fetch-coupons.p.rapidapi.com',
  //       },
  //     }
  //   );

//     const result = await response.json();
//     console.log("API Response:", result);

//     let couponsWithPoints = result?.data?.map(coupon => ({
//       ...coupon,
//       reward_id: coupon.id?.toString() || Math.random().toString(), // for keyExtractor
//       title: coupon.title || "Amazon Coupon",
//       required_points: 50,
//       code: coupon.code || "N/A",
//       link: coupon.link || "https://amazon.in",
//     })) || [];

//     // 2. If no API coupons → load Supabase Rewards
//     if (couponsWithPoints.length === 0) {
//       console.log("⚠️ API returned no coupons, loading mock rewards from Supabase...");
//       const { data, error } = await supabase
//         .from('rewards')
//         .select('*')
//         .eq('active', true)
//         .order('required_points', { ascending: true });

//       if (error) {
//         console.error("Supabase Error:", error);
//         setRewards([]); // fallback empty
//         return;
//       }
//       couponsWithPoints = data || [];
//     }

//     setRewards(couponsWithPoints);
//   } catch (error) {
//     console.error("Error fetching rewards:", error);

//     // 3. If API completely fails → fallback Supabase rewards
//     const { data, error: dbError } = await supabase
//       .from('rewards')
//       .select('*')
//       .eq('active', true)
//       .order('required_points', { ascending: true });

//     if (dbError) {
//       console.error("Supabase Error:", dbError);
//       setRewards([]);
//       return;
//     }

//     setRewards(data || []);
//   }
// };


  // redeem reward
const redeemReward = async (reward) => {
  if (!userId) return;

  if (points < reward.required_points) {
    Alert.alert("Not enough points", "You need more points to redeem this coupon.");
    return;
  }

  const newPoints = points - reward.required_points;

  const newHistoryEntry = {
    activity: `Redeemed: ${reward.title}`,
    points: `-${reward.required_points}`,
    date: new Date().toISOString(),
    code: reward.code || "N/A"
  };

  const updatedHistory = [newHistoryEntry, ...history];

  const { error } = await supabase
    .from('ewallet')
    .update({
      points: newPoints,
      rewards_redeemed: reward.title,
      history: JSON.stringify(updatedHistory),
      last_updated: new Date().toISOString()
    })
    .eq('user_id', userId);

  if (error) {
    console.error(error);
    Alert.alert("Error", "Could not redeem reward.");
    return;
  }

  setPoints(newPoints);
  setHistory(updatedHistory);

  // Show usable coupon to the user
  Alert.alert(
    "🎉 Coupon Redeemed",
    `Code: ${reward.code || "N/A"}\n\nClick below to use it.`,
    [
      { text: "Copy Code", onPress: () => Clipboard.setString(reward.code || "") },
      { text: "Use Coupon", onPress: () => Linking.openURL(reward.link || "https://amazon.in") },
      { text: "Close" }
    ]
  );
};

  const getQuote = (points) => {
    if (points >= 200) return "🌍 Changemaker! Leading the green wave.";
    if (points >= 100) return "🌱 Green Hero – your actions inspire!";
    if (points >= 50) return "💧 Eco Supporter – every drop counts!";
    return "“Green today, brighter tomorrow!”";
  };
  // const renderReward = ({ item }) => {
  //   const canRedeem = points >= item.required_points;
  //   return (
  //     <View style={[styles.rewardCard, canRedeem ? styles.rewardActive : styles.rewardDisabled]}>
  //       <Text style={[styles.rewardName, canRedeem ? {} : { opacity: 0.5 }]}>{item.reward_name}</Text>
  //       <Text style={{ color: canRedeem ? '#39D98A' : '#aaa' }}>
  //         {item.required_points} pts
  //       </Text>
  //       <TouchableOpacity 
  //         disabled={!canRedeem}
  //         onPress={() => redeemReward(item)}
  //         style={[styles.redeemButton, !canRedeem && { backgroundColor: '#555' }]}
  //       >
  //         <Text style={styles.redeemText}>{canRedeem ? 'Redeem' : 'Locked'}</Text>
  //       </TouchableOpacity>
  //     </View>
  //   )
  // };
  const renderReward = ({ item }) => {
  const canRedeem = points >= item.required_points;

  // Unified name for both API + Supabase
  const rewardTitle = item.reward_name || item.title || "Reward";
  const rewardPoints = item.required_points || 50; // default if missing
  const rewardCode = item.code || null; // only for API coupons
  const rewardLink = item.link || null; // only for API coupons

  return (
    <View style={[styles.rewardCard, canRedeem ? styles.rewardActive : styles.rewardDisabled]}>
      {/* Reward Title */}
      <Text style={[styles.rewardName, !canRedeem && { opacity: 0.5 }]}>
        {rewardTitle}
      </Text>

      {/* Points */}
      <Text style={{ color: canRedeem ? '#39D98A' : '#aaa' }}>
        {rewardPoints} pts
      </Text>

      {/* Redeem Button */}
      <TouchableOpacity
        disabled={!canRedeem}
        onPress={() => redeemReward(item)}
        style={[styles.redeemButton, !canRedeem && { backgroundColor: '#555' }]}
      >
        <Text style={styles.redeemText}>
          {canRedeem ? "Redeem" : "Locked"}
        </Text>
      </TouchableOpacity>

      {/* If API coupon → show Code/Link (only after redeem or for preview) */}
      {canRedeem && rewardCode && (
        <Text style={{ color: "#FFD700", marginTop: 5 }}>
          Code: {rewardCode}
        </Text>
      )}
      {canRedeem && rewardLink && (
        <Text style={{ color: "#00BFFF", marginTop: 5 }} onPress={() => Linking.openURL(rewardLink)}>
          Open Deal
        </Text>
      )}
    </View>
  );
};

  const renderHistory = ({ item, index }) => (
    <View key={index} style={styles.historyRow}>
      <Text style={styles.historyText}>{item.activity}</Text>
      <Text style={styles.historyText}>{item.points} pts</Text>
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Ionicons name="chevron-back" size={28} color="#fff" onPress={() => router.back()} />
        <Text style={styles.headerTitle}>Eco Wallet</Text>
      </View>

      {/* Total Points */}
      <View style={styles.totalPointsCard}>
        <Text style={styles.pointsText}>{points} Points</Text>
        <Text style={styles.motivationText}>{getQuote(points)}</Text>
      </View>

      {/* Rewards */}
      <Text style={styles.sectionTitle}>Your Rewards</Text>
      <FlatList
        data={rewards}
       keyExtractor={(item, index) => item.id?.toString() || index.toString()}

        renderItem={renderReward}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginVertical: 10 }}
      />

      {/* Points History */}
      <Text style={styles.sectionTitle}>Points History</Text>
      {history.length === 0 ? (
        <Text style={{ color: '#aaa', marginBottom: 20 }}>No history yet.</Text>
      ) : (
        <FlatList
          data={history}
          keyExtractor={(_, index) => index.toString()}
          renderItem={renderHistory}
          style={{ marginBottom: 50 }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#2d2a2a', padding: 20 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginLeft: 10 },
  totalPointsCard: {
    backgroundColor: '#1f1c1c',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#39D98A'
  },
  pointsText: { color: '#39D98A', fontSize: 32, fontWeight: 'bold' },
  motivationText: { color: '#fff', fontSize: 14, marginTop: 5, fontStyle: 'italic', textAlign: 'center' },
  sectionTitle: { color: '#fff', fontSize: 18, fontWeight: '600', marginTop: 15, marginBottom: 10 },
  rewardCard: {
    backgroundColor: '#1c1a1a',
    borderRadius: 12,
    padding: 15,
    marginRight: 15,
    width: 180,
    alignItems: 'center',
  },
  rewardActive: { borderWidth: 2, borderColor: '#39D98A' },
  rewardDisabled: { borderWidth: 2, borderColor: '#555' },
  rewardName: { color: '#fff', fontSize: 16, fontWeight: '600', marginBottom: 10, textAlign: 'center' },
  redeemButton: {
    backgroundColor: '#39D98A',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginTop: 5
  },
  redeemText: { color: '#000', fontWeight: 'bold' },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomColor: '#555', borderBottomWidth: 1 },
  historyText: { color: '#fff', fontSize: 14 }
});
