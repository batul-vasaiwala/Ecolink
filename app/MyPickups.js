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
  Alert,
} from 'react-native';
import { supabase } from './supabaseClient';
import Icon from 'react-native-vector-icons/Feather'; 


const MyPickups = () => {
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    fetchPickups();
  }, []);

  const fetchPickups = async () => {
    setLoading(true);
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      console.error('User error:', userError?.message);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('scheduled_pickups')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching pickups:', error.message);
    } else {
      setPickups(data);
    }

    setLoading(false);
  };

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const getStatusColor = (status) => {
    switch ((status || '').toLowerCase()) {
      case 'pending':
        return '#f5a623';
      case 'approved':
        return '#4CAF50';
      case 'rejected':
        return '#f44336';
      default:
        return '#ccc';
    }
  };

//   const handleEdit = (pickup) => {
//     Alert.alert('Edit Pickup', `You tapped to edit pickup: ${pickup.id}`);
//     // TODO: Navigate to edit screen or show modal
//   };

//   const handleDelete = async (pickupId) => {
//     const confirm = await new Promise((resolve) =>
//       Alert.alert('Delete Pickup', 'Are you sure you want to delete this pickup?', [
//         { text: 'Cancel', onPress: () => resolve(false), style: 'cancel' },
//         { text: 'Delete', onPress: () => resolve(true), style: 'destructive' },
//       ])
//     );

//     if (confirm) {
//       const { error } = await supabase.from('scheduled_pickups').delete().eq('id', pickupId);
//       if (error) {
//         Alert.alert('Error', 'Failed to delete pickup.');
//       } else {
//         setPickups((prev) => prev.filter((p) => p.id !== pickupId));
//         Alert.alert('Deleted', 'Pickup successfully deleted.');
//       }
//     }
//   };

  const renderItem = ({ item }) => {
    const isExpanded = expandedId === item.id;

    return (
      <TouchableOpacity onPress={() => toggleExpand(item.id)} style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>{item.type}</Text>
          <View style={[styles.statusDot, { backgroundColor: getStatusColor(item.status) }]} />
        </View>

        <Text style={styles.status}>Status: {item.status}</Text>
        <Text style={styles.date}>Requested On: {new Date(item.created_at).toLocaleDateString()}</Text>

        {isExpanded && (
          <View style={styles.expandedContent}>
            {item.pickup_date && (
              <View style={styles.row}>
            <Icon name="calendar" size={16} color="#555" />
            <Text style={styles.extra}>Pickup Date: {item.pickup_date}</Text>
            </View>
            )}
            {item.pickup_time &&
             <View style={styles.row}>
            <Icon name="clock" size={16} color="#555" />
            <Text style={styles.extra}>Pickup Time: {item.pickup_time}</Text>
            </View>
            }
            {item.location && 
            <View style={styles.row}>
            <Icon name="map-pin" size={16} color="#555" />
            <Text style={styles.extra}>Location: {item.location}</Text>
            </View>
            }
            {item.description && 
           
            <View style={styles.row}>
            <Icon name="file-text" size={16} color="#555" />
            <Text style={styles.extra}>Description: {item.description}</Text>
            </View>
            }
            {item.confirmation_id && (
              <Text style={styles.extra}>Confirmation ID: {item.confirmation_id}</Text>
            )}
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

            {/* <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.editBtn} onPress={() => handleEdit(item)}>
                <Text style={styles.btnText}>Edit Pickup</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item.id)}>
                <Text style={styles.btnText}>Delete Pickup</Text>
              </TouchableOpacity>
            </View> */}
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
        <Text style={styles.heading}>My Pickups</Text>
        {loading ? (
          <ActivityIndicator size="large" color="#fff" />
        ) : pickups.length === 0 ? (
          <Text style={styles.noData}>No pickups scheduled.</Text>
        ) : (
          <FlatList
            data={pickups}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderItem}
            scrollEnabled={false}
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
    alignSelf: 'flex-start',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
    elevation: 5,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  status: {
    fontSize: 14,
    color: '#555',
    marginVertical: 4,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  date: {
    fontSize: 13,
    color: '#777',
    marginBottom: 4,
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
  comment: {
    marginTop: 10,
    fontStyle: 'italic',
    color: '#34495e',
    fontSize: 14,
    backgroundColor: '#f4f6f7',
    padding: 8,
    borderRadius: 6,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  editBtn: {
    backgroundColor: '#3498db',
    padding: 10,
    borderRadius: 8,
    flex: 1,
    marginRight: 8,
  },
  deleteBtn: {
    backgroundColor: '#e74c3c',
    padding: 10,
    borderRadius: 8,
    flex: 1,
    marginLeft: 8,
  },
  btnText: {
    textAlign: 'center',
    color: '#fff',
    fontWeight: '600',
  },
  noData: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
    color: '#fff',
  },
});

export default MyPickups;
