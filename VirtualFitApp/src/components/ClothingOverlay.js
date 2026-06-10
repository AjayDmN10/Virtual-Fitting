import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

const ClothingOverlay = ({ imageSource, anchors, type = 'top' }) => {
  if (!anchors || !imageSource) {
    return null;
  }

  let width, height, left, top;

  if (type === 'top') {
    width = anchors.shoulderWidth * 2.4; 
    height = width * 1.2; 
    left = anchors.originX - width / 2;
    top = anchors.originY - height * 0.15;  
  } else {
    width = anchors.hipWidth * 4.0; 
    height = width * 1.4; 
    left = anchors.originX - width / 2;
    top = anchors.originY - height * 0.1; // Keep waistband aligned with hips
  }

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
