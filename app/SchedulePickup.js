import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import {
  View, Text, TextInput, Alert, TouchableOpacity, Switch, StyleSheet, Button, Image
} from 'react-native';
import * as Location from 'expo-location';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Buffer } from 'buffer';
import DateTimePicker from '@react-native-community/datetimepicker';
import { supabase } from './supabaseClient'; 
import { useRouter } from 'expo-router';

export default function SchedulePickup() {
  const [type, setType] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('');
  const [pickupDate, setPickupDate] = useState(new Date());
  const [pickupTime, setPickupTime] = useState(new Date());
  const [location, setLocation] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [image, setImage] = useState(null);
  const [imageBlob, setImageBlob] = useState(null);
  const [isUrgent, setIsUrgent] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const getLocation = async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission to access location was denied');
        return;
      }
  
      let loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });
  
      const address = await Location.reverseGeocodeAsync(loc.coords);
  
      if (address.length > 0) {
        const addr = address[0];
        setLocation(`${addr.name}, ${addr.street}, ${addr.city}, ${addr.region}, ${addr.postalCode}`);
      } else {
        setLocation(`Lat: ${loc.coords.latitude}, Lon: ${loc.coords.longitude}`);
      }
    };
  
  const pickImage = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Camera permission is required!');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      base64: false,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setImage(uri);
      try {
        const file = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const blob = Buffer.from(file, 'base64');
        setImageBlob(blob);
      } catch (error) {
        console.error("File read error:", error);
        Alert.alert("Failed to read image.");
      }
    }
  };

  const generateConfirmationId = () => {
    return 'WASTE' + Math.floor(100000 + Math.random() * 900000);
  };

  const handleSubmit = async () => {
    if (!image || !imageBlob) return Alert.alert("Please capture an image.");
    if (!location || !fullAddress || !type || !quantity) {
      return Alert.alert("Please fill all required fields.");
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return Alert.alert("User not logged in");

      const fileName = `${Date.now()}_${user.id}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('waste-images')   
        .upload(fileName, imageBlob, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (uploadError) {
        console.error("Upload error:", uploadError);
        Alert.alert("Image upload failed.");
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from('waste-images')
        .getPublicUrl(fileName);

      const imageUrl = publicUrlData.publicUrl;
      const confirmationId = generateConfirmationId();

      const { error: insertError } = await supabase.from('scheduled_pickups').insert([{
        user_id: user.id,
        full_address: fullAddress,
        location,
        pickup_date: pickupDate.toISOString().split('T')[0],
        pickup_time: pickupTime.toTimeString().split(' ')[0],
        type,
        description,
        quantity,
        image_url: imageUrl,
        is_urgent: isUrgent,
        status: 'pending',
        confirmation_id: confirmationId,
      }]);

      if (insertError) {
        console.error("Insert error:", insertError);
        Alert.alert("Failed to schedule pickup.");
        return;
      }

      Alert.alert(`✅ Pickup Scheduled!\nConfirmation ID: ${confirmationId}`);
      router.replace('/CitizenDashboard');
    } catch (err) {
      console.error("Unexpected error:", err);
      Alert.alert("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
      <KeyboardAvoidingView
    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    style={{ flex: 1 }}
    keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
  >
    <ScrollView
      contentContainerStyle={styles.scrollContainer}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.container}>
        <Text style={styles.logoText}>
          Eco<Text style={styles.logoHighlight}>Link</Text>
        </Text>
        <Text style={styles.subtitle}>Scheduled Pickup</Text>
        <Image source={require('../assets/litter.png')} style={styles.backgroundIcon} resizeMode="contain" />

        <View style={styles.card}>
        <TextInput placeholder="Full Address" value={fullAddress} onChangeText={setFullAddress} style={styles.input} />
            

        
        <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.input}>
          <Text>Pickup Date: {pickupDate.toDateString()}</Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={pickupDate}
            mode="date"
            onChange={(e, date) => {
              setPickupDate(date || pickupDate);
              setShowDatePicker(false);
            }}
          />
        )}

        <TouchableOpacity onPress={() => setShowTimePicker(true)} style={styles.input}>
          <Text>Pickup Time: {pickupTime.toLocaleTimeString()}</Text>
        </TouchableOpacity>
        {showTimePicker && (
          <DateTimePicker
            value={pickupTime}
            mode="time"
            onChange={(e, time) => {
              setPickupTime(time || pickupTime);
              setShowTimePicker(false);
            }}
          />
        )}

        <Picker selectedValue={type} onValueChange={setType} style={styles.input}>
          <Picker.Item label="Select Waste Type" value="" />
          <Picker.Item label="Organic" value="organic" />
          <Picker.Item label="Plastic" value="plastic" />
          <Picker.Item label="E-Waste" value="e-waste" />
          <Picker.Item label="Hazardous" value="hazardous" />
        </Picker>

        <TextInput placeholder="Quantity (e.g. 2 bags)" value={quantity} onChangeText={setQuantity} style={styles.input} />
        <TextInput placeholder="Description (optional)" value={description} onChangeText={setDescription} multiline style={[styles.input, { height: 80 }]} />
        
         <TouchableOpacity style={styles.button} onPress={getLocation}>
                  <Text style={styles.buttonText}> Get Location</Text>
                </TouchableOpacity>
                {location ? (
  <View style={{ marginBottom: 10 }}>
    <Text style={{ fontSize: 14, color: '#333' }}>Location:</Text>
    <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#444' }}>{location}</Text>
  </View>
) : null}
<TouchableOpacity style={styles.button} onPress={pickImage}>
          <Text style={styles.buttonText}>Capture Image</Text>
          {image && (
  <Image source={{ uri: image }} style={styles.previewImage} />
)}

        </TouchableOpacity>
        <View style={styles.switchRow}>
          <Text>Mark as Urgent:</Text>
          <Switch value={isUrgent} onValueChange={setIsUrgent} />
        </View>

        

        <TouchableOpacity style={styles.button} onPress={handleSubmit} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? 'Submitting...' : 'Submit Pickup Request'}</Text>
        </TouchableOpacity>
      </View>
    </View>
     </ScrollView>
      </KeyboardAvoidingView>
  );
}


 const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 40,
    backgroundColor: '#57ba81',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
  },
  backgroundIcon: {
    position: 'absolute',
    top: 50,
    right: 0,
    width: 200,
    height: 200,
    opacity: 0.15,
  },
  logoText: {
    fontSize: 40,
    fontWeight: '800',
    color: '#fff',
    alignSelf: 'flex-start',
  },
  logoHighlight: {
    color: '#000',
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#fff',
    width: '100%',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#6FCF97',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 15,
    marginBottom: 10,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#6FCF97',
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: 'center',
    marginVertical: 8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
    alignItems: 'center',
  },
  previewImage: {
  width: '100%',
  height: 200,
  borderRadius: 10,
  marginBottom: 10,
},

});
