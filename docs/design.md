# Their Whole World

Source: the team's living design doc, https://claude.ai/artifact/5jVDC5aKFULMvfUNWYEfJj (snapshot of 11 December 2026). That doc wins where the two differ.

*A wordless, isometric game about the tiny world you make for your child, watching it grow beyond you, and the bond that lasts.*

Jamference 6 · Theme: Tiny Worlds · Build week 11–18 December 2026

## The pitch

You raise a child from birth to adulthood through small, tactile moments, in a floating isometric miniature that grows as they do. No character ever speaks. The only voice is a wry narrator: the family's old candle, commenting from the side.

The game opens in total darkness. A tiny warm light flickers, goes out, flickers again and grows, revealing a parent and a newborn. That small lit space is the child's whole world. As they grow, the light spreads and the world expands: nursery, home, garden, street, school, a life of their own.

One action carries the whole game: hold the button to reach for your child, release it to let them go. Early on, holding is how they grow. Later, letting go is how they show what they learned.

Near the end, the parent, now elderly, holds their adult child's hand in a hospital room as the next generation arrives. The room fades to black, and chapter 1's opening plays again exactly: the same darkness, the same flicker, the same tiny lit world. This time the parent in the light is your child, holding their newborn. Then the glow spreads a little further than it did at the start, and finds you close by, still warm.

**A time loop without a reset.** The game never restarts, but its last moment is its first moment, a generation on. The ending reuses chapter 1's opening shot for shot, so players recognise it instantly.

**Central message (for the team only, never shown in game):** your child growing independent does not mean you stop being their parent. The love, trust and strength built in those years remain, even when the ways they need you change.

The game is about loss and fulfilment together. Players should miss the child who once fit in their arms, feel proud of the adult they became, and see that they still have a place in that adult's life.

## Main menu: the candle

The main menu is a single candle flickering on a wooden table in a dark room, close and warm, with the title *Their Whole World* and one option: Start. Settings sit behind a small icon.

Press Start and the candle is blown out: a soft puff, a thin curl of smoke, and the screen falls into total black. That black is the start of chapter 1, so the birth reveal's first flicker feels like the same flame catching again.

Give the flame the same warm colour and falloff as the reveal light so the two read as one light. The menu can use its own close-up camera; it doesn't need to match the isometric view.

## The narrator

The narrator is the family's old candle from the main menu. It is dry and warm, and it has watched this family at this table for generations. It jokes about the chaos of parenting, never tells the player what to do, never explains what anything means, and goes quiet for the moments that matter.

**Settings.** Voiced narration is on by default, because the jam restriction is mandatory. Subtitles are optional and off by default. Narration can also be switched off completely, which gives the original wordless game. The story must work fully either way.

**Rules for the lines**

- Short: one sentence, rarely two. About 25–30 lines across the whole game.
- Comments on what just happened. It never instructs, hints or tells the player how to feel.
- Never talks over a held moment; it speaks just before or just after.
- Gets sparser as the child grows. It stays silent for the teenager on the sofa (after one line), the whole hospital scene and the darkness before the final flicker.
- The joke is always on parenting itself, never on the child or the player.

**Sample lines**

| Moment | Line |
|---|---|
| Main menu, idle | "Oh good, someone's here. Press Start. I'll handle the dramatic lighting." |
| Start pressed, candle blown out | "…Rude." |
| In the dark, before chapter 1's first flicker | "Fine. I'll do it myself." |
| Chapter 1, finger grabbed | "Rule one: they grab your finger, and you never fully get it back." |
| Chapter 2, first steps | "Three whole steps. Alert the relatives." |
| Chapter 3, tower knocked over | "Forty seconds to build. Half a second to destroy. A natural." |
| Chapter 4, at the school gate | "They'll be fine. You, I'm less sure about." |
| Chapter 5, still holding the seat | "You're still holding the seat. They know. Everyone knows." |
| Chapter 6, sitting on the sofa | "I'll be quiet for this bit." |
| Chapter 7, the quiet house | "It's very tidy now. I hate it." |
| Ending, after the flicker and the glow reaches the grandparent | "Every time, they think they're the first." |

The blow-out lines belong to the menu transition, not to chapter 1, so the ending's replay of the opening stays identical.

**Production**

- Keep the full script in one file of line IDs and text. The game plays lines by ID.
- Voice it with one warm, dry AI text-to-speech voice, and check that the tool's licence allows use in a published game.
- Pre-render every line to an audio file; nothing is generated while the game runs.
- Music and ambience dip under each line.
- Subtitles show the same script text, timed to the clip, small and soft at the bottom of the screen.

## Rules that never bend

| Area | Rule |
|---|---|
| On-screen text | None during play: no captions, chapter labels, tutorials or quotes. The only words are the title and its one option, on the main menu and at the very end, plus narrator subtitles if switched on. No legible signs, book covers, numbers or text on drawings. |
| Voices | Characters never speak. The only voice is the narrator, who comments but never tells the story or explains it. Soft wordless sounds such as laughter and giggles are welcome in the background of some scenes. |
| Failure | No fail states, death, grades, meters or punishment. Releasing early or holding long never harms the child or leads to a bad ending. |
| Holding | One consistent action for every milestone, from the first finger-hold to the hospital. |
| Tone | Independence is healthy, not tragic. The child is never cold or cruel. The grandparent is never shown dying, fading out or left behind. |
| Characters | The playable parent has no fixed gender. The adult child can become a mother or a father, and the hospital scene supports both. |
| Story | Birth to adulthood, ending with the birth of the next generation. |
| Theme | Tiny Worlds: the parent is the newborn's whole world, and the child's world grows with age. |

Chapter titles in this doc are internal labels only and never appear in game. The story must still make sense with the sound muted.

## Core mechanic: holding on and letting go

Hold the primary button near your child to reach for them, and release it to let go. The meaning of that one action changes as they grow.

| Input | Action |
|---|---|
| WASD, arrows or left stick | Move the parent, relative to the isometric camera |
| Hold LMB or a face button (touch and hold on mobile) | Reach, hold a hand, support, carry or engage |
| Release | Let go, or end the interaction |
| Move while holding | Rock, walk together, steady a bicycle |
| Optional click or tap | Pick a nearby toy or object; never pixel-precise |

A toggle-to-hold option in settings means no one has to keep a button pressed for long.

**What holding means as they grow**

| Chapter | Holding means |
|---|---|
| 1. A World Begins | Protection and comfort |
| 2. First Steps | Safety and encouragement |
| 3. The Little Things | Play |
| 4. Beyond the Door | Reassurance before separating |
| 5. Finding Balance | Support; releasing means trust |
| 6. Still Here | Being available |
| 7. A World of Their Own | Connection without control |
| 8. Another World Begins | Strength and enduring support |

**When you hold:** the warm light gathers around the joined hands, the camera eases in slightly, and a soft heartbeat-like pulse plays in time with the music (with controller rumble where available). Light stays warm and understated: no beams, threads or magic particles.

**Releasing is always safe.**

- Letting go of a baby never drops them. The parent sets them down or shifts their hold through an authored animation.
- Letting go too early during first steps or cycling means a wobble and a safe sit-down. The child then invites another try.
- Holding longer just lets the moment linger. The child's body language makes the next step clear, such as looking forward or shifting their weight. The game never waits forever on a hold.

**Every interaction follows the same steps:** the child or object signals an opportunity, the parent approaches within a generous range, the two align smoothly (no visible teleporting), the player holds, the child responds, and the player releases or the moment resolves. Any memory it creates is then recorded.

## Light: the story's main motif

The warm light stands for the relationship and the child's sense of security. It is never a resource, a health meter or a score for good parenting.

- At first, only a small pool around parent and child is lit, and everything else is soft darkness.
- As the child grows, the wider world gets its own natural light. The parent's warmth remains, but the child's world no longer depends on being near the parent.
- Normal separation never brings threatening darkness. The child is capable and safe in the bigger world.

**The birth reveal.** One sequence (`BirthLightReveal`) plays at the start of chapter 1 and again at the end of chapter 8, shot for shot: the same timing, colour, falloff, camera angle, framing, light radius and opening notes. Treat chapter 1's opening as the master copy; the ending calls the same code with different characters on the same marks. Starting timings, to tune in playtests:

| Phase | Duration | What happens |
|---|---|---|
| Total black | 1.5–2.5 s | No geometry, UI or ambient light |
| First flicker | 0.15–0.3 s | Tiny, dim warm glow |
| Black again | 0.5–0.8 s | Complete darkness |
| Second flicker | 0.3–0.5 s | A slightly steadier glow |
| Settle | 0.7–1.2 s | Light steadies without strobing |
| Grow | 3–5 s | Soft radial spread reveals the characters and room |

The glow is soft and low-contrast, never a bright flash. A reduced-flicker setting swaps it for a smooth pulse at both ends.

**The ****ending**

1. Hospital hand-hold, showing visible struggle.
1. The whole room fades to black, not just the edges.
1. Chapter 1's opening plays again exactly: the same length of black, the same two flickers, the same settle and growth, the same camera, framing and light radius, and the same first notes of the lullaby.
1. The light reveals the new parent holding their newborn, in the same spot and pose as the parent at the start of the game. For a moment it is the first scene.
1. Then comes the one difference: the glow keeps spreading just past where it stopped in chapter 1, and reveals the grandparent close by in a smaller pool of warmth of their own.
1. Once the scene settles, the title *Their Whole World* fades in on the left of the screen, with one option beneath it: Continue your journey. The lullaby resolves warmer and fuller than at the start.
1. Choosing Continue your journey carries straight on into chapter 1 with no cut, now playing as the new parent.

**How to build it:** chapter 1's characters stand on fixed marks. The ending puts the new parent and newborn on exactly those marks and calls the same reveal, then extends the light radius to a second, smaller anchor on the grandparent. Pair the local lights with a soft mask so the new parent is clearly at the centre of the warmth; don't rely on bloom alone. The black fade must hide the scene swap completely. Preload the reveal scene before the fade.

## World and camera

The game is set in a stylised, warmly lit miniature that floats in soft darkness at the start and grows over time. The same house stays recognisable at the centre of a widening neighbourhood. It should feel handcrafted and lived in, not like a plastic toy set.

**Camera.** Orthographic, at a fixed angle of about 35° down and 45° around. No orbiting, sudden zooms or perspective changes, because the ending depends on matching the opening exactly.

- **Early:** tight framing on parent and newborn, with almost nothing beyond them.
- **Childhood:** wider framing reveals the connected rooms, garden and street.
- **Later:** the camera follows the child's activity, while keeping the parent on screen.
- **Final:** back to the opening's tight composition, now around the new parent and baby.

The player always controls the parent, so child-focused framing must keep the parent visible whenever input matters.

**How the world grows:** nursery, then home, then garden, then street, then school and neighbourhood, then adult life, then the hospital, then back to a newborn-sized room. The growth is driven by the story, not unlocked by exploring. The home is the persistent central space. Other locations are compact dioramas linked by transitions, not one large map.

**The house as a record of childhood.** Keep the same layout and landmarks across eras, and show time passing through changes inside it: cot to bed, toys appearing and being packed away, worn items, seasons, a garden tree that grows, the parent ageing, and the child keeping recognisable features.

## The chapters

Eight short authored chapters, about 21 minutes in total, paced by the player. Time passes through in-world transitions, never loading screens or level select: the same camera on the same room at a later age, a pose that matches across the cut, a tree that has grown. Ages are never stated.

| # | Internal label | Target | Core playable moment |
|---|---|---|---|
| 1 | A World Begins | 2 min | Hold and comfort the newborn |
| 2 | First Steps | 3 min | Support their first steps, then release |
| 3 | The Little Things | 3 min | Block tower and a shared drawing |
| 4 | Beyond the Door | 2 min | Walk to school and release their hand at the gate |
| 5 | Finding Balance | 3 min | Steady the bicycle, then let them ride |
| 6 | Still Here | 2 min | Sit beside the upset teenager |
| 7 | A World of Their Own | 3 min | Help them move out, then walk the quiet house |
| 8 | Another World Begins | 3 min | Hospital hand-hold, darkness, flicker, light transfer |

**1. A World Begins (wonder, tenderness).** Total black, then the birth reveal. The parent sits holding or beside the newborn, and only their immediate surroundings exist. The baby reaches for a finger, and the player holds back, learning the only input with no text. Swaying while holding rocks the baby. They relax visibly, the light steadies, and the music fades in softly.

**2. First Steps (delight, pride).** The nursery opens into the living room. The child crawls, then reaches up. Hold to help them stand; they need both hands, then one. Step back and offer your hands again. Release, and they wobble a few steps on their own, sit down safely if they lose balance, then choose to come back for a hug. The first doorframe height mark appears.

**3. The Little Things (enjoyment, family chaos).** The home and garden open up. Stack a few blocks; the child gleefully knocks them over, shown by bouncing and clapping, with clattering blocks and soft giggles. Later they build a tower of their own. Second moment: pick crayon colours for a drawing together, which goes on the fridge. Include one tired or messy beat so the warmth feels real. Two or three polished interactions, no toy sandbox.

**4. Beyond the Door (reassurance, first real separation).** The camera widens to show the street and a small school gate. Walk hand in hand. At the gate the child sees friends, hesitates and looks back. Hold briefly to reassure, then release. They go in, turn and wave, and the parent waves back. Let the player linger at the gate. In a later shot, the child runs ahead on the same route.

**5. Finding Balance (trust, bittersweet pride).** A safe, fixed path. Hold the seat and walk behind as they pedal; they are steady but slow, and glance back. When they look forward and steady themselves, release with the same button used for the newborn's hand. They ride ahead, then circle back or wave with pride. The camera follows them briefly, then frames both again. Authored balance animation, not a physics minigame.

**6. Still Here (nostalgia, lasting connection).** Back home. The child's room has changed: toys put away, a bigger bed, their own interests on display. The teenager no longer follows you around. One day they come home visibly upset, for no stated reason, and sit on the sofa. Sit beside them. After a quiet pause, they lean on your shoulder or reach for your hand, echoing a childhood gesture. Just being there is the whole action; there is nothing to solve.

**7. A World of Their Own (loss, pride, acceptance).** They are an adult. Help pack a few belongings and handle the tower photo, the drawing or the worn toy from earlier; they choose one to take with them. At the door they start the hug, then leave. Walk the quiet house for a short while: old spots are still recognisable, but their routines are gone. Height marks, photos and the grown tree show the years. The house stays warm, still a home. A visual cue leads to the hospital, with no phone or message needed.

**8. Another World Begins (vulnerability, relief, continuity).** The elderly parent enters a softly lit hospital room. Two variants share one interaction:

- **Becoming a mother:** she is in labour, struggling through contractions, and reaches for her parent's hand.
- **Becoming a father:** he is overwhelmed while his partner labours, and reaches for his parent's hand while staying with his partner.

The person giving birth is treated with dignity, never as a background prop. Medical detail stays understated and non-graphic, and labour is never a skill challenge. Struggle and reassurance show through posture, grip and breathing movement. Then the ending replays chapter 1's opening. If the hand is still held, the player gets one last gentle release, and the ending never waits on it. No quote or explanation; the only words are the title and Continue your journey.

## Guidance, child behaviour and memories

**Wordless guidance.** The child's body language is the tutorial: reaching out means hold, shifting weight and looking forward means they're ready to go alone, and waiting by the sofa means sit down. Faint rings of light on interactive objects and a swelling musical phrase help. Gaze, posture, pauses, prop placement and framing all carry intent; don't rely on facial detail, which is too small at isometric distance. If the player misses a cue, the child gently repeats the gesture, the framing adjusts, or a soft light picks out the object. No arrows, no HUD.

**Child behaviour.** The child is a character, not a task marker. A small set of authored behaviours, switched on per chapter:

- Seeking the parent by reaching, gesturing or coming over.
- Playing alongside the parent or copying an action.
- Exploring nearby and looking back for reassurance.
- Trying a skill with help, then trying it alone.
- Starting affection or company themselves.
- Getting on with their own activity while still responding to the parent.

They never nag nonstop while the player explores, and are never left distressed because the player wandered off. As they get older, requests for practical help become rare, but invitations to connect remain, and the child sometimes makes the first move.

**Memories and callbacks.** What the player does leaves traces that return later. These are memories, not collectibles.

| Early moment | Later callback |
|---|---|
| Holding the newborn's finger | The adult child reaches for the parent's hand in the hospital |
| Rocking the baby | The adult child rocks their own newborn the same way |
| Building a tower together | The child builds alone; a block or the photo stays in the house |
| The crayon drawing | It stays on the fridge in the colours picked |
| Height marks | Unlabelled marks pile up on the doorframe |
| First steps and cycling | The child walks or rides a familiar route alone |
| Leaning on the parent | The teenager repeats the same pose |
| Packing up | The adult chooses a childhood object to take |

State stays small: chapter index, completed milestones, two or three memory choices, and the hospital variant. No morality or relationship scores. If time is short, two strong personal memories plus the recurring hand-hold beat many generic props.

## Music, sound and accessibility

**Music.** One original instrumental lullaby with no vocals. The payoff comes from recognising the same tune at the end, not from a generic swell.

- **Birth:** sparse and intimate, with plenty of space and silence.
- **Early play:** a light, playful variation with rhythm.
- **Growing world:** more harmony and more instruments.
- **Independence:** the theme continues with more space, never played as tragedy.
- **Quiet house:** familiar layers drop away and the ambient sound comes forward.
- **Hospital:** the music thins out to stillness as attention settles on the hand-hold.
- **Second birth:** the opening motif returns after the flicker, then resolves warmer and fuller as the light moves to the new parent.

**Sound.** Soft, wordless laughter in the background of playful scenes such as the block tower, peekaboo moments and the bike ride, plus cloth, footsteps, the rocking chair creaking, blocks clacking, bicycle wheels, doors, birds, wind, rain, a kettle, room tone. The hospital has only soft room ambience and fabric movement; no alarms, beeping monitors or anything that suggests death. The final blackout can be fully silent, and no newborn cry is needed.

**Accessibility.**

- Optional toggle-to-hold.
- Generous interaction ranges and consistent controls.
- Reduced-flicker and reduced-motion options.
- Volume controls, including a separate narrator volume, plus subtitles on or off and narration on or off.
- Never needs sound, precise timing, rapid input, high dexterity or reading.
- A checkpoint at each chapter boundary that keeps memory state.
- Settings use icons where they're clear; any labels needed live in menus, never in story scenes.

## Specifications and asset plan

| Property | Decision |
|---|---|
| Title | Their Whole World |
| Genre | Wordless emotional narrative adventure |
| Perspective | Isometric 3D, orthographic camera at a fixed angle |
| Visual style | Low-poly kit assets made painterly through lighting: warm light, fog, bloom and tilt-shift against soft darkness |
| Input | Move, plus hold and release one button; touch and hold on mobile |
| Text and voices | Voiced candle narrator, on by default and can be switched off; optional subtitles; otherwise text only on the title screens |
| Combat, HUD, failure | None |
| Structure | 8 authored chapters |
| Target length | 15–25 minutes (about 21 planned) |
| Jam theme | Tiny Worlds: a literal floating miniature, and being a child's whole world |

All environment art comes from one family of free low-poly kits, the characters are built from simple shapes in code, and the music is written as note data. That leaves Claude Code nothing to model or animate by hand.

| Need | Source | Notes |
|---|---|---|
| Furniture, cot, bed, rocking chair, toys, sofa, boxes | Kenney Furniture Kit, or KayKit or Quaternius furniture packs | Pick one family and use it everywhere |
| House, garden tree, street, school gate | Kenney City Kit, or the matching KayKit or Quaternius packs | Choose the kit before you finalise these props |
| Hospital room | Hospital bed and furniture from the same family, or simple shapes | Plain and soft; no signs or readable equipment |
| Bicycle | A kit model if one fits, otherwise simple shapes | Must match the character scale |
| Parent, child, partner, newborn | Built in code from simple shapes | See Characters below |
| Piano and other instruments | Salamander Grand Piano samples (CC-BY, needs credit) plus free instrument samples | The melody itself is note data in code |
| Sound effects | Kenney audio packs, Freesound (CC0 filter) | Soft laughter and giggles are fine; no speech |

Confirm each licence before building starts, and list the required credits on the itch.io page. Check that the jam's rules allow assets made before the jam.

**Characters.** Stylised peg-doll figures with simple faces at most, readable through silhouette and posture. Age is scale and proportion, from a big head on a tiny body to adult limbs. Each character keeps a signature colour and hair shape for life, such as the child's yellow scarf, so the adult is recognisable as the toddler. The parent ages through greying hair, a slight stoop and a slower walk. Every interaction is a scripted tween (bob, lean, look-at, hands meeting, a grip tightening), so there are no animation files. The hospital variants are pose and staging swaps on the same rigs.

**The look.** The painterly feel comes from lighting, not textures: warm point lights, fog at the edges, bloom, a soft vignette and a tilt-shift blur that sells the miniature. Lock it in one lit room, with a reference screenshot, before building anything else.

**Music in code.** The lullaby is written as notes and played through sampled instruments. Each chapter switches parts on or off, and the heartbeat pulse runs on the same clock so it always stays in time.

**Repo setup for Claude Code.**

- This doc in the repo as the brief.
- An asset list: file path, what it is for, licence and credit line.
- The reference screenshot of the lit room as the art target.
- Keep the architecture small: a chapter director, the parent controller, child behaviours, the interaction system, memory state, house eras, a camera director, a light director with the reusable reveal, and an audio director. Don't build a general-purpose narrative engine.

## Jam restriction and build plan

**Restriction****: witty narrator.** Met by the candle narrator (see The narrator). It is on by default because the restriction is mandatory; switching it off gives the fully wordless version.

**Seven-day plan.** The emotional bookends come first, then attachment, then the middle arc.

1. **Day 1 (Fri 11):** apply the restriction; asset packs and the asset list in the repo; one lit room with the look locked; peg-doll parent and child; movement, hold and release; `BirthLightReveal`.
1. **Day 2 (Sat 12):** prove the bookends with placeholders: hospital hand-hold, full fade, chapter 1's reveal replayed exactly, then the glow spreading to the grandparent. Chapter 1, chapter transitions, and the lullaby motif as note data. Draft the narrator script and get one test line playing with subtitles.
1. **Day 3 (Sun 13):** chapters 2 and 3 (first steps, tower, crayon drawing) and the memory state.
1. **Day 4 (Mon 14):** chapters 4 and 5 (school gate, bicycle release).
1. **Day 5 (Tue 15):** chapters 6 and 7 (teenager on the sofa, packing, quiet house) and the house eras: furniture swaps, height marks, the growing tree.
1. **Day 6 (Wed 16):** both hospital variants finished; ageing cues; music arrangement per chapter; sound effects and background laughter; accessibility settings; the candle main menu and the end title; final narrator voice lines, subtitles and the narration on/off setting; credits.
1. **Day 7 (Thu 17):** wordless playtests with people who have not seen it, fixes, and the itch.io upload ahead of the deadline on the morning of Fri 18.

**If you fall behind, cut in this order:** extra secondary moments such as the drawing (keep one strong memory), separate rooms and background characters, chapter 4 (fold the school gate into chapter 5), bespoke transitions (use a fade plus the same camera on a later era), and a shorter quiet-house walk.

**Never cut:** the reveal flicker, the first finger-hold, the first-steps release, the bicycle release, the teenager reaching back, the goodbye hug, and the hospital scene with its light transfer in both variants.

## Acceptance checks and playtest

- The story opens on full black with no text or voices, then the flicker appears, disappears, returns, settles and grows.
- A first-time player finds the first hold from visual staging alone.
- Hold and release use the same control at every major milestone.
- At least one early playful moment is fun in itself and returns later as a memory.
- The child learns something with the player's help and later does it alone.
- The older child seeks connection at least once before the hospital.
- No mistake causes harm, a fail screen or a bad-parent judgement.
- The game is finishable without precise timing or sound, and makes complete sense with narration switched off. The narrator never gives instructions or explains the meaning.
- Both hospital variants keep the hand-hold, and labour is shown respectfully and non-graphically.
- The room fades fully to black before the second flicker, with no cry, voice or text.
- The ending's darkness, flicker, framing and first notes match chapter 1's exactly, then the glow reaches the grandparent, and nothing suggests death or abandonment.
- The ending settles on its own into the title and Continue your journey, with no forced long hold or quote.

**Playtest questions** (asked afterwards, before explaining anything):

- What did the light mean to you, and what changed at the end?
- When did you first feel attached to the child?
- Which interaction felt different as the child grew?
- Did you miss an earlier routine? Which one?
- How did their independence make you feel?
- What did the hospital scene mean to you?
- Did the ending feel like a loss, a hopeful continuation, both, or something else?
- Was anything unclear without instructions, or did any part feel like a chore or a cutscene?

Success is understanding, attachment and recognising the recurring motifs, not whether everyone cries. If players read the ending as the grandparent dying or no longer mattering, fix the lighting, poses and staging; adding explanatory text is never the fix.

