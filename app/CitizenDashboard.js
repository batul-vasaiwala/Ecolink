import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState, useRef } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Easing } from 'react-native';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Animated,
  Dimensions
} from 'react-native';
import { supabase } from "./supabaseClient";

const { width } = Dimensions.get("window");

export default function CitizenDashboard() {
  const router = useRouter();

  // ---------------- Hamburger Menu ----------------
  const [isMenuOpen, setMenuOpen] = useState(false);
  const slideAnim = useRef(new Animated.Value(-width)).current;

  const toggleMenu = () => {
    if (isMenuOpen) {
      Animated.timing(slideAnim, {
        toValue: -width,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setMenuOpen(false));
    } else {
      setMenuOpen(true);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  // ---------------- Notifications ----------------
  const [notifications, setNotifications] = useState([]);
  const [userId, setUserId] = useState(null);
  const [currentNotification, setCurrentNotification] = useState(null);
  const NotificationslideAnim = useRef(new Animated.Value(-100)).current;

  useEffect(() => {
    const fetchNotifications = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user;
      if (!user) return;

      setUserId(user.id);

      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .eq('read', false)
        .order('created_at', { ascending: false });

      if (data) setNotifications(data);
    };
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        (payload) => {
          setNotifications(prev => [payload.new, ...prev]);
          showNotification(payload.new.message);
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [userId]);

  const markAsRead = async (notificationId) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
    await supabase.from('notifications').update({ read: true }).eq('id', notificationId);
  };

  const showNotification = (message) => {
    setCurrentNotification(message);
    Animated.timing(NotificationslideAnim, {
      toValue: 60,
      duration: 400,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      Animated.timing(NotificationslideAnim, {
        toValue: -120,
        duration: 400,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }).start(() => setCurrentNotification(null));
    }, 3000);
  };

  // ---------------- Wallet ----------------
  const [points, setPoints] = useState(0);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const shineAnim = useRef(new Animated.Value(-1)).current;

  useEffect(() => {
    const fetchPoints = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user;
      if (!user) return;

      const { data } = await supabase
        .from('ewallet')
        .select('points')
        .eq('user_id', user.id);

      if (data && data.length > 0) setPoints(data[0].points);
    };
    fetchPoints();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.timing(shineAnim, { toValue: 1, duration: 2000, easing: Easing.linear, useNativeDriver: true })
    ).start();
  }, []);

  // ---------------- Render ----------------
  return (
    <View style={styles.container}>
      {/* Notifications */}
      {currentNotification && (
        <Animated.View
          pointerEvents="box-none"
          style={[styles.notificationSlide, { transform: [{ translateY: NotificationslideAnim }] }]}
        >
          <Text style={styles.notificationText}>{currentNotification}</Text>
        </Animated.View>
      )}

      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={styles.logoText}>Eco<Text style={styles.logoHighlight}>Link</Text></Text>
        <TouchableOpacity onPress={toggleMenu} style={{ padding: 12 }}>
          <Ionicons name="menu" size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.subtitle}>Smart Bins{'\n'}Green Cities</Text>

        {/* WALLET CARD */}
        <TouchableOpacity onPress={() => router.push('/EwalletScreen')} activeOpacity={0.9} style={{ width: '100%' }}>
          <Animated.View style={[styles.walletCard, { transform: [{ scale: pulseAnim }] }]}>
            <Animated.View
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                width: '30%',
                transform: [{ translateX: shineAnim.interpolate({ inputRange: [-1, 1], outputRange: [-150, 300] }) }],
                opacity: 0.3,
                zIndex: 1,
              }}
            >
              <LinearGradient colors={['transparent', '#39D98A', 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
            </Animated.View>

            <View style={{ zIndex: 2, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <View>
                <Text style={styles.walletTitle}>Eco Wallet</Text>
                <Text style={styles.walletPoints}>{points} Points</Text>
              </View>
              <Ionicons name="wallet-outline" size={32} color="#fff" />
            </View>
          </Animated.View>
        </TouchableOpacity>

        {/* Action Cards */}
        <View style={styles.card}>
          <Text style={styles.info}>Ready to report a waste issue?</Text>
          <TouchableOpacity style={styles.button} onPress={() => router.push('/WasteReport')}>
            <Text style={styles.buttonText}>Report Waste</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.card}>
          <Text style={styles.info}>Schedule a waste pick-up at your doorstep</Text>
          <TouchableOpacity style={styles.button} onPress={() => router.push('/SchedulePickup')}>
            <Text style={styles.buttonText}>Schedule Pick Up</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.card}>
          <Text style={styles.info}>View the status of reported issues</Text>
          <TouchableOpacity style={styles.button} onPress={() => router.push('/MyReports')}>
            <Text style={styles.buttonText}>My Reports</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.card}>
          <Text style={styles.info}>Track your pickup requests</Text>
          <TouchableOpacity style={styles.button} onPress={() => router.push('/MyPickups')}>
            <Text style={styles.buttonText}>My Pickups</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Sliding Menu */}
      {isMenuOpen && (
        <Animated.View style={[styles.menu, { transform: [{ translateX: slideAnim }] }]}>
          <Text style={styles.menuTitle}>My Menu</Text>
          <TouchableOpacity style={styles.menuItem} onPress={() => { toggleMenu(); router.push("/Profile"); }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="person-circle-outline" size={22} color="#fff" />
              <Text style={[styles.menuText, { marginLeft: 10 }]}>Profile</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={() => { toggleMenu(); router.push("/help"); }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="help-buoy-outline" size={22} color="#fff" />
              <Text style={[styles.menuText, { marginLeft: 10 }]}>Help</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuItem} onPress={() => { toggleMenu(); router.replace('/login'); }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="log-out-outline" size={22} color="#fff" />
              <Text style={[styles.menuText, { color: "#ff6b6b", marginLeft: 10 }]}>Logout</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

// ---------------- Styles ----------------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#57ba81', paddingTop: 50, paddingHorizontal: 12 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  logoText: { fontSize: 32, fontWeight: 'bold', color: '#fff' },
  logoHighlight: { color: '#000' },
  scrollContent: { paddingBottom: 40, flexGrow: 1 },
  subtitle: { fontSize: 16, color: '#fff', marginBottom: 12 },
  walletCard: { backgroundColor: '#000', width: '100%', padding: 20, borderRadius: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, overflow: 'hidden', borderWidth: 2, borderColor:'#39D98A' },
  walletTitle: { color: '#39D98A', fontSize: 18 },
  walletPoints: { color: '#fff', fontSize: 30, fontWeight: 'bold' },
  card: { backgroundColor: '#fff', width: '100%', padding: 22, borderRadius: 16, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, elevation: 6, alignItems: 'center', marginTop: 25 },
  info: { fontSize: 16, color: '#555', marginBottom: 18, textAlign: 'center' },
  button: { backgroundColor: '#6FCF97', paddingVertical: 14, paddingHorizontal: 28, borderRadius: 30, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  menu: { position: 'absolute', top: 0, left: 0, width: width * 0.7, height: '100%', backgroundColor: '#1f1c1c', padding: 20, elevation: 10, zIndex: 998 },
  menuTitle: { fontSize: 20, fontWeight: 'bold', color: '#39D98A', marginBottom: 20 },
  menuItem: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#444' },
  menuText: { fontSize: 16, color: '#fff' },
  notificationSlide: { position: 'absolute', left: 0, right: 0, margin: 20, backgroundColor: '#39D98A', padding: 14, borderRadius: 12, zIndex: 1000, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 6, elevation: 5 },
  notificationText: { color: '#fff', fontWeight: 'bold' },
});
