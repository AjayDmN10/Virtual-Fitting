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
  if (!keypoints) return { top: null, bottom: null };
  
  const getKp = (name) => {
    const kp = keypoints.find((k) => k.name === name);
    return kp && kp.score > 0.4 ? kp : null;
  };

  const leftShoulder = getKp('left_shoulder');
  const rightShoulder = getKp('right_shoulder');
  const leftHip = getKp('left_hip');
  const rightHip = getKp('right_hip');

  let top = null;
  let bottom = null;

  if (leftShoulder && rightShoulder) {
    const dx = rightShoulder.x - leftShoulder.x;
    const dy = rightShoulder.y - leftShoulder.y;
    const shoulderWidth = Math.sqrt(dx * dx + dy * dy);

    const originX = (leftShoulder.x + rightShoulder.x) / 2;
    const originY = (leftShoulder.y + rightShoulder.y) / 2;
    
    let p1 = leftShoulder;
    let p2 = rightShoulder;
    if (p1.x > p2.x) { p1 = rightShoulder; p2 = leftShoulder; }
    const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

    top = { originX, originY, shoulderWidth, angle };
  }

  if (leftHip && rightHip) {
    const dx = rightHip.x - leftHip.x;
    const dy = rightHip.y - leftHip.y;
    const hipWidth = Math.sqrt(dx * dx + dy * dy);

    const originX = (leftHip.x + rightHip.x) / 2;
    const originY = (leftHip.y + rightHip.y) / 2;
    
    let p1 = leftHip;
    let p2 = rightHip;
    if (p1.x > p2.x) { p1 = rightHip; p2 = leftHip; }
    const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

    bottom = { originX, originY, hipWidth, angle };
  }

  return { top, bottom };
};
