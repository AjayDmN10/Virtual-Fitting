import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Image, Dimensions } from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import * as tf from '@tensorflow/tfjs';
import { cameraWithTensors } from '@tensorflow/tfjs-react-native';
import { initPoseEngine, detectKeypoints, getAnchorPoints } from '../engine/pose_engine';
import ClothingOverlay from '../components/ClothingOverlay';
import { getWardrobeItems } from '../db/database';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { BlurView } from 'expo-blur';

const TensorCamera = cameraWithTensors(CameraView);
const { width, height } = Dimensions.get('window');

const FittingRoomScreen = () => {
  const [hasPermission, setHasPermission] = useState(null);
  const [engineReady, setEngineReady] = useState(false);
  const [anchors, setAnchors] = useState(null);
  const [selectedItemId, setSelectedItemId] = useState('item1');
  const [cameraFacing, setCameraFacing] = useState('front');
  const [catalog, setCatalog] = useState([]);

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
            <TouchableOpacity onPress={() => setCameraFacing(prev => prev === 'front' ? 'back' : 'front')}>
              <BlurView intensity={60} tint="dark" style={styles.flipButton}>
                <Text style={styles.flipText}>🔄 Flip Camera</Text>
              </BlurView>
            </TouchableOpacity>
          </View>
        </View>
        
        <BlurView intensity={40} tint="dark" style={styles.instructionBubble}>
          <Text style={styles.instructionText}>Step back until your shoulders are visible!</Text>
        </BlurView>
        
        <View style={styles.bottomControls}>
          {/* Snapshot Button */}
          <TouchableOpacity onPress={captureAndShare} style={{ alignSelf: 'center', marginBottom: 15 }}>
            <BlurView intensity={70} tint="dark" style={styles.snapshotButton}>
              <Text style={styles.snapshotText}>📸 Capture & Share</Text>
            </BlurView>
          </TouchableOpacity>

          {/* Catalog Slider */}
          <BlurView intensity={60} tint="dark" style={styles.catalogContainer}>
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
          </BlurView>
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
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  flipText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  instructionBubble: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignSelf: 'center',
    marginBottom: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  instructionText: {
    color: '#FFD700',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  uiOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 100, // accommodate the bottom tab bar
    zIndex: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    textShadowColor: 'rgba(255, 42, 84, 0.8)', // Neon glow
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  bottomControls: {
    width: '100%',
  },
  snapshotButton: {
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 42, 84, 0.5)',
  },
  snapshotText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  catalogContainer: {
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderRadius: 25,
    marginHorizontal: 15,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  catalogItem: {
    width: 75,
    height: 75,
    marginHorizontal: 10,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  selectedItem: {
    borderColor: '#FF2A54',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  }
});

export default FittingRoomScreen;
