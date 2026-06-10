import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Image, Dimensions } from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import * as tf from '@tensorflow/tfjs';
import { cameraWithTensors } from '@tensorflow/tfjs-react-native';
import { initPoseEngine, detectKeypoints, getAnchorPoints } from '../engine/pose_engine';
import ClothingOverlay from '../components/ClothingOverlay';
import { getWardrobeItems } from '../db/database';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

const TensorCamera = cameraWithTensors(CameraView);
const { width, height } = Dimensions.get('window');

const FittingRoomScreen = () => {
  const [hasPermission, setHasPermission] = useState(null);
  const [engineReady, setEngineReady] = useState(false);
  const [anchors, setAnchors] = useState(null);
  const [selectedItemId, setSelectedItemId] = useState('item1');
  const [cameraFacing, setCameraFacing] = useState('front');
  const [catalog, setCatalog] = useState([]);
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      // Load catalog from DB whenever the screen is focused
      const items = getWardrobeItems();
      setCatalog(items);
      if (items.length > 0 && !selectedItemId) {
        setSelectedItemId(items[0].id);
      }
    }, [selectedItemId])
  );

  const cameraWidth = width;
  const cameraHeight = width * (16 / 9);
  const cameraTop = (height - cameraHeight) / 2;
  const viewShotRef = useRef(null);

  const captureAndShare = async () => {
    if (viewShotRef.current) {
      try {
        const uri = await viewShotRef.current.capture();
        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(uri);
        } else {
          Alert.alert('Error', 'Sharing is not available on this device');
        }
      } catch (error) {
        console.error("Capture error:", error);
        Alert.alert('Error', 'Failed to capture snapshot');
      }
    }
  };

  const rafId = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Camera.requestCameraPermissionsAsync();
        setHasPermission(status === 'granted');
        
        await tf.ready();
        await initPoseEngine();
        setEngineReady(true);
      } catch (e) {
        console.error("Initialization error:", e);
      }
    })();

    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, []);

  const handleCameraStream = (images, updatePreview, gl) => {
    const loop = async () => {
      const imageTensor = images.next().value;
      if (imageTensor) {
        const keypoints = await detectKeypoints(imageTensor);
        if (keypoints) {
          const newAnchors = getAnchorPoints(keypoints);
          if (newAnchors) {
            // Tensor is landscape generally, we need to flip dimensions or scale based on output
            const camWidth = imageTensor.shape[1];
            const camHeight = imageTensor.shape[0];
            const scaleX = cameraWidth / camWidth;
            const scaleY = cameraHeight / camHeight;

            let finalOriginX = newAnchors.originX * scaleX;
            if (cameraFacing === 'front') {
              finalOriginX = cameraWidth - finalOriginX; // Mirror the X coordinate for selfie camera
            }

            setAnchors({
              ...newAnchors,
              originX: finalOriginX,
              originY: newAnchors.originY * scaleY,
              shoulderWidth: newAnchors.shoulderWidth * scaleX,
              torsoHeight: newAnchors.torsoHeight * scaleY,
            });
          } else {
             setAnchors(null);
          }
        }
        tf.dispose(imageTensor);
      }
      rafId.current = requestAnimationFrame(loop);
    };
    loop();
  };

  if (hasPermission === null) {
    return <View style={styles.container}><Text style={styles.text}>Requesting permissions...</Text></View>;
  }
  if (hasPermission === false) {
    return <View style={styles.container}><Text style={styles.text}>No access to camera</Text></View>;
  }
  if (!engineReady) {
    return <View style={styles.container}><Text style={styles.text}>Loading AI Engine...</Text></View>;
  }

  const selectedItem = catalog.find(item => item.id === selectedItemId);

  return (
    <View style={styles.container}>
      <ViewShot 
        ref={viewShotRef} 
        style={{ position: 'absolute', top: cameraTop, width: cameraWidth, height: cameraHeight, zIndex: 1 }}
        options={{ format: 'jpg', quality: 0.9 }}
      >
        <TensorCamera
          style={StyleSheet.absoluteFillObject}
          facing={cameraFacing}
          cameraTextureHeight={1920}
          cameraTextureWidth={1080}
          resizeHeight={480}
          resizeWidth={360}
          resizeDepth={3}
          onReady={handleCameraStream}
          autorender={true}
        />
        
        {anchors && selectedItem && (
          <ClothingOverlay 
            imageSource={typeof selectedItem.image_uri === 'string' ? { uri: selectedItem.image_uri } : selectedItem.image_uri} 
            anchors={anchors} 
          />
        )}
      </ViewShot>

      {/* UI Overlay */}
      <View style={styles.uiOverlay}>
        <View style={styles.header}>
          <Text style={styles.title}>VirtualFit</Text>
          <View style={styles.headerButtons}>
            <TouchableOpacity style={styles.flipButton} onPress={() => setCameraFacing(prev => prev === 'front' ? 'back' : 'front')}>
              <Text style={styles.flipText}>🔄 Flip Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.wardrobeButton} onPress={() => router.push('/wardrobe')}>
              <Text style={styles.flipText}>👕 Wardrobe</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        <Text style={styles.instructionText}>Step back until your shoulders are visible!</Text>
        
        {/* Snapshot Button */}
        <TouchableOpacity 
          style={styles.snapshotButton}
          onPress={captureAndShare}
        >
          <Text style={styles.snapshotText}>📸 Capture & Share</Text>
        </TouchableOpacity>

        {/* Catalog Slider */}
        <View style={styles.catalogContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {catalog.map(item => {
              // Handle require() assets vs uri strings
              const imageSource = typeof item.image_uri === 'string' ? { uri: item.image_uri } : item.image_uri;
              return (
                <TouchableOpacity 
                  key={item.id} 
                  style={[styles.catalogItem, selectedItemId === item.id && styles.selectedItem]}
                  onPress={() => setSelectedItemId(item.id)}
                >
                  <Image source={imageSource} style={styles.thumbnail} />
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center'
  },
  header: {
    alignItems: 'center',
    gap: 10,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  flipButton: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#fff',
  },
  wardrobeButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#fff',
  },
  flipText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  instructionText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    alignSelf: 'center',
    marginBottom: 20,
  },
  uiOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 40,
    zIndex: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
  snapshotButton: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.3)',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#fff',
  },
  snapshotText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  catalogContainer: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderRadius: 20,
    marginHorizontal: 10,
  },
  catalogItem: {
    width: 80,
    height: 80,
    marginHorizontal: 10,
    borderRadius: 15,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: '#fff',
  },
  selectedItem: {
    borderColor: '#4CAF50',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  }
});

export default FittingRoomScreen;
