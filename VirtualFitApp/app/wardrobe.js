import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, SafeAreaView, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { getWardrobeItems, getWardrobeItemsByStyle, addWardrobeItem, deleteWardrobeItem } from '../src/db/database';
import { BACKEND_URL } from '../src/config';

export default function WardrobeScreen() {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = () => {
    const data = getWardrobeItems();
    setItems(data);
  };

  const uploadImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      processImage(result.assets[0].uri);
    }
  };

  const processImage = async (localUri) => {
    setIsProcessing(true);
    try {
      let formData = new FormData();
      formData.append('image', {
        uri: localUri,
        name: 'upload.jpg',
        type: 'image/jpeg'
      });

      console.log('Sending to backend...', BACKEND_URL);
      const response = await fetch(`${BACKEND_URL}/remove-bg`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (!response.ok) {
        throw new Error('Backend processing failed');
      }

      // Read response as blob
      const blob = await response.blob();
      
      // Save blob to local file system
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64data = reader.result;
        const filename = FileSystem.documentDirectory + 'wardrobe_' + Date.now() + '.png';
        
        // Remove data header
        const base64Code = base64data.split(',')[1];
        await FileSystem.writeAsStringAsync(filename, base64Code, {
          encoding: 'base64',
        });

        // Add to SQLite DB
        // Mocking the AI Style Categorization Engine
        const stylesList = ['Streetwear', 'Formals', 'Semi-Formals', 'Old Money', 'Casual', 'Lounge/Active'];
        const aiStyle = stylesList[Math.floor(Math.random() * stylesList.length)];
        
        addWardrobeItem("Custom Upload", "top", aiStyle, "Unknown", filename);
        loadItems();
        setIsProcessing(false);
        Alert.alert("Success!", "Added to Wardrobe with background removed.");
      };
    } catch (error) {
      console.error(error);
      setIsProcessing(false);
      Alert.alert("Error", "Failed to process image. Make sure you are connected to the same WiFi as the backend server.");
    }
  };

  const deleteItem = (id) => {
    deleteWardrobeItem(id);
    loadItems();
  };

  const promptAIStylist = () => {
    Alert.alert(
      "🪄 AI Stylist",
      "Where are you heading today?",
      [
        { text: "Office / Meeting", onPress: () => suggestOutfit('Formals') },
        { text: "Party / Night Out", onPress: () => suggestOutfit('Streetwear') },
        { text: "Casual Day", onPress: () => suggestOutfit('Casual') },
        { text: "Cancel", style: "cancel" }
      ]
    );
  };

  const suggestOutfit = (targetStyle) => {
    const matchingItems = getWardrobeItemsByStyle(targetStyle);
    if (matchingItems.length > 0) {
      const randomItem = matchingItems[Math.floor(Math.random() * matchingItems.length)];
      Alert.alert(
        "✨ AI Recommendation",
        `I suggest wearing:\n\n${randomItem.name}\n\nIt fits the ${targetStyle} style perfectly! You can find it in your AR slider.`,
        [{ text: "Awesome!", style: "default" }]
      );
    } else {
      Alert.alert("No Matches", `You don't have any clothes matching the ${targetStyle} style yet. Upload some!`);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>My Wardrobe</Text>
      </View>

      <TouchableOpacity style={styles.uploadBtn} onPress={uploadImage} disabled={isProcessing}>
        {isProcessing ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.uploadText}>+ Upload New Clothes</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.stylistBtn} onPress={promptAIStylist}>
        <Text style={styles.stylistText}>🪄 AI Stylist Recommendation</Text>
      </TouchableOpacity>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Image source={{ uri: item.image_uri }} style={styles.image} resizeMode="contain" />
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.cardStyle}>{item.style}</Text>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteItem(item.id)}>
              <Text style={styles.deleteText}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>Wardrobe is empty. Upload some clothes!</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  backBtn: {
    marginRight: 20,
  },
  backText: {
    color: '#FFD700',
    fontSize: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  uploadBtn: {
    backgroundColor: '#4CAF50',
    margin: 20,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  uploadText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  stylistBtn: {
    backgroundColor: '#9C27B0',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  stylistText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  list: {
    padding: 10,
  },
  card: {
    flex: 1,
    backgroundColor: '#333',
    margin: 10,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  image: {
    width: 100,
    height: 100,
    marginBottom: 10,
  },
  cardTitle: {
    color: '#fff',
    fontWeight: 'bold',
  },
  cardStyle: {
    color: '#aaa',
    fontSize: 12,
    marginBottom: 10,
  },
  deleteBtn: {
    backgroundColor: '#ff4444',
    padding: 5,
    borderRadius: 5,
    width: '100%',
    alignItems: 'center',
  },
  deleteText: {
    color: '#fff',
    fontSize: 12,
  },
  emptyText: {
    color: '#aaa',
    textAlign: 'center',
    marginTop: 50,
  }
});
