function createInMeetings(env: Env, path: string, body: object) {
	return fetch(
		`https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/realtime/kit/${env.RTK_APP_ID}/meetings${path}`,
		{
			method: "POST",
			headers: {
				Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify(body),
		}
	);
}

async function createRoom(env: Env) {
	const response = await createInMeetings(env, "", { title: "Virtual Canvas" });
	if (!response.ok) return new Response(null, { status: response.status });
	const { data } = await response.json();
	return new Response(data.id);
}

async function addParticipant(env: Env, roomId: string) {
	const response = await createInMeetings(env, `/${roomId}/participants`, {
		custom_participant_id: crypto.randomUUID(),
		preset_name: env.RTK_PRESET,
	});
	if (!response.ok) return new Response(null, { status: response.status });
	const { data } = await response.json();
	return new Response(data.token);
}

function route(request: Request, env: Env) {
	if (request.method !== "POST") return new Response(null, { status: 405 });

	const { pathname } = new URL(request.url);
	if (pathname === "/rooms") return createRoom(env);

	const participants = pathname.match(/^\/rooms\/([\w-]+)\/participants$/);
	if (participants) return addParticipant(env, participants[1]);

	return new Response(null, { status: 404 });
}

const worker = {
	async fetch(request: Request, env: Env) {
		if (request.headers.get("Origin") !== env.ALLOWED_ORIGIN) {
			return new Response(null, { status: 403 });
		}
		const response = await route(request, env);
		response.headers.set("Access-Control-Allow-Origin", env.ALLOWED_ORIGIN);
		return response;
	},
};

export default worker;
