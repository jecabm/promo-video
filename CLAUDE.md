# Remotion Video Project

This is a remotion based video app that uses React to render videos.

Full remotion docs: https://www.remotion.dev/docs/

## Project structure

Root: `src/Root.tsx` — defines `<Composition>` entries (id, component, durationInFrames, fps, width, height).
Default: 30fps, 1920×1080, id "MyComp".

Use `useCurrentFrame()` inside components to get the current frame (starts at 0).

## Component Rules

- Video: `<OffthreadVideo>` (props: startFrom, endAt, volume 0–1)
- Static image: `<Img>`
- Animated GIF: `<Gif>` from `@remotion/gif`
- Audio: `<Audio>` (props: startFrom, endAt, volume 0–1)
- Public assets: `staticFile('name.mp3')` from remotion
- Layering: `<AbsoluteFill>`
- Delayed element: `<Sequence from={n} durationInFrames={n}>`
  - Child `useCurrentFrame()` resets to 0 at sequence start
- Sequential elements: `<Series>` / `<Series.Sequence durationInFrames offset>`
- Transitions: `<TransitionSeries>` from `@remotion/transitions`

## Animation

```tsx
// interpolate
const v = interpolate(frame, [0, 30], [0, 1], {
  extrapolateLeft: 'clamp', extrapolateRight: 'clamp'
});

// spring
const v = spring({ fps, frame, config: { damping: 200 } });

// randomness — NEVER Math.random()
const v = random('seed');

// composition dimensions
const { fps, durationInFrames, height, width } = useVideoConfig();
```

## Remotion vs Normal React

Remotion components are **frame-driven, deterministic, no interactivity**:
- No onClick/onHover/useState for interactivity
- No useEffect for side effects
- Animations = frame math, not timers
- No Math.random() — use `random('seed')` instead
