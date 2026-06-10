import { Tabs } from "expo-router";
import { useEffect } from "react";
import { initDB } from "../src/db/database";
import { BlurView } from 'expo-blur';
import { StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';

export default function Layout() {
  const [loaded] = useFonts({
    'ArchivoBlack': require('../assets/fonts/ArchivoBlack-Regular.ttf'),
  });

  useEffect(() => {
    initDB();
  }, []);

  if (!loaded) return null;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          bottom: 20,
          left: 20,
          right: 20,
          elevation: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)', // fallback
          borderRadius: 25,
          height: 65,
          borderTopWidth: 0,
          overflow: 'hidden',
          paddingBottom: 5,
        },
        tabBarBackground: () => (
          <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />
        ),
        tabBarActiveTintColor: '#FF2A54',
        tabBarInactiveTintColor: '#A0A0A0',
      }}
    >
      <Tabs.Screen 
        name="index" 
        options={{ 
          title: "Try-On",
          tabBarIcon: ({ color, size }) => <Ionicons name="camera" size={size} color={color} />
        }} 
      />
      <Tabs.Screen 
        name="wardrobe" 
        options={{ 
          title: "Wardrobe",
          tabBarIcon: ({ color, size }) => <Ionicons name="shirt" size={size} color={color} />
        }} 
      />
    </Tabs>
  );
}
