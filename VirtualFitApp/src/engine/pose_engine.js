import * as tf from '@tensorflow/tfjs';
import * as poseDetection from '@tensorflow-models/pose-detection';

let detector = null;

export const initPoseEngine = async () => {
  if (detector) return detector;
  await tf.ready();
  const model = poseDetection.SupportedModels.MoveNet;
  const detectorConfig = {
    modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
    enableSmoothing: true,
  };
  detector = await poseDetection.createDetector(model, detectorConfig);
  console.log("Pose Detector Initialized");
  return detector;
};

export const detectKeypoints = async (imageTensor) => {
  if (!detector) return null;
  try {
    const poses = await detector.estimatePoses(imageTensor);
    if (poses.length > 0) {
      return poses[0].keypoints;
    }
  } catch (error) {
    console.warn('Pose estimation error', error);
  }
  return null;
};

export const getAnchorPoints = (keypoints) => {
  if (!keypoints) return null;
  
  const getKp = (name) => {
    const kp = keypoints.find((k) => k.name === name);
    return kp && kp.score > 0.4 ? kp : null;
  };

  const leftShoulder = getKp('left_shoulder');
  const rightShoulder = getKp('right_shoulder');
  const leftHip = getKp('left_hip');
  const rightHip = getKp('right_hip');

  // Need at least shoulders
  if (!leftShoulder || !rightShoulder) {
    return null;
  }

  // Calculate torso width based on shoulders
  const dx = rightShoulder.x - leftShoulder.x;
  const dy = rightShoulder.y - leftShoulder.y;
  const shoulderWidth = Math.sqrt(dx * dx + dy * dy);

  // Approximate torso height if hips aren't visible
  let torsoHeight = shoulderWidth * 1.5; 
  if (leftHip && rightHip) {
    const mx = (leftShoulder.x + rightShoulder.x) / 2;
    const my = (leftShoulder.y + rightShoulder.y) / 2;
    const hx = (leftHip.x + rightHip.x) / 2;
    const hy = (leftHip.y + rightHip.y) / 2;
    torsoHeight = Math.sqrt(Math.pow(mx - hx, 2) + Math.pow(my - hy, 2));
  }

  // Placement origin is roughly between the shoulders, slightly lower
  const originX = (leftShoulder.x + rightShoulder.x) / 2;
  const originY = (leftShoulder.y + rightShoulder.y) / 2;
  
  // Angle for rotation
  let p1 = leftShoulder;
  let p2 = rightShoulder;
  if (p1.x > p2.x) {
    p1 = rightShoulder;
    p2 = leftShoulder;
  }
  const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

  return {
    leftShoulder,
    rightShoulder,
    originX,
    originY,
    shoulderWidth,
    torsoHeight,
    angle
  };
};
