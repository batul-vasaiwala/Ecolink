import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  ScrollView,
  Dimensions,
} from 'react-native';
import { supabase } from './supabaseClient';

const MyReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error('User not found or error:', userError?.message);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('waste_reports')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching reports:', error.message);
      } else {
        setReports(data);
      }

      setLoading(false);
    };

    fetchReports();
  }, []);

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const renderItem = ({ item }) => {
    const isExpanded = expandedId === item.id;
const getStatusColor = (status) => {
  switch ((status || '').toLowerCase()) {
    case 'pending':
      return '#f5a623'; // yellow
    case 'approved':
      return '#56d65bff'; // green
    case 'rejected':
      return '#f44336'; // red
    default:
      return '#ccc'; // gray
  }
}
    return (
     <TouchableOpacity onPress={() => toggleExpand(item.id)} style={styles.card}>
  <Text style={styles.title}>Issue: {item.type}</Text>

  <View style={styles.statusRow}>
    <Text style={styles.status}>Status: {item.status}</Text>
    <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
  </View>

  <Text style={styles.date}>
    Date: {new Date(item.created_at).toLocaleDateString()}
  </Text>

  {isExpanded && (
    <View style={styles.expandedContent}>
      {item.location && <Text style={styles.extra}>Location: {item.location}</Text>}
      {item.description && <Text style={styles.extra}>Description: {item.description}</Text>}
      {item.image_url && (
        <Image
          source={{ uri: item.image_url }}
          style={styles.image}
          resizeMode="cover"
        />
      )}
      {item.comment && (
                    <Text style={styles.comment}>💬 Admin: {item.comment}</Text>
                  )}
    </View>
  )}
</TouchableOpacity>

    );
  };

  return (
    <View style={styles.wrapper}>
      <Image
        source={require('../assets/litter.png')}
        style={styles.backgroundIcon}
        resizeMode="contain"
      />
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.heading}>My Reports</Text>
        {loading ? (
          <ActivityIndicator size="large" color="#fff" />
        ) : reports.length === 0 ? (
          <Text style={styles.noData}>No reports found.</Text>
        ) : (
          <FlatList
            data={reports}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderItem}
            scrollEnabled={false} // prevent FlatList from conflicting with ScrollView
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#57ba81',
    position: 'relative',
    paddingTop: 50,
    paddingHorizontal: 20,
  },
  backgroundIcon: {
    position: 'absolute',
    top: 30,
    right: -100,
    width: 400,
    height: 400,
    opacity: 0.15,
  },
  scrollContainer: {
    paddingBottom: 40,
  },
  heading: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 25,
    textAlign: 'left',
    alignSelf: 'flex-start',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 6,
    color: '#333',
  },
  status: {
    fontSize: 14,
    color: '#555',
  },
  date: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
  expandedContent: {
    marginTop: 10,
  },
  extra: {
    fontSize: 14,
    color: '#444',
    marginBottom: 6,
  },
  image: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginTop: 10,
  },
  noData: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
    color: '#fff',
  },
  statusRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 6,
},
statusDot: {
  width: 12,
  height: 12,
  borderRadius: 6,
},
 comment: {
    marginTop: 10,
    fontStyle: 'italic',
    color: '#34495e',
    fontSize: 14,
    backgroundColor: '#f4f6f7',
    padding: 8,
    borderRadius: 6,
  },
});

export default MyReports;
