import {
	DrawingUtils,
	FilesetResolver,
	GestureRecognizer,
	type GestureRecognizerResult,
} from "@mediapipe/tasks-vision";

const INDEX_FINGER_TIP = 8;

export async function load() {
	let basePath = "";
	if (process.env.NODE_ENV === "production") basePath = "/virtual_canvas";

	const vision = await FilesetResolver.forVisionTasks(`${basePath}/wasm`);
	return GestureRecognizer.createFromOptions(vision, {
		baseOptions: {
			modelAssetPath:
				"https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
			delegate: "CPU",
		},
		numHands: 2,
		runningMode: "VIDEO",
	});
}

export function pointingFingertip({
	gestures,
	landmarks,
}: GestureRecognizerResult) {
	if (gestures.length === 0) return;
	if (gestures[0][0].categoryName !== "Pointing_Up") return;
	return landmarks[0][INDEX_FINGER_TIP];
}

export function drawSkeleton(
	ctx: CanvasRenderingContext2D,
	{ landmarks }: GestureRecognizerResult
) {
	const drawingUtils = new DrawingUtils(ctx);
	ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

	for (const hand of landmarks) {
		drawingUtils.drawConnectors(hand, GestureRecognizer.HAND_CONNECTIONS, {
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
