import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Image, Dimensions, Animated } from 'react-native';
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
  const [anchors, setAnchors] = useState({ top: null, bottom: null });
  const [selectedTopId, setSelectedTopId] = useState(null);
  const [selectedBottomId, setSelectedBottomId] = useState(null);
  const [activeTab, setActiveTab] = useState('top');
  const [cameraFacing, setCameraFacing] = useState('front');
  const [catalog, setCatalog] = useState([]);
  const [zoomLevel, setZoomLevel] = useState(0);
  
  // Animation state for sliding catalog
  const [isCatalogVisible, setIsCatalogVisible] = useState(false);
  const catalogAnimY = useRef(new Animated.Value(400)).current;

  const toggleCatalog = () => {
    const toValue = isCatalogVisible ? 400 : 0;
    Animated.spring(catalogAnimY, {
      toValue,
      useNativeDriver: true,
      friction: 8,
      tension: 50,
    }).start();
    setIsCatalogVisible(!isCatalogVisible);
  };

  useFocusEffect(
    useCallback(() => {
      // Load catalog from DB whenever the screen is focused
      const items = getWardrobeItems();
      setCatalog(items);
      const tops = items.filter(i => i.type === 'top');
      const bottoms = items.filter(i => i.type === 'bottom');
      if (tops.length > 0 && !selectedTopId) setSelectedTopId(tops[0].id);
      if (bottoms.length > 0 && !selectedBottomId) setSelectedBottomId(bottoms[0].id);
    }, [selectedTopId, selectedBottomId])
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
            const camWidth = imageTensor.shape[1];
            const camHeight = imageTensor.shape[0];
            const scaleX = cameraWidth / camWidth;
            const scaleY = cameraHeight / camHeight;

            let topAnchors = null;
            let bottomAnchors = null;

            if (newAnchors.top) {
              let finalOriginX = newAnchors.top.originX * scaleX;
              if (cameraFacing === 'front') finalOriginX = cameraWidth - finalOriginX;
              topAnchors = {
                ...newAnchors.top,
                originX: finalOriginX,
                originY: newAnchors.top.originY * scaleY,
                shoulderWidth: newAnchors.top.shoulderWidth * scaleX,
              };
            }

            if (newAnchors.bottom) {
              let finalOriginX = newAnchors.bottom.originX * scaleX;
              if (cameraFacing === 'front') finalOriginX = cameraWidth - finalOriginX;
              bottomAnchors = {
                ...newAnchors.bottom,
                originX: finalOriginX,
                originY: newAnchors.bottom.originY * scaleY,
                hipWidth: newAnchors.bottom.hipWidth * scaleX,
              };
            }

            setAnchors({ top: topAnchors, bottom: bottomAnchors });
          } else {
             setAnchors({ top: null, bottom: null });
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

  const selectedTop = catalog.find(item => item.id === selectedTopId);
  const selectedBottom = catalog.find(item => item.id === selectedBottomId);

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
          zoom={zoomLevel}
          cameraTextureHeight={1920}
          cameraTextureWidth={1080}
          resizeHeight={640}
          resizeWidth={360}
          resizeDepth={3}
          onReady={handleCameraStream}
          autorender={true}
        />
        
        {anchors?.top && selectedTop && (
          <ClothingOverlay 
            imageSource={typeof selectedTop.image_uri === 'string' ? { uri: selectedTop.image_uri } : selectedTop.image_uri} 
            anchors={anchors.top} 
            type="top"
          />
        )}
        {anchors?.bottom && selectedBottom && (
          <ClothingOverlay 
            imageSource={typeof selectedBottom.image_uri === 'string' ? { uri: selectedBottom.image_uri } : selectedBottom.image_uri} 
            anchors={anchors.bottom} 
            type="bottom"
          />
        )}
      </ViewShot>

      {/* UI Overlay */}
      <View style={styles.uiOverlay}>
        <View style={styles.headerRow}>
          <Text style={styles.brandTitle}>VirtualFit</Text>
        </View>
        
        <View style={styles.bottomControlsArea}>
          {/* Animated Catalog Slider */}
          <Animated.View style={[styles.catalogWrapper, { transform: [{ translateY: catalogAnimY }] }]}>
            <BlurView intensity={70} tint="dark" style={styles.catalogContainer}>
              <View style={styles.tabRow}>
                <TouchableOpacity onPress={() => setActiveTab('top')} style={styles.tabBtn}>
                  <Text style={activeTab === 'top' ? styles.activeTabTxt : styles.tabTxt}>Tops</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setActiveTab('bottom')} style={styles.tabBtn}>
                  <Text style={activeTab === 'bottom' ? styles.activeTabTxt : styles.tabTxt}>Bottoms</Text>
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {catalog.filter(i => i.type === activeTab).map(item => {
                const imageSource = typeof item.image_uri === 'string' ? { uri: item.image_uri } : item.image_uri;
                const isSelected = activeTab === 'top' ? selectedTopId === item.id : selectedBottomId === item.id;
                return (
                  <TouchableOpacity 
                    key={item.id} 
                    style={[styles.catalogItem, isSelected && styles.selectedItem]}
                    onPress={() => {
                      if (activeTab === 'top') setSelectedTopId(item.id);
                      else setSelectedBottomId(item.id);
                    }}
                  >
                    <Image source={imageSource} style={styles.thumbnail} />
                  </TouchableOpacity>
                )
              })}
              </ScrollView>
            </BlurView>
          </Animated.View>

          {/* Snap Controls Row */}
          <View style={styles.snapRow}>
            {/* Closet Toggle Button */}
            <TouchableOpacity onPress={toggleCatalog} style={styles.iconButton}>
              <BlurView intensity={70} tint="dark" style={styles.iconBlur}>
                <Image source={require('../../assets/icons/wardrobe.png')} style={{width: 26, height: 26, tintColor: '#fff'}} resizeMode="contain" />
              </BlurView>
            </TouchableOpacity>

            {/* Huge Circular Shutter */}
            <TouchableOpacity onPress={captureAndShare} style={{justifyContent: 'center', alignItems: 'center'}}>
              <Image source={require('../../assets/icons/shutter.png')} style={{width: 80, height: 80, tintColor: '#fff'}} resizeMode="contain" />
            </TouchableOpacity>

            {/* Flip Camera Icon */}
            <TouchableOpacity onPress={() => setCameraFacing(prev => prev === 'front' ? 'back' : 'front')} style={styles.iconButton}>
              <BlurView intensity={70} tint="dark" style={styles.iconBlur}>
                <Image source={require('../../assets/icons/flip.png')} style={{width: 26, height: 26, tintColor: '#fff'}} resizeMode="contain" />
              </BlurView>
            </TouchableOpacity>
          </View>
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
  headerRow: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandTitle: {
    fontFamily: 'ArchivoBlack',
    fontSize: 28,
    color: '#fff',
    textShadowColor: 'rgba(255, 42, 84, 0.8)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  uiOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 90, // Avoid bottom tab bar
    zIndex: 20,
  },
  zoomControls: {
    position: 'absolute',
    right: 20,
    top: '40%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 30,
    padding: 5,
    gap: 10,
  },
  zoomBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  zoomBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  zoomTxt: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  zoomTxtActive: {
    color: '#FFD700',
  },
  bottomControlsArea: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  catalogWrapper: {
    width: '100%',
    position: 'absolute',
    bottom: 90, // sit right above the snap controls
  },
  catalogContainer: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 25,
    marginHorizontal: 15,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  tabRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingBottom: 5,
  },
  tabBtn: {
    paddingHorizontal: 20,
  },
  tabTxt: {
    fontFamily: 'ArchivoBlack',
    color: '#A0A0A0',
    fontSize: 16,
  },
  activeTabTxt: {
    fontFamily: 'ArchivoBlack',
    color: '#FF2A54',
    fontSize: 16,
  },
  snapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    width: '100%',
    paddingHorizontal: 30,
  },
  iconButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    overflow: 'hidden',
  },
  iconBlur: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterRing: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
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
