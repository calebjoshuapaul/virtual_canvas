# Virtual Canvas

Draw in the air with your index finger, together with anyone who has the link.

[Live site](https://calebjoshuapaul.github.io/virtual_canvas/)

## How it works

- **Create room** makes a room and puts its id in the URL (`?room=<id>`). Anyone who opens that URL joins the same canvas.
- Point with only your right index finger, in any direction, to draw. MediaPipe tracks the hand in the browser.
- Everyone in a room draws in a different color.
- Hold the index and middle fingers of either hand together for a second to clear the canvas for everyone in the room.
- Everyone's camera is shown below the canvas. There is no audio.
- The drawing lasts as long as the room's session; it is not saved after everyone leaves.

## Structure

- `app/` – the page, hand tracking (`hand.ts`) and drawing (`line.ts`).
- `rtk/` – everything Cloudflare RealtimeKit. The app only uses `create`, `join` and `ParticipantVideo`.
- `rtk/worker/` – a small Cloudflare Worker that creates rooms and join tokens, so the API token never reaches the browser.

## Run locally

1. Create a RealtimeKit app in the Cloudflare dashboard, and an API token with the **Realtime** permission.
2. Copy `rtk/worker/.dev.vars.example` to `rtk/worker/.dev.vars` and fill it in.
3. Check that `RTK_PRESET` in `rtk/worker/wrangler.jsonc` matches a preset in that app.
4. Start both, each in its own terminal:

   ```sh
   npm install
   npm run dev:rooms
   npm run dev
   ```

## Limits

The Worker keeps usage within the 10,000 participant minutes a month that Cloudflare includes. The numbers are at the top of `rtk/worker/limits.ts`:

- 9,000 minutes over the last 31 days. After that nobody can create or join a room, and open rooms are closed.
- 30 minutes per room.
- 6 people per room.

## Deploy

The site deploys to GitHub Pages on every push to `main`. The Worker is deployed separately, and has to be live first:

```sh
npx wrangler login
npm run deploy:rooms
```

This also uploads the values in `rtk/worker/.dev.vars` as the Worker's secrets.

Then set the repository variable `NEXT_PUBLIC_ROOMS_URL` to the Worker's URL, without a trailing slash.
