import { useEffect, useState, createContext, useContext } from "react";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { supabase } from './supabaseClient';
import { Alert } from "react-native";

const NotificationContext = createContext();

export function NotificationProvider({ children, userId }) {
  const [expoPushToken, setExpoPushToken] = useState(null);

  useEffect(() => {
    registerForPushNotificationsAsync().then(token => {
      if (token) {
        setExpoPushToken(token);
        // save to Supabase
        supabase.from("user_tokens").upsert({
          user_id: userId,
          token,
        });
      }
    });

    // listen for incoming notifications
    const sub = Notifications.addNotificationReceivedListener(notification => {
      console.log("Notification received:", notification);
      Alert.alert(
        notification.request.content.title,
        notification.request.content.body
      );
    });

    return () => sub.remove();
  }, [userId]);

  return (
    <NotificationContext.Provider value={{ expoPushToken }}>
      {children}
    </NotificationContext.Provider>
  );
}

// optional hook
export function useNotifications() {
  return useContext(NotificationContext);
}

async function registerForPushNotificationsAsync() {
  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      alert("Failed to get push token");
      return null;
    }

    const token = (await Notifications.getExpoPushTokenAsync()).data;
    return token;
  } else {
    alert("Must use physical device for push notifications");
    return null;
  }
}
