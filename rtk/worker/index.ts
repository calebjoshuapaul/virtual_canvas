import { closeRoomsOverLimit, refusal } from "./limits";
import * as meetings from "./meetings";

async function createRoom(env: Env) {
	const reason = await refusal(env);
	if (reason) return new Response(reason, { status: 429 });
	return new Response(await meetings.create(env));
}

async function joinRoom(env: Env, id: string) {
	const reason = await refusal(env, id);
	if (reason) return new Response(reason, { status: 429 });
	return new Response(await meetings.addParticipant(env, id));
}

async function route(request: Request, env: Env) {
	if (request.method !== "POST") return new Response(null, { status: 405 });

	const { pathname } = new URL(request.url);
	if (pathname === "/rooms") return createRoom(env);

	const participants = pathname.match(/^\/rooms\/([\w-]+)\/participants$/);
	if (participants) return joinRoom(env, participants[1]);

	return new Response(null, { status: 404 });
}

const worker = {
	async fetch(request: Request, env: Env) {
		if (request.headers.get("Origin") !== env.ALLOWED_ORIGIN) {
			return new Response(null, { status: 403 });
		}
		// Without a usage figure nobody gets in, so a failed check can't cost money.
		const response = await route(request, env).catch((error) => {
			console.error(error);
			return new Response("Rooms are unavailable right now.", { status: 502 });
		});
		response.headers.set("Access-Control-Allow-Origin", env.ALLOWED_ORIGIN);
		return response;
	},
	scheduled(_controller: unknown, env: Env) {
		return closeRoomsOverLimit(env);
	},
};

export default worker;
