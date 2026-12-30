import RealtimeKitClient, {
	type RTKParticipant,
	type RTKStoreData,
} from "@cloudflare/realtimekit";

export type Participant = RTKParticipant;

async function post(path: string) {
	const response = await fetch(`${process.env.NEXT_PUBLIC_ROOMS_URL}${path}`, {
		method: "POST",
	});
	if (!response.ok) {
		throw new Error(`Room service responded with ${response.status}.`);
	}
	return response.text();
}

export function create() {
	return post("/rooms");
}

export async function join({
	id,
	camera,
	onLines,
	onParticipants,
}: {
	id: string;
	camera: MediaStreamTrack;
	onLines: (lines: number[][]) => void;
	onParticipants: (participants: Participant[]) => void;
}) {
	const authToken = await post(`/rooms/${id}/participants`);
	const meeting = await RealtimeKitClient.init({
		authToken,
		defaults: { audio: false, video: false },
	});

	const { joined } = meeting.participants;
	const updateParticipants = () => onParticipants(joined.toArray());
	joined.on("participantJoined", updateParticipants);
	joined.on("participantLeft", updateParticipants);

	await meeting.join();
	await meeting.self.enableVideo(camera);
	updateParticipants();

	// The store keeps every line for the session, so late joiners get the full drawing.
	const store = await meeting.stores.create("lines");
	store.subscribe("*", (update: RTKStoreData) =>
		Object.values(update).forEach((lines) => onLines(lines))
	);
	Object.values(store.getAll()).forEach((lines) => onLines(lines));

	// RealtimeKit allows 5 store writes per second, so lines are sent in batches.
	let pending: number[][] = [];
	const flush = setInterval(() => {
		if (pending.length === 0) return;
		store.set(crypto.randomUUID(), pending);
		pending = [];
	}, 300);

	return {
		share(line: number[]) {
			pending.push(line);
		},
		leave() {
			clearInterval(flush);
			return meeting.leave();
		},
	};
}
