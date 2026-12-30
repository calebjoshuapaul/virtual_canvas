import { MAX_ROOM_MINUTES } from "./limits";

// Written by hand because Cloudflare publishes no types for this API.
export interface Session {
	associated_id: string;
	started_at: string;
	live_participants: number;
	total_participants: number;
}

async function request(env: Env, path: string, init?: RequestInit) {
	const response = await fetch(
		`https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/realtime/kit/${env.RTK_APP_ID}${path}`,
		{
			...init,
			headers: {
				Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`,
				"Content-Type": "application/json",
			},
		}
	);
	if (!response.ok) throw new Error(`${path} responded ${response.status}`);
	const { data } = await response.json();
	return data;
}

export async function create(env: Env) {
	const { id } = await request(env, "/meetings", {
		method: "POST",
		body: JSON.stringify({ title: "Virtual Canvas" }),
	});
	return `${id}`;
}

export async function isOpen(env: Env, id: string) {
	const { status } = await request(env, `/meetings/${id}`);
	return status === "ACTIVE";
}

// Removes everyone and stops anyone from joining again.
export function close(env: Env, id: string) {
	return request(env, `/meetings/${id}`, {
		method: "PATCH",
		body: JSON.stringify({ status: "INACTIVE" }),
	});
}

export async function addParticipant(env: Env, id: string) {
	const expiry = new Date(Date.now() + MAX_ROOM_MINUTES * 60_000);
	const { token } = await request(env, `/meetings/${id}/participants`, {
		method: "POST",
		body: JSON.stringify({
			custom_participant_id: crypto.randomUUID(),
			preset_name: env.RTK_PRESET,
			// Tokens can't be collected now and used later.
			token: { expires_on: expiry.toISOString() },
		}),
	});
	return `${token}`;
}

export async function liveSessions(env: Env) {
	const { sessions }: { sessions: Session[] } = await request(
		env,
		"/sessions?status=LIVE&per_page=100"
	);
	return sessions;
}

export async function endedMinutes(env: Env, from: Date, to: Date) {
	const start = from.toISOString().slice(0, 10);
	const end = to.toISOString().slice(0, 10);
	const { session_stats } = await request(
		env,
		`/analytics/daywise?start_date=${start}&end_date=${end}`
	);
	return Number(session_stats.sessions_minutes_consumed);
}
