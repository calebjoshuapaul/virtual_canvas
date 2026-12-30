import {
	DrawingUtils,
	FilesetResolver,
	HandLandmarker,
	type HandLandmarkerResult,
	type Landmark,
} from "@mediapipe/tasks-vision";

// Positions in MediaPipe's list of 21 hand landmarks.
const WRIST = 0;
const INDEX = { knuckle: 5, joint: 6, tip: 8 };
const MIDDLE = { knuckle: 9, joint: 10, tip: 12 };
const RING = { knuckle: 13, joint: 14, tip: 16 };
const PINKY = { knuckle: 17, joint: 18, tip: 20 };

export async function load() {
	let basePath = "";
	if (process.env.NODE_ENV === "production") basePath = "/virtual_canvas";

	const vision = await FilesetResolver.forVisionTasks(`${basePath}/wasm`);
	return HandLandmarker.createFromOptions(vision, {
		baseOptions: {
			modelAssetPath:
				"https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
			delegate: "CPU",
		},
		numHands: 2,
		runningMode: "VIDEO",
	});
}

function distance(a: Landmark, b: Landmark) {
	return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function isExtended(hand: Landmark[], finger: typeof INDEX) {
	return (
		distance(hand[finger.tip], hand[WRIST]) >
		distance(hand[finger.joint], hand[WRIST])
	);
}

// The right hand's index fingertip, when that is its only finger extended.
export function pointingFingertip({
	landmarks,
	worldLandmarks,
	handedness,
}: HandLandmarkerResult) {
	const right = handedness.findIndex(
		([category]) => category.categoryName === "Right"
	);
	if (right === -1) return;
	const hand = worldLandmarks[right];

	if (!isExtended(hand, INDEX)) return;
	if (isExtended(hand, MIDDLE)) return;
	if (isExtended(hand, RING)) return;
	if (isExtended(hand, PINKY)) return;
	return landmarks[right][INDEX.tip];
}

// Index and middle finger held together, with the other two folded.
function hasTwoFingersTogether(hand: Landmark[]) {
	// Compared with the knuckles, so it works for any hand size.
	const tipGap = distance(hand[INDEX.tip], hand[MIDDLE.tip]);
	const knuckleGap = distance(hand[INDEX.knuckle], hand[MIDDLE.knuckle]);
	return (
		isExtended(hand, INDEX) &&
		isExtended(hand, MIDDLE) &&
		!isExtended(hand, RING) &&
		!isExtended(hand, PINKY) &&
		tipGap < knuckleGap * 1.2
	);
}

export function isShowingTwoFingers({ worldLandmarks }: HandLandmarkerResult) {
	return worldLandmarks.some(hasTwoFingersTogether);
}

export function drawSkeleton(
	ctx: CanvasRenderingContext2D,
	{ landmarks }: HandLandmarkerResult
) {
	const drawingUtils = new DrawingUtils(ctx);
	ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

	for (const hand of landmarks) {
		drawingUtils.drawConnectors(hand, HandLandmarker.HAND_CONNECTIONS, {
			color: "#00FF00",
			lineWidth: 4,
		});
		drawingUtils.drawLandmarks(hand, {
			color: "#FF0000",
			lineWidth: 1,
			radius: 4,
		});
	}
}
