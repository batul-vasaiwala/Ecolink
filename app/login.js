import { useState } from 'react';
import {
  Button,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StyleSheet,
  Alert,
  Image,
  ImageBackground
} from 'react-native';
import { supabase } from './supabaseClient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const router = useRouter();

  const handleLogin = async () => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage('Logged in successfully!');

    try {
      const user = data.user;
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profileError) {
        Alert.alert('Error', 'Unable to fetch user role.');
        return;
      }

      const role = profile.role;
console.log('Redirecting to:', role);

      if (role === 'citizen') {
        router.replace('/CitizenDashboard');
      } else {
        Alert.alert('Unknown Role', 'No dashboard for this role.');
      }
       if (role === 'admin') {
        router.replace('/AdminDashboard');
      } else {
        Alert.alert('Unknown Role', 'No dashboard for this role.');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Login Error', 'An unexpected error occurred.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logoText}>Eco<Text style={styles.logoHighlight}>Link</Text></Text>
      <Text style={styles.subtitle}>Smart Bins{'\n'}Green Cities</Text>
{/* Background Icon */}
      <Image
        source={require('../assets/litter.png')} // Make sure this path is correct
        style={styles.backgroundIcon}
        resizeMode="contain"
      />
      <View style={styles.card}>
        <Text style={styles.label}>Enter your email to continue</Text>
        <TextInput
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholderTextColor="#aaa"
          style={styles.input}
        />
        <TextInput
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholderTextColor="#aaa"
          style={styles.input}
        />
        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Sign In</Text>
        </TouchableOpacity>
        <Text style={styles.message}>{message}</Text>

        <TouchableOpacity onPress={() => router.push('/signup')}>
          <Text style={styles.signupText}>
            Don’t have an account? <Text style={styles.signupLink}>Sign up</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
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
    fontWeight: 800,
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
    textAlign: 'center',
    marginBottom: 30,
    textAlign: 'left',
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
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  message: {
    color: 'green',
    textAlign: 'center',
    marginTop: 10,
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