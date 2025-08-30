import { Picker } from '@react-native-picker/picker';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import {
  Alert,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StyleSheet,
  Image
} from 'react-native';
import { supabase } from './supabaseClient';
import { useRouter } from 'expo-router';

export default function Signup() {
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [role, setRole] = useState('citizen');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();

  const handleSignup = async () => {
    if (!fullName || !age || !phone || !email || !password) {
      Alert.alert('Please fill all fields');
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      Alert.alert('Signup Error', error.message);
    } else {
      await supabase.from('profiles').insert([
        {
          id: data.user?.id,
          full_name: fullName,
          age: age,
          role: "citizen",
          phone: phone,
          email: email,
        },
      ]);

      Alert.alert('Success', 'Successfully Registered! Welcome to Ecolink');
      router.push('/login');
    }
  };

  return (
    <KeyboardAvoidingView
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
    style={{ flex: 1 }}
  >
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.logoText}>
        Eco<Text style={styles.logoHighlight}>Link</Text>
      </Text>
      <Text style={styles.subtitle}>Smart Bins{'\n'}Green Cities</Text>

      <Image
        source={require('../assets/litter.png')}
        style={styles.backgroundIcon}
        resizeMode="contain"
      />

      <View style={styles.card}>
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          placeholderTextColor="#aaa"
          onChangeText={setFullName}
        />
        <TextInput
          style={styles.input}
          placeholder="Age"
          placeholderTextColor="#aaa"
          keyboardType="numeric"
          onChangeText={setAge}
        />
        {/* <Picker
          selectedValue={role}
          style={styles.picker}
          onValueChange={(itemValue) => setRole(itemValue)}
        >
          <Picker.Item label="Citizen" value="citizen" />
          <Picker.Item label="Organization" value="organization" />
          <Picker.Item label="Admin" value="admin" />
        </Picker> */}
        <TextInput
          style={styles.input}
          placeholder="Phone Number"
          placeholderTextColor="#aaa"
          keyboardType="phone-pad"
          onChangeText={setPhone}
        />
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#aaa"
          keyboardType="email-address"
          autoCapitalize="none"
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#aaa"
          secureTextEntry
          onChangeText={setPassword}
        />

        <TouchableOpacity style={styles.button} onPress={handleSignup}>
          <Text style={styles.buttonText}>Sign Up</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/login')}>
          <Text style={styles.signupText}>
            Already have an account?{' '}
            <Text style={styles.signupLink}>Login</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#57ba81',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  backgroundIcon: {
    position: 'absolute',
    top: 50,
    width: 300,
    height: 300,
    opacity: 0.2,
    marginLeft: 150,
  },
  logoText: {
    fontSize: 50,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'left',
    alignSelf: 'flex-start',
  },
  logoHighlight: {
    color: '#000',
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'left',
    alignSelf: 'flex-start',
    marginBottom: 30,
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
  picker: {
    borderWidth: 1,
    borderColor: '#6FCF97',
    borderRadius: 10,
    backgroundColor: '#fff',
    marginBottom: 15,
    paddingHorizontal: 10,
  },
  button: {
    backgroundColor: '#6FCF97',
    paddingVertical: 14,
    borderRadius: 30,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  signupText: {
    textAlign: 'center',
    marginTop: 20,
    color: '#333',
  },
  signupLink: {
    color: '#27AE60',
    fontWeight: 'bold',
  },
});
