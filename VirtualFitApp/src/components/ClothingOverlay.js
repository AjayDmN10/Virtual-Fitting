import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

const ClothingOverlay = ({ imageSource, anchors }) => {
  if (!anchors || !imageSource) {
    return null;
  }

  // For cleanly cropped images (from the backend), we only need a small multiplier to cover the shoulders
  const width = anchors.shoulderWidth * 1.6; 
  // T-shirt images are roughly square, so keep height proportional to width
  const height = width * 1.15; 

  const left = anchors.originX - width / 2;
  // Shift up slightly so the collar rests on the neck (anchors.originY is roughly chest center)
  const top = anchors.originY - height * 0.25;  

  const angleDeg = anchors.angle * (180 / Math.PI);

  return (
    <View 
      style={[
        styles.overlayContainer, 
        { 
          left: left, 
          top: top, 
          width: width, 
          height: height,
          transform: [{ rotate: `${angleDeg}deg` }]
        }
      ]}
      pointerEvents="none"
    >
      <Image 
        source={imageSource} 
        style={styles.clothingImage} 
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  overlayContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  clothingImage: {
    width: '100%',
    height: '100%',
  }
});

export default ClothingOverlay;
