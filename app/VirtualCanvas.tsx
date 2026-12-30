"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { create } from "@/rtk/room";
import Room from "./Room";

export default function VirtualCanvas() {
	const router = useRouter();
	const roomId = useSearchParams().get("room");
	const [error, setError] = useState("");

	if (roomId) return <Room key={roomId} id={roomId} />;

	return (
		<>
			<button
				type="button"
				onClick={() =>
					create()
						.then((id) => router.push(`?room=${id}`))
						.catch((error) => setError(error.message))
				}
				className="rounded bg-blue-600 px-4 py-2 text-white"
			>
				Create room
			</button>
			<p>{error}</p>
		</>
	);
}
