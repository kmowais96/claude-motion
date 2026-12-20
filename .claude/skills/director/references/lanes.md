# The five lanes, in depth

Numbers are defaults to deviate from on purpose. Frame counts assume 30 fps. Code is plain JavaScript for a canvas page whose `render(t)` is a pure function of time; the same ideas map to Remotion (`interpolate`, `spring`, `useCurrentFrame`).

## 0. A clock, curves and a camera for every page

```js
// one clock: beat times come from direction.json, never typed into the drawing code.
// A file:// page cannot fetch(), so wrap the JSON once and load it with <script src="direction.js">:
//   node -e "const f=require('fs');f.writeFileSync('direction.js','window.D='+f.readFileSync('direction.json'))"
const D = window.D;
const beat = (act, i = 0) => D.beats.filter(b => b.act === act)[i];

// curves
const bezier = (x1, y1, x2, y2) => t => {           // CSS cubic-bezier, solved by bisection
  let a = 0, b = 1, x, m;
  for (let i = 0; i < 24; i++) { m = (a + b) / 2;
    x = 3*(1-m)*(1-m)*m*x1 + 3*(1-m)*m*m*x2 + m*m*m; x < t ? a = m : b = m; }
  return 3*(1-m)*(1-m)*m*y1 + 3*(1-m)*m*m*y2 + m*m*m;
};
const easeOut   = bezier(0.16, 1, 0.3, 1);      // arrivals, reveals
const easeIn    = bezier(0.6, 0, 0.9, 0.35);    // exits: leave fast, don't linger
const easeInOut = bezier(0.65, 0, 0.35, 1);     // moves between two states, camera moves
const backOut   = bezier(0.34, 1.56, 0.64, 1);  // a landing with ~5-8% overshoot
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, t0, t1, ease = easeOut) => ease(clamp((t - t0) / (t1 - t0)));

// damped spring, closed form: 0 -> 1 with settle. f in Hz, z = damping ratio
const spring = (t, f = 2.2, z = 0.45) => {
  if (t <= 0) return 0;
  const w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
};
// seeded noise so every render is identical
const rand = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
```

**Camera rig.** Draw the world through one camera, so pushes, drifts and parallax are one decision instead of many hand-tuned positions.

```js
function cam(t) {                    // a function of time, keyed from the beat sheet
  const push = prog(t, beat('hero').t - 2.5, beat('hero').t, easeInOut);
  return { x: 540 + 6 * Math.sin(t * 0.21), y: 960 + 4 * Math.sin(t * 0.17),
           zoom: 1 + 0.06 * push, rot: 0 };
}
function layer(ctx, c, depth, draw) {  // depth 0 = sky (barely moves), 1 = subject, 1.6 = foreground
  ctx.save();
  ctx.translate(540, 960);
  ctx.scale(1 + (c.zoom - 1) * depth, 1 + (c.zoom - 1) * depth);
  ctx.translate(-540 - (c.x - 540) * depth, -960 - (c.y - 960) * depth);
  draw(ctx);
  ctx.restore();
}
```

## 1. Movement

**Timing at 30 fps**

| Action | Frames | Seconds |
|---|---|---|
| tick, blink, small UI change | 4–6 | 0.13–0.2 |
| small object or word entering | 9–15 | 0.3–0.5 |
| large panel, card, object entering | 15–24 | 0.5–0.8 |
| exit | half to two thirds of its entrance | |
| anticipation before a big action | a third to a half of the action | |
| camera move | 60–150 | 2–5 |
| readable hold | 30+ (plus ~8 per word past three) | 1+ |

**Spacing tells weight.** Positions bunch up at both ends of an eased move and spread out in the middle. Check it on a 10 fps strip (`hook.jpg` is one): evenly spaced ghosts mean linear motion.

**Anticipation** (Thomas & Johnston). Before a dart, a jump or a reveal, move the opposite way first:

```js
// a dart of distance d starting at t0, lasting dur; wind-up takes the first 35%
function dart(t, t0, dur, d) {
  const k = (t - t0) / dur;
  if (k <= 0) return 0;
  if (k < 0.35) return -0.15 * d * easeInOut(k / 0.35);           // pull back 15%
  return -0.15 * d + 1.15 * d * backOut(clamp((k - 0.35) / 0.65)); // go, overshoot, settle
}
```

**Follow-through and overlapping action.** Parts do not stop together. Drive each trailing segment (tail, ribbon, scarf, flag, a lamp's flame, a hanging chain) from the lead's angle a few frames earlier, with amplitude growing toward the tip:

```js
const lead = t => 0.35 * Math.sin(2 * Math.PI * 1.1 * t);    // the body's swing
const seg = (t, i) => lead(t - i * 0.07) * (1 + 0.25 * i);   // segment i lags 2 frames per step
```

When the body stops on a mark, the tail keeps swinging and settles over about 0.4–0.6 s. Text lines and list items are overlapping action too: stagger them.

**Arcs.** Living things travel on curves, so move along a quadratic or cubic Bézier instead of a straight lerp, and point the heading along the path's tangent (fish, birds, paper planes, leaves). Machines may move straight.

**Squash and stretch.** Keep the area constant: `sx = 1 + s, sy = 1 / (1 + s)`, with `s` from speed and clamped to about 0.08 for objects (more for soft characters). Squash on impact, stretch along fast motion.

**Hierarchy.** One primary mover at a time at full amplitude, secondary motion at most 30% of it, background at most 10%. If two things move big at once, one of them waits.

**Idle life.** Nothing on screen is ever dead still, unless stillness is the point (the koi reel's flat grid is the one frozen stretch, because it shows the "safe" result).

- breathing scale `1 + 0.012 * sin(2π·0.3·t)`
- float `±4 px` at 0.2–0.3 Hz, with a different phase per object
- particles and dust drifting 4–12 px/s
- light flicker of ±3%, from two sines at unrelated rates (0.7 and 1.9 Hz)
- during a "moving hold", the subject still drifts 1–2%

**Velocity-driven smear.** Above a speed threshold, draw 3–5 ghosts at earlier positions with opacity 0.25, 0.12, 0.06. Derive speed from `pos(t) - pos(t - 1/30)` so it is true to the motion.

## 2. Light

**Choose the key before drawing.** Direction (for example "top right, 45°"), time of day and colour temperature. A warm key with cool shadows reads as day and hope; a cool key with warm practical lights (lamps, candles) reads as night. Every highlight, rim and shadow in every beat agrees with it.

**Value plan.** Background at 20–45% luminance, the subject at 60–85%, and the payoff word the brightest text. At the focal moment, the subject sits about a stop (2×) brighter than its surroundings. Shadows are tinted with the palette's deep colour (a deep teal such as #092d31, a deep brown), never pure black.

**Canvas recipe**

```js
// 1. the scene, drawn normally
// 2. darken the frame toward the edges and away from the key
ctx.globalCompositeOperation = 'multiply';
let g = ctx.createRadialGradient(kx, ky, 80, kx, ky, 1500);
g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, `rgba(20,40,45,${0.55 * dark})`);
ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
// 3. a pool of light on the focal point
ctx.globalCompositeOperation = 'screen';
g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 320);
g.addColorStop(0, `rgba(255,235,190,${0.35 * lit})`); g.addColorStop(1, 'rgba(255,235,190,0)');
ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
ctx.globalCompositeOperation = 'source-over';
```

- **Rays**: 3–6 long, thin triangles from the key, with a linear gradient at 4–8% opacity, swaying a degree or two. Dust motes are visible only inside the beam.
- **Contact shadow**: a blurred ellipse under each object (`ctx.filter = 'blur(12px)'` works in the capture browser), offset away from the key, opacity 0.25–0.45. The higher the object, the larger, lighter and softer its shadow. It is the cheapest way to give weight.
- **Rim light**: a 1–2 px bright edge on the side facing the key separates the subject from a dark ground.

**Light is a story variable.** Drive brightness from story state, not from time: `lit = 0.15` while the idea is absent, `1.0` when it lands. Tie the payoff word to the same variable (in the koi reel the word "light." is grey in the dark and turns gold in the frame the pond lights up). A lights-out of 0.8–1.5 s before a reveal makes the reveal.

**Colour.** About 60% dominant, 30% secondary, 10% accent. The accent is complementary to the dominant (teal against red-orange) and means one thing (the subject, the answer, the turn). Saturation follows emotion along the colour script.

**Atmosphere.** Vignette 15–30%, film grain 3–6% reseeded on twos, a low-contrast haze on the far plane for depth, bloom only on the hero light.

**Squint test.** Blur a frame by about 5% of its width. The brightest blob is where the eye goes: it should be the subject, the payoff word or a motivated source like a window. `scan.py` reports where it sits and how concentrated it is.

**Flicker.** A time-lapse of days or a strobe is a flash. Keep high-contrast flashes under 3 a second (the WCAG photosensitivity limit) and smear faster cycles into a soft pulse.

## 3. Camera

**Shot sizes in 2D.** Wide (establish, isolate, context), medium (relationship between two things), close (emotion, the detail that matters), insert (the proof: a page, a number, a word). Treat them as zoom levels of the camera rig, roughly 1.0 / 1.4 / 2.2.

**Moves and what they mean**

| Move | Reads as | Numbers |
|---|---|---|
| push-in | realisation, intimacy, rising importance | 3–8% over 2–5 s, ease-in-out |
| pull-out | reveal, context, loneliness | 5–15% over 2–4 s |
| lateral track | journey, comparison, passing time | parallax planes at 0.4 / 1 / 1.6 |
| tilt up | hope, awe, the sky, revelation | |
| tilt down | weight, consequence, the grave | |
| locked off | observation, authority, the "dead" before-state | |
| micro-shake | urgency (use rarely) | ≤ 2 px, noise not a sine |
| whip | an energetic change of section | 6–10 frames of directional blur |
| rack focus | shifts attention between planes | blur 0→6 px on one plane, 6→0 on the other, 12–18 frames |

**Hitchcock's rule.** The size of a thing in frame should match its importance to the story at that moment. When the line narrows to one word or object, the camera goes there.

**Vertical composition at 1080×1920**

| Band | Height | Use |
|---|---|---|
| top UI | 0–14% (0–270 px) | nothing that must be read |
| caption zone | 15–30% (290–580 px) | the two-line caption, always here |
| stage | 30–62% (580–1190 px) | the hero object and its action |
| low stage | 62–65% | labels, progress device |
| bottom UI | 65–100% (from ~1250 px) | decoration that can be covered; the right 21% of the lower 40% is the action rail |

Put the subject on a third or a diagonal, not dead centre, unless symmetry is the point (authority, stillness, or the before-state). Give moving subjects room in the direction of travel. Frame with foreground elements cropped by the edges (lily pads, arches, a window frame) for depth.

**Eye-trace across transitions** (Murch). Where the eye ends in one beat, start the next beat's focal point, or lead it there with a moving element. Match shapes (circle to circle), directions (exit right, enter left) and colours across object transitions. Keep screen direction consistent: if the hero object moves left to right for "progress", it keeps doing so until the story reverses.

## 4. Sound

**Layers**, from bottom to top: a bed (room tone, water, wind, night insects, city hum) that never drops to digital silence; foley tied to visible actions (paper, taps, steps, water); accents on the few moments that matter; the voice on top.

**House rule for The Tazkiyyah Guide**: no music, meaning no melodies, beats or instrumental beds. A single bell or chime used as a cue has appeared in past videos; keep it rare. Nothing goes over Quran recitation.

**Synchresis** (Chion). A sound and a visual event that happen together fuse into one event, even an arbitrary pairing. So:

- List the exact hit times in `direction.json` (`hits`); have `sound.py` read them; `scan.py` checks that each one landed within 70 ms.
- Hits land within ±1 frame of the visual event. An early sound feels like anticipation, a late one feels broken.
- Accent, don't narrate: at most one accent every 1–3 s, and no sound on continuous drift.

**Weight.** Impacts and landings get a low thump at 50–120 Hz with a 5–15 ms attack. Small light things get short high ticks at 2–6 kHz, 20–60 ms long. Big things are low and slow; small things are high and quick.

**Silence.** Drop the bed 15–25 dB for 0.4–1.5 s before or under the key line, and bring it back on the next idea's first frame. In the koi reel the bed cuts out under "Without it, no weight", leaving only the dry voice. Use it once. Gate the reverb return with the bed, or the tails fill the silence: in the One drop test the cave tail delayed the measured silence by 0.8 s until it was cut on the same frame.

**Transitions.** Pre-lap: start the next beat's sound 4–10 frames before its picture (a J-cut), so sound pulls the viewer through the cut.

**Space.** Pan follows the object's x position on screen (−1 left to +1 right). Distance is lower level, a low-pass filter and more reverb.

**Voice.** Duck the bed 6–10 dB under speech. Keep effects at least 6 dB under the voice. Never land a hit on a stressed syllable; leave 150–300 ms around hero hits.

**Master.** −14 LUFS integrated (±1), true peak at or under −1 dBTP. LRA around 3–8 LU suits a voice-led short. Check the final mp4, not the wav.

## 5. Type

**System**

| Role | Face | Size at 1080 wide | Notes |
|---|---|---|---|
| hook / hero word | serif italic or heavy sans | 80–110 px | at most one per beat |
| caption setup | geometric or grotesque sans, 600–700 | 52–68 px | white or cream, line height 1.05–1.15 |
| caption payoff | serif italic in the accent | 1.05–1.15× the setup | one span per caption |
| label, source | mono | 22–28 px | tracking 0.15–0.2 em, 55–70% opacity |
| Arabic verse | Amiri Quran / Uthmani | as large as the layout allows | exact text, never italic or letter-spaced, line height 1.6–1.9 for the marks |

About 28 characters a line at most. Two lines at most. When the payoff ends the caption, give it its own line, a size up. Balance the lines: wrap at the narrowest width that keeps the line count, so no word is left alone on the last line.

**Reveal.** Per word: rise 12–24 px, opacity 0 to 1 and blur 6 to 0 px over 0.25–0.35 s with `easeOut`, staggered 0.06–0.09 s, each word starting on its spoken start (word timings from ElevenLabs or Whisper). Exit with a mask-up in 0.2–0.3 s with `easeIn`. Text does not move while it is meant to be read.

**The payoff word acts out its meaning.**

- underline draws left to right 0.3–0.5 s after the word lands, with a slight hand wobble
- colour or brightness follows story state ("light" lights up)
- numbers count up with `easeOut` over 0.6–1.2 s in tabular figures
- a negative word glitches (2–3 frame offsets every 0.3–0.5 s) or drains to grey
- a wrong idea gets struck through

**Legibility.** Contrast at least 4.5:1. On a busy area, put a soft dark radial behind the text rather than a box. Never lay text over the hero action. Run the phone pass: a sheet tile at 360 px wide must still read.

**Sources as texture.** Mono footnote under the card: `Sahih al-Bukhari 6464 · Sahih Muslim 783`, or `The Illusion of Life · Thomas & Johnston · 1981`. Authority reads as craft.
