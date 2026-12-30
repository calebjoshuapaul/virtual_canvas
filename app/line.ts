// A line is [fromX, fromY, toX, toY, user]. Positions are between 0 and 1 so they
// fit any canvas size. The user is a number that decides the color.

export function draw(
	ctx: CanvasRenderingContext2D,
	[fromX, fromY, toX, toY, user]: number[]
) {
	const { width, height } = ctx.canvas;
	ctx.lineWidth = 6;
	ctx.lineCap = "round";
	// Steps of 137.5 degrees keep the hues of any number of users apart.
	ctx.strokeStyle = `hsl(${(204 + user * 137.5) % 360} 85% 45%)`;
	ctx.beginPath();
	ctx.moveTo(fromX * width, fromY * height);
	ctx.lineTo(toX * width, toY * height);
	ctx.stroke();
}

// A long line means the finger was lifted and moved, or tracking jumped.
export function isJump([fromX, fromY, toX, toY]: number[]) {
	return Math.abs(toX - fromX) > 0.05 || Math.abs(toY - fromY) > 0.1;
}
