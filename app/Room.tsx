"use client";

import { useEffect, useState } from "react";
import ParticipantVideo from "@/rtk/ParticipantVideo";
import { join, type Participant } from "@/rtk/room";
import * as hand from "./hand";
import * as line from "./line";

export default function Room({ id }: { id: string }) {
	const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
	const [video, setVideo] = useState<HTMLVideoElement | null>(null);
	const [skeleton, setSkeleton] = useState<HTMLCanvasElement | null>(null);
	const [participants, setParticipants] = useState<Participant[]>([]);
	const [status, setStatus] = useState("Loading...");

	// An effect is needed because the camera, hand tracking and room connection
	// live outside React and have to be released on unmount.
	useEffect(() => {
		const canvasCtx = canvas?.getContext("2d");
		const skeletonCtx = skeleton?.getContext("2d");
		if (!canvasCtx || !skeletonCtx || !video) return;

		let stopped = false;
		let frame = 0;

		const camera = navigator.mediaDevices.getUserMedia({
			video: { facingMode: "user" },
		});
		const tracker = hand.load();
		const connection = camera.then((stream) => {
			if (stopped) throw new Error("Left before joining.");
			video.srcObject = stream;
			return join({
				id,
				camera: stream.getVideoTracks()[0],
				onLines: (lines) => lines.forEach((shared) => line.draw(canvasCtx, shared)),
				onClear: () => {
					const { width, height } = canvasCtx.canvas;
					canvasCtx.clearRect(0, 0, width, height);
				},
				onParticipants: setParticipants,
				onClosed: () => {
					cancelAnimationFrame(frame);
					setParticipants([]);
					setStatus("This room has closed. Click the title to start a new one.");
				},
			});
		});

		Promise.all([tracker, connection])
			.then(([tracker, room]) => {
				if (stopped) return;
				setStatus(
					"Point with only your right index finger to draw. Hold your index and middle fingers together for a second to clear. Share this page's link to draw together."
				);

				let x = 0;
				let y = 0;
				let clearAt = 0;
				const track = () => {
					frame = requestAnimationFrame(track);
					if (video.readyState < video.HAVE_CURRENT_DATA) return;

					const now = performance.now();
					const result = tracker.detectForVideo(video, now);
					skeletonCtx.canvas.width = video.videoWidth;
					skeletonCtx.canvas.height = video.videoHeight;
					hand.drawSkeleton(skeletonCtx, result);

					if (hand.isShowingTwoFingers(result)) {
						if (clearAt === 0) clearAt = now + 1000;
						if (now < clearAt) return;
						room.clear();
						// Clear once per hold.
						clearAt = Infinity;
						return;
					}
					clearAt = 0;

					const tip = hand.pointingFingertip(result);
					if (!tip) return;
					const next = [x, y, tip.x, tip.y, room.userNumber()];
					x = tip.x;
					y = tip.y;
					if (line.isJump(next)) return;
					line.draw(canvasCtx, next);
					room.share(next);
				};
				track();
			})
			.catch((error) => {
				if (!stopped) setStatus(error.message);
			});

		return () => {
			stopped = true;
			cancelAnimationFrame(frame);
			const ignore = () => {};
			camera
				.then((stream) => stream.getTracks().forEach((track) => track.stop()))
				.catch(ignore);
			tracker.then((tracker) => tracker.close()).catch(ignore);
			connection.then((room) => room.leave()).catch(ignore);
		};
	}, [id, canvas, video, skeleton]);

	return (
		<>
			<p>{status}</p>
			<canvas
				ref={setCanvas}
				width={1280}
				height={720}
				className="w-full scale-x-[-1] rounded border-2 border-gray-100 bg-gray-50"
			/>
			<div className="flex flex-wrap gap-2">
				<div className="relative aspect-video w-48 scale-x-[-1] overflow-hidden rounded bg-gray-200">
					<video
						ref={setVideo}
						autoPlay
						muted
						playsInline
						className="h-full w-full object-cover"
					/>
					<canvas
						ref={setSkeleton}
						className="absolute inset-0 h-full w-full object-cover"
					/>
				</div>
				{participants.map((participant) => (
					<ParticipantVideo key={participant.id} participant={participant} />
				))}
			</div>
		</>
	);
}
