import type { Participant } from "./room";

export default function ParticipantVideo({
	participant,
}: {
	participant: Participant;
}) {
	return (
		<video
			ref={(video) => {
				// The SDK releases the element itself when the participant leaves.
				if (video) participant.registerVideoElement(video);
			}}
			autoPlay
			muted
			playsInline
			className="aspect-video w-48 scale-x-[-1] rounded bg-gray-200 object-cover"
		/>
	);
}
