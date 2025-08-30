import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { supabase } from './supabaseClient';
import { useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system';
import { Buffer } from 'buffer';


export default function WasteReport() {
  const [description, setDescription] = useState('');
  const [type, setType] = useState('Garbage');
  const [location, setLocation] = useState('');
  const [image, setImage] = useState(null);
  const [imageBlob, setImageBlob] = useState(null);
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
      console.error("Error reading file:", error);
      Alert.alert("Could not read image file.");
    }
  }
};


  const handleSubmit = async () => {
    if (!image) return Alert.alert("Please capture an image first!");
    if (!location) return Alert.alert("Fetching location...");

    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return Alert.alert("User not logged in");

      const fileName = `${Date.now()}_${user.id}.jpg`;

      const { error } = await supabase.storage
        .from('waste-images')
        .upload(fileName, imageBlob, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (error) {
        console.error("Upload error:", error);
        Alert.alert("Image upload failed.");
        return;
      }

      const { data: publicUrlData } = supabase
        .storage
        .from('waste-images')
        .getPublicUrl(fileName);

      const imageUrl = publicUrlData.publicUrl;

      const { error: insertError } = await supabase.from('waste_reports').insert([{
        user_id: user.id,
        type,
        description,
        location,
        image_url: imageUrl,
      }]);

      if (insertError) {
        console.error("Insert Error:", insertError);
        Alert.alert("Failed to save report.");
        return;
      }

      Alert.alert("✅ Report submitted successfully!");
      setDescription('');
      setImage(null);
      setLocation('');
      router.replace('/CitizenDashboard');
    } catch (err) {
      console.error("Unexpected error:", err);
      Alert.alert("Unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.logoText}>Eco<Text style={styles.logoHighlight}>Link</Text></Text>
      <Text style={styles.subtitle}>Waste Reporting</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Select Waste Type</Text>
        <View style={styles.pickerWrapper}>
          <Picker selectedValue={type} onValueChange={setType} style={styles.picker}>
            <Picker.Item label="Garbage" value="Garbage" />
            <Picker.Item label="Plastic Waste" value="Plastic Waste" />
            <Picker.Item label="Medical Waste" value="Medical Waste" />
            <Picker.Item label="Construction Debris" value="Construction Debris" />
            <Picker.Item label="Dead Animal" value="Dead Animal" />
            <Picker.Item label="E-Waste" value="E-Waste" />
            <Picker.Item label="Hazardous Waste" value="Hazardous waste" />
            <Picker.Item label="Other" value="Other" />
          </Picker>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Description"
          value={description}
          onChangeText={setDescription}
          multiline
          placeholderTextColor="#aaa"
        />

        <TouchableOpacity style={styles.button} onPress={pickImage}>
          <Text style={styles.buttonText}> Open Camera</Text>
        </TouchableOpacity>

        {image && <Image source={{ uri: image }} style={styles.preview} />}

        <TouchableOpacity style={styles.button} onPress={getLocation}>
          <Text style={styles.buttonText}> Get Location</Text>
        </TouchableOpacity>

        {location && <Text style={styles.locationText}>{location}</Text>}

        <TouchableOpacity
          style={[styles.button, { backgroundColor: '#2ecc71' }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.buttonText}> Submit Report</Text>
        </TouchableOpacity>

        {loading && <ActivityIndicator size="large" color="#27ae60" style={{ marginTop: 10 }} />}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#57ba81',
    flexGrow: 1,
    alignItems: 'center',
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
    marginBottom: 20,
    alignSelf: 'flex-start',
  },
  card: {
    backgroundColor: '#fff',
    width: '100%',
    padding: 25,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#6FCF97',
    borderRadius: 10,
    marginBottom: 15,
    overflow: 'hidden',
  },
  picker: {
    width: '100%',
  },
  input: {
    borderWidth: 1,
    borderColor: '#6FCF97',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 15,
    marginBottom: 15,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#6FCF97',
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  preview: {
    width: '100%',
    height: 200,
    marginVertical: 15,
    borderRadius: 10,
  },
  locationText: {
    marginVertical: 10,
    fontSize: 14,
    color: '#2c3e50',
    textAlign: 'center',
  },
});
