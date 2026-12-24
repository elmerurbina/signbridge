import { FilesetResolver, HandLandmarker, type NormalizedLandmark } from "@mediapipe/tasks-vision";

export type Landmarks = NormalizedLandmark[];

export async function createHandTracker(): Promise<HandLandmarker> {
  const fileset = await FilesetResolver.forVisionTasks(`${import.meta.env.BASE_URL}mediapipe/wasm`);
  const make = (delegate: "GPU" | "CPU") =>
    HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: `${import.meta.env.BASE_URL}mediapipe/hand_landmarker.task`, delegate },
      runningMode: "VIDEO",
      numHands: 1,
      // GPU scores run lower than CPU for the same frame; 0.5 works for both
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  // CPU (XNNPACK) was both faster and more reliable than WebGL in testing
  try {
    return await make("CPU");
  } catch {
    return await make("GPU");
  }
}

export const HAND_CONNECTIONS: [number, number][] = HandLandmarker.HAND_CONNECTIONS.map((c) => [c.start, c.end]);
