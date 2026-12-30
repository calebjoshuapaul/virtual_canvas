import RealtimeKitClient, {
	type RTKParticipant,
	type RTKStoreData,
} from "@cloudflare/realtimekit";

export type Participant = RTKParticipant;

async function post(path: string) {
	const response = await fetch(`${process.env.NEXT_PUBLIC_ROOMS_URL}${path}`, {
		method: "POST",
	});
	const text = await response.text();
	if (!response.ok) {
		throw new Error(text || `Room service responded with ${response.status}.`);
	}
	return text;
}

export function create() {
	return post("/rooms");
}

export async function join({
	id,
	camera,
	onLines,
	onClear,
	onParticipants,
	onClosed,
}: {
	id: string;
	camera: MediaStreamTrack;
	onLines: (lines: number[][]) => void;
	onClear: () => void;
	onParticipants: (participants: Participant[]) => void;
	onClosed: () => void;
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
	meeting.self.on("roomLeft", onClosed);
	await meeting.self.enableVideo(camera);
	updateParticipants();

	// Each user's place in the joining order. Users who join at the same moment
	// store the same place, so ties are broken by id.
	const self = meeting.self.id;
	const places = await meeting.stores.create("places");
	await places.set(self, Object.keys(places.getAll()).length);

	// The store keeps every line for the session, so late joiners get the full drawing.
	const store = await meeting.stores.create("lines");
	// The SDK also applies its limit of 5 calls per second to deletes it receives,
	// which would drop most of a clear. Our own writes are batched below.
	store.updateRateLimits(Infinity, 1);
	let pending: number[][] = [];
	const redraw = () => {
		pending = [];
		onClear();
		Object.values(store.getAll()).forEach((lines) => onLines(lines));
	};
	redraw();

	// A clear arrives as one update without lines per deleted key, so redraw once
	// after the last one. That keeps lines someone else drew during the clear.
	let scheduledRedraw = 0;
	store.subscribe("*", (update: RTKStoreData) => {
		for (const lines of Object.values(update)) {
			if (lines) {
				onLines(lines);
			} else {
				cancelAnimationFrame(scheduledRedraw);
				scheduledRedraw = requestAnimationFrame(redraw);
			}
		}
	});

	// RealtimeKit allows 5 store writes per second, so lines are sent in batches.
	const flush = setInterval(() => {
		if (pending.length === 0) return;
		store.set(crypto.randomUUID(), pending);
		pending = [];
	}, 300);

	return {
		userNumber() {
			const place = places.get(self);
			return Object.entries(places.getAll()).filter(
				([id, other]) => other < place || (other === place && id < self)
			).length;
		},
		share(line: number[]) {
			pending.push(line);
		},
		async clear() {
			await store.bulkDelete(
				Object.keys(store.getAll()).map((key) => ({ key }))
			);
			redraw();
		},
		leave() {
			cancelAnimationFrame(scheduledRedraw);
			clearInterval(flush);
			return meeting.leave();
		},
	};
}
