import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, SafeAreaView, ActivityIndicator, Alert, ScrollView, Dimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { getWardrobeItems, getWardrobeItemsByStyle, addWardrobeItem, deleteWardrobeItem } from '../src/db/database';
import { BACKEND_URL } from '../src/config';

export default function WardrobeScreen() {
  const [items, setItems] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  const categories = ['All', 'Streetwear', 'Formals', 'Casual', 'Lounge/Active'];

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

        // Mocking the AI Style Categorization Engine
        const stylesList = ['Streetwear', 'Formals', 'Semi-Formals', 'Old Money', 'Casual', 'Lounge/Active'];
        const aiStyle = stylesList[Math.floor(Math.random() * stylesList.length)];
        
        Alert.alert(
          "Categorize Clothing",
          "Is this a Top or a Bottom?",
          [
            { 
              text: "Top", 
              onPress: () => {
                addWardrobeItem("Custom Top", "top", aiStyle, "Unknown", filename);
                finalizeUpload();
              }
            },
            { 
              text: "Bottom", 
              onPress: () => {
                addWardrobeItem("Custom Bottom", "bottom", aiStyle, "Unknown", filename);
                finalizeUpload();
              }
            }
          ],
          { cancelable: false }
        );
      };
    } catch (error) {
      console.error(error);
      setIsProcessing(false);
      Alert.alert("Error", "Failed to process image.");
    }
  };

  const finalizeUpload = () => {
    loadItems();
    setIsProcessing(false);
    Alert.alert("Success!", "Added to Wardrobe with background removed.");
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

    const filteredItems = selectedCategory === 'All' ? items : items.filter(i => i.style === selectedCategory);

  return (
    <View style={styles.container}>
      <SafeAreaView style={{flex: 1}}>
        <View style={styles.header}>
          <Text style={styles.title}>My Wardrobe</Text>
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity onPress={uploadImage} disabled={isProcessing} style={{flex: 1}}>
            <BlurView intensity={50} tint="dark" style={styles.uploadBtn}>
              {isProcessing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.uploadText}>+ Upload New</Text>
              )}
            </BlurView>
          </TouchableOpacity>

          <TouchableOpacity onPress={promptAIStylist} style={{flex: 1}}>
            <BlurView intensity={50} tint="dark" style={styles.stylistBtn}>
              <Text style={styles.stylistText}>🪄 AI Stylist</Text>
            </BlurView>
          </TouchableOpacity>
        </View>

        <View style={styles.categoryContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map(cat => (
              <TouchableOpacity key={cat} onPress={() => setSelectedCategory(cat)}>
                <BlurView intensity={selectedCategory === cat ? 80 : 30} tint="dark" style={[styles.catBadge, selectedCategory === cat && styles.catBadgeActive]}>
                  <Text style={[styles.catText, selectedCategory === cat && styles.catTextActive]}>{cat}</Text>
                </BlurView>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <BlurView intensity={40} tint="dark" style={styles.card}>
            <Image source={{ uri: item.image_uri }} style={styles.image} resizeMode="contain" />
            <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.cardStyle}>{item.style}</Text>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteItem(item.id)}>
              <Text style={styles.deleteText}>Delete</Text>
            </TouchableOpacity>
          </BlurView>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>Wardrobe is empty. Upload some clothes!</Text>}
      />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000', // Deep black for better neon/glass contrast
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: {
    fontFamily: 'ArchivoBlack',
    fontSize: 32,
    color: '#fff',
    textShadowColor: 'rgba(156, 39, 176, 0.8)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  actionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    gap: 10,
    marginBottom: 15,
  },
  uploadBtn: {
    padding: 15,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.5)',
    overflow: 'hidden',
  },
  uploadText: {
    fontFamily: 'ArchivoBlack',
    color: '#fff',
    fontSize: 14,
  },
  stylistBtn: {
    padding: 15,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(156, 39, 176, 0.5)',
    overflow: 'hidden',
  },
  stylistText: {
    fontFamily: 'ArchivoBlack',
    color: '#fff',
    fontSize: 14,
  },
  categoryContainer: {
    paddingLeft: 15,
    marginBottom: 10,
  },
  catBadge: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  catBadgeActive: {
    borderColor: '#FF2A54',
  },
  catText: {
    fontFamily: 'ArchivoBlack',
    color: '#A0A0A0',
  },
  catTextActive: {
    color: '#fff',
  },
  list: {
    padding: 10,
    paddingBottom: 120, // Accommodate the bottom tab bar!
  },
  card: {
    flex: 1,
    margin: 8,
    borderRadius: 20,
    padding: 15,
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  image: {
    width: '100%',
    height: 120,
    marginBottom: 15,
  },
  cardTitle: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 14,
    textAlign: 'center',
  },
  cardStyle: {
    color: '#FF2A54',
    fontSize: 12,
    marginBottom: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  deleteBtn: {
    backgroundColor: 'rgba(255, 68, 68, 0.2)',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 15,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 68, 68, 0.5)',
  },
  deleteText: {
    fontFamily: 'ArchivoBlack',
    color: '#ff4444',
    fontSize: 12,
  },
  emptyText: {
    fontFamily: 'ArchivoBlack',
    color: '#aaa',
    textAlign: 'center',
    marginTop: 50,
  }
});
