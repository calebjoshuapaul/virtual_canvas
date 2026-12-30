import * as meetings from "./meetings";

// Cloudflare includes 10,000 participant minutes a month and bills the rest.
const MAX_MINUTES = 9000;
const MAX_ROOM_USERS = 6;
export const MAX_ROOM_MINUTES = 30;

const DAY = 24 * 60 * 60_000;

function age(session: meetings.Session) {
	return (Date.now() - Date.parse(session.started_at)) / 60_000;
}

// Counts the last 31 days, so it holds whichever day the billing month starts.
async function isUsedUp(env: Env, live: meetings.Session[]) {
	const now = Date.now();
	const ended = await meetings.endedMinutes(
		env,
		new Date(now - 31 * DAY),
		// The end date itself is not included.
		new Date(now + DAY)
	);
	// Live sessions are not in that total yet, so assume everyone stayed throughout.
	const ongoing = live.reduce(
		(minutes, session) => minutes + session.total_participants * age(session),
		0
	);
	return ended + ongoing >= MAX_MINUTES;
}

// Returns why a user can't create or join a room, or undefined when they can.
export async function refusal(env: Env, roomId?: string) {
	const live = await meetings.liveSessions(env);
	if (await isUsedUp(env, live)) {
		return "The free drawing time for this month is used up. Please come back later.";
	}
	if (!roomId) return;

	if (!(await meetings.isOpen(env, roomId))) {
		return "This room has closed. Click the title to start a new one.";
	}
	const room = live.find((session) => session.associated_id === roomId);
	if (room && room.live_participants >= MAX_ROOM_USERS) {
		return "This room is full. Try again in a moment.";
	}
}

export async function closeRoomsOverLimit(env: Env) {
	const live = await meetings.liveSessions(env);
	const usedUp = await isUsedUp(env, live);
	const overLimit = live.filter(
		(session) =>
			usedUp ||
			age(session) >= MAX_ROOM_MINUTES ||
			// Someone who refreshes is counted twice for a few seconds, so only a
			// room far over the limit is closed.
			session.live_participants > MAX_ROOM_USERS * 2
	);
	// The free plan allows 50 requests per run; the rest are closed in the next one.
	await Promise.all(
		overLimit
			.slice(0, 40)
			.map((session) => meetings.close(env, session.associated_id))
	);
}
