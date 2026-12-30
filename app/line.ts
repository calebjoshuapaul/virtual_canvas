// A line is [fromX, fromY, toX, toY], each between 0 and 1 so it fits any canvas size.

export function draw(
	ctx: CanvasRenderingContext2D,
	[fromX, fromY, toX, toY]: number[]
) {
	const { width, height } = ctx.canvas;
	ctx.lineWidth = 6;
	ctx.lineCap = "round";
	ctx.strokeStyle = "#5fbfff";
	ctx.beginPath();
	ctx.moveTo(fromX * width, fromY * height);
	ctx.lineTo(toX * width, toY * height);
	ctx.stroke();
}

// A long line means the finger was lifted and moved, or tracking jumped.
export function isJump([fromX, fromY, toX, toY]: number[]) {
	return Math.abs(toX - fromX) > 0.05 || Math.abs(toY - fromY) > 0.1;
}
