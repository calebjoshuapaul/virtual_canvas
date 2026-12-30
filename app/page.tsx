import Link from "next/link";
import { Suspense } from "react";
import VirtualCanvas from "./VirtualCanvas";

export default function Home() {
	return (
		<main className="mx-auto flex min-h-screen max-w-5xl flex-col items-start gap-4 p-6 font-mono text-sm">
			<h1 className="text-4xl">
				<Link href="/">Virtual Canvas</Link>
			</h1>
			<Suspense>
				<VirtualCanvas />
			</Suspense>
		</main>
	);
}
