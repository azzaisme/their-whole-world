// THE LOOK. Every value that decides how the game looks lives here, so it can be
// tuned in one place and locked against the reference screenshot (docs/reference/lit-room.png).
// The painterly feel comes from lighting and post-processing, not textures.

import { Color } from 'playcanvas';

export const LOOK = {
    // Orthographic camera at a fixed angle. Never orbit or change perspective:
    // the ending must match the opening exactly.
    camera: {
        pitch: -35, // degrees down
        yaw: 45, // degrees around
        distance: 30,
        orthoHeightTight: 1.45, // chapter 1: parent and newborn fill the frame
        orthoHeightHold: 1.3, // eases in slightly while holding
        // The opening and the ending (chapter 1's birth pool): the same picture both times, sized
        // to the 67% grown-ups so parent and newborn still fill the pool of light.
        orthoHeightOpening: 1.25, orthoHeightOpeningHold: 1.1,
        orthoHeightRoom: 2.6,
        fitMax: 2.9, // the furthest the camera eases out to keep parent and child both in frame
        fitMargin: { across: 0.55, up: 0.95 }, // room round the far one: half a body across, a whole one up
        fitRate: 1.6,
        grandparentWeight: 0.34, // chapter 1 after the ending: how far the frame leans toward the grandparent
        orthoHeightArrive: 2.5, // chapter 6: wide enough to see the teen come in at the far door
        orthoHeightHug: 1.75 // chapter 7: in close, slowly, for the goodbye hug
    },

    // The ending: the grandparent's reach, and where the family sits under the title.
    ending: {
        waitForPeople: 8, // seconds the black may wait for the next generation's figures to arrive
        reachRate: 1.6, // slow
        reachHeight: 0.42,
        reachOut: 0.3, // how far forward of the grandparent the lifted hand goes
        armrest: [0.175, 0.27, 0.06], // where the grandparent's hands rest, in their own space (x out to each side)
        titleShift: 0.12 // of the view's width, to the right of the words
    },

    // Chapter 6's first beat: the teen at their desk, back to the room.
    teenDesk: {
        seat: [0.0, -1.33], // the desk chair
        seatHeight: 0.215,
        visit: [-0.42, -1.0], // where you stand beside them: to their left on screen, never in front
        wait: 9, // they glance up even if you never come over
        absorbed: 2.2, // back to it, before they head out
        out: [[1.4, 0.3], [3.2, 0.6], [8.3, 0.6]], // out through the living room and the garden door
        alone: 7, // the house to yourself, before they come home
        // Waiting up: night falls while they are out. Where you stand by the garden door (from the
        // door), how long you wait there (held) before the door opens, and how long they stay out
        // if you never wait.
        waitBy: [-0.75, 0.15], arriveGlow: 0.9, arriveLevel: 1.6, arriveRadius: 1.25, follow: 0.4, inside: [-0.72, 0.3], waitHold: 6.5, late: 14
    },

    // Where a parent's hands sit under the newborn, in the cradle's space (the baby lies along x,
    // head toward -x): the right hand under the back and head, the left under the bottom.
    cradle: { person: [0, 0.13, 0.16], support: { right: [-0.054, -0.06, 0.034], left: [0.087, -0.054, 0.04] } },
    // Painted faces: the eyes sit just above the bead's equator, apart enough to read as a pair from
    // the camera's height (lower, one eye in three-quarter view read as an open mouth).
    face: { eyeApart: 0.049, eyeHeight: 0.008 },
    // The newborn: the blanket's pale tint and the head's size.
    newborn: {
        // Laying them down in the cot: the ring in front of it; where you stand (behind it, facing
        // the room, so the baby lies between you and the camera); where they lie; how far you bend;
        // and how long settling takes.
        cotRing: [-1.42, -0.78], cotStand: [-1.58, -1.7], cotBed: [-1.58, 0.305, -1.34], cotLean: 27, cotLook: 9, chestAlong: 0.047, carryTilt: -16, cotFace: [22, -28], cotWalk: 0.8, stir: 0.85, settle: 3.2,
        soothe: 0.055, // settling per second while simply held: about 18 s
        sootheRocking: 0.1, // extra per second while rocking: about 6.5 s at a full sway
        asleepLinger: 9, // seconds with the sleeping baby before time moves on
        blanket: new Color(0.95, 0.92, 0.86),
        pale: 0.6,
        head: 1.18,
        // The detailed baby: length crown to heel (game metres); where the neck sits along the
        // swaddle and how the body lies in it (up, toward the camera); the arm folded on the chest (shoulder forward, out, elbow) and its bend when reaching;
        // the hood round the head (up, back, then its size, all in head lengths).
        // The finger offered for the newborn to hold: the fist out toward the camera and this much
        // up (0 level, 1 at 45 degrees); your palm this far above it and back from it (about a
        // finger's length, so the fingertips are at the fist), and the wrist's turn.
        fistUp: 0.35, finger: [0.01, 0.057], fingerElbow: [1, -0.6, 0], fingerTurn: [0, 90, 0],
        // scale: the whole bundle and baby, sized to the 67% grown-ups (owner, 13 Dec).
        facet: 0.6, // the swaddle's and hood's carved facets, as a share of the grown-ups' (LOOK.figure.facet)
        scale: 0.67, length: 0.52, neckAt: -0.13, lie: [0.0, 0.01], tuck: [4, -8, -8], reachBend: -20,
        // The blanket: the bundle's profile (radius, along the body from the feet at -0.29 to the
        // neck), its depth; the corner wrapped across the chest (profile, tilt), the bottom
        // turned up over the feet, and how much of the colour those folds take. The hood's
        // rim (up, forward, tilt, size, depth).
        bundle: [[0, -0.29], [0.05, -0.285], [0.074, -0.262], [0.086, -0.2], [0.096, -0.1], [0.103, 0], [0.104, 0.06], [0.098, 0.11], [0.08, 0.15], [0.05, 0.172], [0, 0.18]],
        bundleDepth: 0.88,
        wrap: [[0.097, -0.06], [0.109, -0.05], [0.112, 0.04], [0.108, 0.075], [0.09, 0.09]],
        wrapTilt: -22,
        foot: [[0, -0.297], [0.06, -0.293], [0.083, -0.272], [0.093, -0.22], [0.097, -0.17], [0.091, -0.155]],
        flapTint: 0.35, rim: [0.46, 0.1, -10, 0.7, 0.45],
        // Readable at play zoom: the hair a wisp most of the way to the skin, the eyes this much
        // bigger than a grown-up's for the head, rolled this many degrees toward the onlooker.
        wisp: 0.6, eyeScale: 1.4, faceRoll: 24,
        hood: [0.45, 0.42, 1.45, 1.4, 1.3]
    },

    // Chapter 6, the sofa: how far the teen leans onto your shoulder (negative sway is toward you,
    // on their right), and how far further when they doze off there.
    sofa: { meet: [0.21, 0.12], close: 0.2, sway: -14, headRoll: -16, headTilt: 6, faceTurn: 24, dozeSway: -19, dozeRoll: -24, dozeTilt: 4, parentSway: 7, parentRoll: 8 },
    // Chapter 2, up high: the toddler asks to be lifted. height is how high they go (their feet off
    // the floor), reach how far in front of you, spin your turn in degrees a second once they are
    // up, top the seconds up there before it counts, wait how long they keep asking.
    lift: { chair: [-1.2, 0.55], chairClear: 0.45, askPitch: -10, askSplay: 145, askYaw: 45, wingPitch: -50, height: 0.58, reach: 0.22, spin: 70, top: 3.2, linger: 6, wait: 12 },
    // Chapter 4, home time: where you wait outside the gate, how low you kneel, and how long they
    // run toward you before they arrive whether or not you open your arms.
    pickup: { kerb: 0.98, lane: 0.47, beside: 0.5, atGate: [0.44, 0, 0.1], friends: [[13.25, -1.05, 200], [13.9, -0.4, 200], null], wait: [-0.45, 0.3], kneel: 0.85, hug: 2.4, linger: 6 },
    // Chapter 3, the nap: the small child on the sofa beside you, nodding off against your side.
    // close is how far from your seat they end up; the sway and roll lean them onto you.
    nap: { clear: 0.1, seatHeight: 0.2, close: 0.18, wait: 10, sway: -19, headRoll: -26, sleepTilt: -12, headTilt: 18, droop: 0.55, quiet: 4.2, faceTurn: 30, breath: 0.012, breathRate: 1.6, parentRoll: 10, parentTilt: 14, hand: [0.1, -0.06, -0.07] },
    // Chapter 5, the bench: you sit and watch them ride laps on their own. seatHeight is the bench's;
    // lapSpeed their speed round the loop; watch how long you sit (held) before they ride over to you;
    // view the camera height that shows the whole loop; side where they sit next to you; comfort how
    // long you hold them after the tumble before the crying stops; comfortWait how long they wait
    // for you before they get up and come to you.
    // Chapter 5's bicycle: its size, and the child's hips on the saddle.
    bike: { scale: 0.7, sit: 0.3, behind: 0.56 },
    bench: { sitIn: 0.56, hugLow: -0.3, leanIn: 12, cheekRoll: 16, cryYaw: 40, lieLift: 0.042, skid: 0.55, seatHeight: 0.235, lapSpeed: 1.75, watch: 15, linger: 8, view: 3.4, side: 0.3, comfort: 5, comfortWait: 12 },
    // The rooms sized to the 67% people (grown-ups 1.05 m: knee 0.16, hip pivot 0.35, waist about
    // 0.45, shoulder 0.65, reach up about 1.0; tools/body.js measures them). The carved furniture
    // is built at its old size and scaled per piece: [across, up, deep]. Seats come to about knee
    // height, so a seated grown-up's feet reach the floor (the sit pose tips the thighs down the
    // last few centimetres, pegdoll.js); tables and the desk to a seated elbow; the worktop to the
    // waist. sit: the hip pivot's height on each seat (the cushion top plus the seat of the
    // carving). Rooms keep their plan (the camera, MARKS and every route are unchanged); walls,
    // windows and doors come down to the people.
    interior: {
        wall: 1.7,
        // The far wall's line (z) and the nursery's side wall (x), brought in from -2.5 so the rooms
        // are not a barn round the smaller people. The near edges, MARKS and the garden door stay.
        back: -2.0, side: -2.15,
        scale: {
            sofa: [0.62, 0.38, 0.55], chair: [0.55, 0.43, 0.55], rocking: [0.55, 0.42, 0.55], armchair: [0.58, 0.42, 0.55],
            table: [0.6, 0.52, 0.6], desk: [0.62, 0.5, 0.62], counter: [0.6, 0.52, 0.6], fridge: [0.6, 0.6, 0.6],
            drawers: [0.62, 0.55, 0.62], cabinet: [0.7, 0.6, 0.7], lamp: [0.62, 0.62, 0.62], floorLamp: [0.62, 0.62, 0.62],
            shelf: [0.65, 0.65, 0.65], cot: [0.62, 0.6, 0.62], bed: [0.66, 0.55, 0.66], hospitalBed: [0.62, 0.58, 0.62],
            bench: [0.62, 0.45, 0.62], box: [0.7, 0.7, 0.7], guitar: [0.65, 0.65, 0.65], stack: [0.7, 0.7, 0.7], poster: [0.7, 0.7, 0.7], photo: [0.8, 0.8, 0.8]
        },
        // Hip pivot heights for sitting on each seat (game metres).
        sit: { sofa: 0.215, chair: 0.215, stool: 0.215, rocking: 0.225, armchair: 0.215, desk: 0.215 }, // the park bench's is LOOK.bench.seatHeight
        // Tops things are put on: the dining table, the teen's desk, the chest of drawers, the
        // hospital cabinet.
        top: { table: 0.322, desk: 0.325, drawers: 0.418, cabinet: 0.384 },
        door: { w: 0.62, h: 1.3 }, // the nursery's inside door
        // Windows: [centre height, width, height] for the nursery, the living room, the hospital.
        windows: { nursery: [1.0, 0.85, 0.62], living: [1.04, 1.0, 0.7], hospital: [1.0, 1.05, 0.74] },
        // Unlabelled height marks by the nursery door: the child's height each year, crown less a touch.
        markBelowCrown: 0.02
    },

    // The house: how low the camera-facing garden wall is cut, so the kitchen shows behind it.
    house: {
        cutWall: 0.5,
        cotDropSide: 0.52, // the cot's let-down side (top rail height, before the cot's scale), toward the wall where you stand
        // The garden door (teen's night only): hinge z, leaf size, how far it swings open, the mat.
        gardenDoor: { hinge: 0.28, width: 0.64, height: 1.3, wallEnd: 2.5, open: 100, mat: new Color(0.45, 0.3, 0.2) }
    },

    // Chapter 8: the hospital room and the hand-hold.
    hospital: {
        bump: 1.7, // how far along the one in labour is (the detailed figure's pregnancy morph)
        orthoHeight: 1.85,
        orthoHeightHold: 1.5, // closer while you hold their hand, so the two hands read
        parentLean: 16,
        contraction: 5.2, // seconds from one wave to the next
        wave: 2.6, // seconds each wave lasts
        curl: 24, // how far forward they curl at the height of a wave
        alone: 1.4, // the wave they are in when you come in lasts this many waves' length
        waveStart: 0.8, // how far into the first wave they are as the room fades in (0..1 of its peak)
        // What they took from home, on the bedside cabinet beside the plant, in view all through the
        // hold (room coordinates).
        keepsake: [-0.24, 0.385, -2.0],
        cabinet: [-0.36, 0, -1.99], // the bedside cabinet (room coordinates), its top LOOK.interior.top.cabinet
        mattress: 0.27, lieBack: 0.16, // where the one in labour lies (the floor under their seat; hips a seat above): on the mattress, this far toward its head
        shoulderLift: 0.05, // the father variant: your hand rests this far above his shoulder joint
        gown: new Color(0.72, 0.66, 0.84), // the labouring partner's top: plainly a gown, never skin-toned
        // The room's floor (room coordinates; src/world/hospital.js): far walls on x0 and z0. The
        // near and left edges came in round the 67% bed (Phase G2; was -2.5..2.5 by -2.3..2.3).
        room: { x0: -1.9, x1: 2.5, z0: -2.3, z1: 1.4 }
    },

    // The relationship light: one warm colour shared by the menu candle and the birth reveal.
    warm: new Color(1.0, 0.8, 0.6),
    warmCore: new Color(1.0, 0.88, 0.74),

    // The menu candle (src/world/candle.js): the only light in its room. Sizes in metres.
    candle: {
        // A real candle flame: 1.7 cm across, about 5 cm tall, a blue cup at its foot, a dim zone
        // round the wick, a white-gold heart and an orange tip that frays into the dark.
        flame: { width: 0.0095, height: 0.056, lean: 0.0035, flutter: 0.0045 },
        // Linear HDR colours (the tone map rolls the heart off to white).
        colours: {
            blue: new Color(0.12, 0.26, 1.0), blueGain: 1.1,
            tip: new Color(1.0, 0.34, 0.07), tipGain: 2.6,
            body: new Color(1.0, 0.6, 0.22), bodyGain: 5,
            heart: new Color(1.0, 0.84, 0.58), heartGain: 9,
            halo: new Color(1.0, 0.5, 0.2), haloGain: 0.32
        },
        // The flame's light: a deep amber (about 1900 K), falling off as a real point does, so the
        // table glows round the dish and the wall behind is only just there. soft: the flame's
        // size in the falloff (metres squared), so the dish beneath it doesn't burn out.
        light: { color: new Color(1.0, 0.64, 0.36), intensity: 0.6, range: 3.2, soft: 0.012, shadowResolution: 1024 },
        // Light through the wax: the top few centimetres glow from inside, fading with depth.
        waxGlow: { color: new Color(1.0, 0.55, 0.22), gain: 1.1, depth: 0.011, from: 0.04, bounce: 0.03, wrap: 0.014, wrapAround: 0.4, key: 0.6, keyDir: [-0.45, 0.55, 0.7], surface: 0.4 },
        // The ember on the wick: a faint red tip while lit, bright for a moment after the puff.
        ember: { color: new Color(1.0, 0.28, 0.05), lit: 0.35, puff: 4, fade: 2.4 },
        // Flicker: slow breathing, a quicker shiver and now and then a draught that bends and
        // dips the flame. The light, the shadows and the wax glow all follow the same flame.
        flicker: { breathe: 0.05, shiver: 0.035, draught: 0.22, reduced: 0.3 },
        // The wax, one smooth piece, soft and toy-like: a squat column (radius, top), standing in a
        // lobed puddle on the dish (base: the dish's top), a fat lip (its roll's radius, how far it
        // overhangs), and round drips [angle from the camera side, where it stops, tube radius]
        // that end in bulbs. Butter-coloured and glossy.
        wax: {
            radius: 0.05, top: 0.19, base: 0.0205, puddle: 0.074, puddleHeight: 0.008, lobes: 0.22, lip: 0.011, overhang: 0.006,
            slump: 0.0022, sides: 144, bulb: 1.35, soften: 4,
            drips: [[0.05, 0.112, 0.0066], [0.6, 0.152, 0.0048], [-0.52, 0.094, 0.0072], [1.12, 0.079, 0.0058], [-1.1, 0.148, 0.005],
                [1.72, 0.13, 0.0062], [-1.68, 0.052, 0.0068], [2.45, 0.11, 0.0058], [-2.4, 0.135, 0.0054], [3.1, 0.09, 0.006]],
            colour: new Color(0.94, 0.8, 0.5), gloss: 0.55
        },
        smoke: { colour: new Color(0.5, 0.46, 0.43), opacity: 0.32, rise: 0.16, life: 3.2 }
    },

    // True black: the menu blow-out, the birth reveal, the hospital fade and the ending. Ordinary
    // chapters sit against their preset's backdrop gradient instead (LOOK.lighting).
    background: new Color(0, 0, 0),
    ambient: new Color(0, 0, 0),

    // THE SHARED LIGHT RIG (src/stage.js). Every chapter picks one preset by name and the stage
    // eases between them. A preset may name a `base` and override only what it needs.
    //   Colours are sRGB, as they look on screen; `intensity` is linear energy, so a colour and its
    //   strength can be tuned apart (the engine linearises light colours: [1, 0.88, 0.72] is
    //   already a deep 3300 K orange, which is what browned every daylight scene before).
    //   key: the sun (warm-neutral, casts the shadows), angle [pitch, yaw].
    //   sky: cool-neutral fill from above. bounce: from below, the colour of the ground.
    //   ambient: a flat floor under it all, so no shaded side goes black or brown.
    //   backdrop: the gradient behind the floating chunk [top, bottom]; black only in the
    //   narrative presets. window / windowLight: the glass and the daylight through it
    //   (colour x strength). lamps: the room's practicals. fireflies: 0..1 of LOOK.air.fireflies.
    //   underside: the night light on the earth under the chunk. followWarm: fireflies and the
    //   underside rise only with the relationship light, so the reveal's black stays black.
    lighting: {
        // Kelvin-ish references (sRGB): 5500 K [1, 0.94, 0.87], 4500 K [1, 0.88, 0.76], 2700 K [1, 0.76, 0.52].
        presets: {
            // School, outdoor play, independence: a clear warm-neutral sun and a soft blue sky.
            DaylightHopeful: {
                key: { color: [1, 0.95, 0.88], intensity: 2.0, angle: [48, 34] },
                sky: { color: [0.78, 0.86, 1], intensity: 0.5 },
                bounce: { color: [0.86, 0.9, 0.78], intensity: 0.16 },
                ambient: { color: [0.86, 0.9, 1], intensity: 0.2 },
                backdrop: [[0.93, 0.89, 0.82], [0.7, 0.78, 0.84]],
                window: [0.74, 0.84, 0.92], windowLight: [1.4, 1.38, 1.3],
                lamps: false, fireflies: 0, underside: 0.5
            },
            // Home time: the same day, the sun a little lower and warmer.
            DaylightAfternoon: { base: 'DaylightHopeful', key: { color: [1, 0.91, 0.8], intensity: 1.85, angle: [34, 52] }, backdrop: [[0.95, 0.88, 0.78], [0.72, 0.77, 0.84]] },
            // Everyday safety at home: broad window light, cream bounce, soft local contrast.
            HomeSoftDay: {
                key: { color: [1, 0.95, 0.88], intensity: 2.0, angle: [52, 30] },
                sky: { color: [0.8, 0.87, 1], intensity: 0.42 },
                bounce: { color: [1, 0.93, 0.82], intensity: 0.18 },
                ambient: { color: [0.92, 0.92, 0.96], intensity: 0.2 },
                backdrop: [[0.94, 0.9, 0.83], [0.72, 0.78, 0.83]],
                window: [0.8, 0.9, 1.0], windowLight: [1.6, 1.56, 1.45],
                lamps: false, fireflies: 0, underside: 0.5
            },
            // Rest and connection: amber practicals against a cool blue dusk; still readable.
            HomeEvening: {
                key: { color: [0.78, 0.82, 0.95], intensity: 0.22, angle: [40, 60] },
                sky: { color: [0.74, 0.78, 0.92], intensity: 0.2 },
                bounce: { color: [1, 0.84, 0.68], intensity: 0.08 },
                ambient: { color: [0.8, 0.8, 0.88], intensity: 0.1 },
                backdrop: [[0.34, 0.34, 0.4], [0.18, 0.19, 0.25]],
                window: [0.24, 0.3, 0.46], windowLight: [0.1, 0.13, 0.24],
                lamps: true, fireflies: 1, underside: 0.9
            },
            // The teen's evening: a low golden sun through the window before night comes.
            HomeSunset: {
                base: 'HomeEvening',
                key: { color: [1, 0.88, 0.74], intensity: 1.2, angle: [20, 65] },
                sky: { color: [0.66, 0.72, 0.95], intensity: 0.3 },
                ambient: { color: [0.8, 0.8, 0.9], intensity: 0.13 },
                backdrop: [[0.9, 0.78, 0.68], [0.5, 0.52, 0.66]],
                window: [1.0, 0.82, 0.64], windowLight: [1.3, 1.0, 0.72], fireflies: 0.4
            },
            // Nostalgia and absence without desolation: restrained daylight, the room still lovely.
            QuietHome: {
                base: 'HomeSoftDay',
                key: { color: [1, 0.95, 0.9], intensity: 1.75, angle: [46, 38] },
                sky: { color: [0.8, 0.86, 1], intensity: 0.44 },
                backdrop: [[0.9, 0.88, 0.84], [0.7, 0.75, 0.8]]
            },
            // The house after they have gone: the afternoon leans in, gold and long.
            QuietHomeLate: { base: 'QuietHome', key: { color: [1, 0.88, 0.74], intensity: 1.55, angle: [30, 56] }, backdrop: [[0.93, 0.85, 0.76], [0.68, 0.72, 0.8]], window: [1.0, 0.88, 0.7], windowLight: [1.7, 1.45, 1.05] },
            // Vulnerability, dignity, reassurance: clean neutral indirect light, a little warmth.
            HospitalSoft: {
                key: { color: [1, 0.96, 0.9], intensity: 0.8, angle: [40, 20] },
                sky: { color: [0.86, 0.9, 1], intensity: 0.36 },
                bounce: { color: [0.96, 0.92, 0.86], intensity: 0.16 },
                ambient: { color: [0.94, 0.94, 0.96], intensity: 0.2 },
                backdrop: [[0.84, 0.83, 0.81], [0.64, 0.68, 0.73]],
                window: [0.85, 0.9, 0.95], windowLight: [0.35, 0.35, 0.34],
                lamps: true, fireflies: 0, underside: 0.5
            },
            // Absolute black: only the relationship light (src/light.js) shows anything.
            BirthReveal: {
                key: { color: [1, 1, 1], intensity: 0, angle: [45, 40] },
                sky: { color: [1, 1, 1], intensity: 0 },
                bounce: { color: [1, 1, 1], intensity: 0 },
                ambient: { color: [1, 1, 1], intensity: 0 },
                backdrop: [[0, 0, 0], [0, 0, 0]],
                // windowGlow 0: the night glass is only lit by the warm light, never glows in the black
                // (the far wall came forward in Phase D2 and the nursery window is now in the opening frame).
                window: [0.05, 0.07, 0.13], windowLight: [0, 0, 0], windowGlow: 0,
                lamps: false, fireflies: 1, underside: 0.9, followWarm: true
            },
            // The ending: the same reveal, shot for shot.
            GenerationalTransfer: { base: 'BirthReveal' },
            // The menu: the candle (src/world/candle.js) is the only light in the room.
            CandleMenu: { base: 'BirthReveal', fireflies: 0, underside: 0, followWarm: false }
        }
    },

    // Characters: merge each figure's parts that share a material into one dynamic batch.
    characters: { batch: true },
    // The people (src/characters/people.js, woodperson.js): the author's two carved wooden
    // figures, painted like wooden toys. Colours are painted over the wood: `paint` is how far a
    // part's colour covers the honey wood under it (1 is opaque paint).
    figure: {
        // The grown-ups' bump, sizes as shares of height.
        woodBump: { y: 0.12, radius: 0.1, depth: 0.085, sink: 0.03, full: 1.7 },
        woodNeck: 0.05,
        wood: new Color(0.82, 0.62, 0.43), // the honey wood every figure is carved from
        tex: 'toy', // the painted-toy surface (tools/paint/paint.py): a whisper of grain under matte paint
        paint: 0.92, // clothes
        skinPaint: 0.9, // skin: natural tones, a little of the warm wood through them
        hairPaint: 0.94,
        // Matte, never waxy: glossiness (0 rough .. 1 mirror) and specular strength (1 plain varnish).
        skinGloss: 0.3, clothGloss: 0.12, hairGloss: 0.2, shoeGloss: 0.32, eyeGloss: 0.45, spec: 0.28,
        accentGloss: 0.34, // the small painted accents (eyes, brows, spectacles, a bun), one material
        // Carved facets on the pieces built in code (scarf, bump, bun, brows, the newborn's swaddle
        // and hood), in units of the carving (about metres on a grown-up), to match the facets
        // tools/people/wood.py cuts into the figures (FACET there).
        facet: 0.024,
        eyes: new Color(0.13, 0.09, 0.07), // painted dots, a soft dark brown, never a black socket
        // The dots, in the adult carving's units times the age's head scale: size (across, up,
        // deep), how far apart (share of the carving's eye spacing), up, sunk into the face, turn.
        eyeDot: { size: [0.021, 0.027, 0.01], apart: 0.92, up: 0.0, sink: -0.004, tilt: 4, turn: 26 },
        shoe: new Color(0.33, 0.24, 0.19),
        // Growing older, carved on the face (adult carving units times the head's scale): brows
        // in the hair's paint for the middle years on (up from the eye, forward, size across, up,
        // deep, droop at the outer end); round spectacles for the grandparent (ring radius, wire,
        // forward of the eye, the frame's paint).
        brows: { up: 0.036, fwd: 0.012, size: [0.046, 0.011, 0.012], droop: 6, old: 14 },
        specs: { ring: 0.031, wire: 0.0042, fwd: 0.02, color: new Color(0.62, 0.5, 0.3) },
        blanketWhite: new Color(0.93, 0.88, 0.8), blanketPale: 0.45, // the newborn's swaddle, carved pale
        texSize: 0.6
    },

    people: {
        waitAtChapter: 6, // seconds a chapter's start may wait for its people to finish loading
        // Who is carved from which figure (people.js whoIs): person n of the family, the park
        // friends, the partner at the hospital.
        cast: { bodies: ['wood-female', 'wood-male', 'wood-female', 'wood-male'], friends: ['wood-female', 'wood-male', 'wood-male'], partner: 'wood-female' },
        // Game height by age, crown to sole. The grown-ups are 67% of the first carving's 1.56 m
        // (owner, 13 Dec), and every age is sized from that.
        height: { toddler: 0.58, small: 0.68, school: 0.78, bike: 0.84, teen: 1.0, adult: 1.05, midlife: 1.05, elder: 1.01, partner: 1.02, friend: 0.78 },
        // Proportions by age, as scales of the adult carving's parts in each bone's own frame:
        // head (whole head), body (pelvis and torso length), neck (length), legs and arms
        // (length), girth (body width and depth), limb (limb thickness), hands, feet. Children:
        // bigger heads, shorter limbs and body, a little chubbier. The figure is then scaled to
        // its height, so only the ratios matter.
        ages: {
            baby: { head: 0.92, body: 0.52, neck: 0.3, legs: 0.42, arms: 0.5, girth: 0.88, neckGirth: 0.9, limb: 0.92, hands: 0.82, feet: 0.8 },
            toddler: { head: 0.9, body: 0.6, neck: 0.4, legs: 0.5, arms: 0.56, girth: 0.86, neckGirth: 0.86, limb: 0.86, hands: 0.8, feet: 0.82 },
            small: { head: 0.9, body: 0.67, neck: 0.5, legs: 0.58, arms: 0.63, girth: 0.84, neckGirth: 0.82, limb: 0.83, hands: 0.82, feet: 0.84 },
            school: { head: 0.9, body: 0.74, neck: 0.6, legs: 0.68, arms: 0.71, girth: 0.82, neckGirth: 0.8, limb: 0.8, hands: 0.84, feet: 0.86 },
            bike: { head: 0.9, body: 0.79, neck: 0.66, legs: 0.75, arms: 0.77, girth: 0.82, neckGirth: 0.8, limb: 0.8, hands: 0.86, feet: 0.88 },
            teen: { head: 0.92, body: 0.97, neck: 0.95, legs: 1.02, arms: 0.98, girth: 0.88, neckGirth: 0.9, limb: 0.86, hands: 0.94, feet: 0.95 },
            adult: { head: 1, body: 1, neck: 1, legs: 1, arms: 1, girth: 1, neckGirth: 1, limb: 1, hands: 1, feet: 1 },
            // The parent's middle years and old age: the same person settling. shoulders (the
            // chest's width) narrow, the waist (the pelvis's width and depth) softens, the neck
            // shortens so the head settles, and in old age the body and legs shorten a touch.
            // old: the carving's older face (tools/people/wood.py older_face); stride and
            // cadence of the walk (Actor.animate).
            midlife: { head: 1, body: 0.99, neck: 0.9, legs: 1, arms: 1, girth: 1.02, shoulders: 0.98, waist: 1.05, neckGirth: 1.04, limb: 1.02, hands: 1, feet: 1 },
            elder: { head: 0.98, body: 0.95, neck: 0.72, legs: 0.96, arms: 0.98, girth: 1.0, shoulders: 0.92, waist: 1.08, neckGirth: 1.05, limb: 0.98, hands: 1, feet: 1, old: true, stride: 0.72, bob: 0.5, swing: 0.6 }
        },
        // Hair by style (cast.js hairStyle): which carved hair part shows, and a bun's place and
        // size (head pivot space, in head sizes). The two women and the two men differ in silhouette.
        hair: {
            default: { part: 'hair' }, updo: { part: 'hair' }, crop: { part: 'hair' },
            bob: { part: 'hair-bob' }, bun: { part: 'hair-bob', bun: [0, 0.05, -0.215, 0.07] },
            tuft: { part: 'hair-tuft' }, curls: { part: 'hair-curls' }
        },
        // The walk (Actor.animate): stride (each leg's sweep either side of straight down, in
        // degrees), knee lift while swinging through (degrees), arm swing; minWeight keeps the
        // cadence sane while easing off; maxRate caps it (radians a second).
        walk: { stride: 24, lift: 46, armSwing: 22, minWeight: 0.35, maxRate: 22 },
        armOut: 0.08, // how much of the modelled arms' outward angle the resting arms keep
        legOut: 0.3, // how much of the modelled legs' stance the resting legs keep
        headLift: 6, // degrees the head rests tilted up
        // Joint care (tools/people/jointaudit.py): the share of a head turn taken at the base of
        // the neck, and how high a waving arm goes (degrees; straight up is -180).
        neckTurn: 0.4, waveRaise: -148,
        shoulderMid: 0.5, // how far the shoulder's half-joint turns with the arm (0.5 halfway)
        armTwist: 100 // the most a reaching upper arm rolls about its own length (degrees)
    },

    // Soft contact shadows under the feet (src/characters/contact.js, Phase G2): radius as a share
    // of the person's height, strength (0..1 darkening at the middle), how high over the floor it
    // lies (m), the foot's lift over its standing height where it starts and finishes fading (m),
    // how much wider it spreads as it fades, and the highest a person's support may be for it to
    // show (a floor, not a bed or someone's arms).
    // ahead: how far ahead of the ankle the foot's middle is; ankle: the ankle's standing height
    // (both shares of height) where the figure does not say.
    contact: { radius: 0.05, strength: 0.42, above: 0.004, lift: [0.01, 0.09], spread: 0.6, maxFloor: 0.06, ahead: 0.03, ankle: 0.045 },

    // Shared material definitions by kind (src/world/carve.js woodMat; Phase G2). Each surface
    // texture belongs to a kind; the kind gives the gloss (0 rough .. 1 mirror, of the painted
    // roughness map's mean) and specular strength (1 is a plain dielectric's 4%) unless a piece
    // asks for its own. Nothing but bare metal has metalness. Wood is varnished: a soft satin
    // glint; fabric is matte with almost no glint; plaster, stone, brick, earth and grass are
    // matte; the hospital lino is a little polished. Bare metal (chrome, bike steel) has
    // metalness 1 and reflects a soft room (metalEnv, sRGB: up, level, down) scaled by the light
    // preset (stage.js), so it is never lit in the black.
    materials: {
        kinds: {
            wood: { gloss: 0.3, spec: 0.6 },
            fabric: { gloss: 0.06, spec: 0.3 },
            matte: { gloss: 0.12, spec: 0.45 },
            lino: { gloss: 0.32, spec: 0.7 },
            metal: { metalness: 1, reflect: 0.85 }
        },
        byTex: { grain: 'wood', worn: 'wood', satin: 'wood', weave: 'fabric', quilt: 'fabric', rug: 'fabric', rug2: 'fabric', cotton: 'fabric', plaster: 'matte', paving: 'matte', asphalt: 'matte', gravel: 'matte', brick: 'matte', roof: 'matte', shingle: 'matte', rock: 'matte', soil: 'matte', lawn: 'matte', leaves: 'matte', bark: 'matte', lino: 'lino' },
        metalEnv: { sky: [0.86, 0.9, 0.96], horizon: [0.96, 0.92, 0.84], floor: [0.74, 0.66, 0.56] },
        metalFill: 2 // reflection strength per unit of the preset's sky + ambient luminance (daylight is about 0.5)
    },

    // Shared geometry density (src/world/carve.js, build.js; Phase G2). Round things are as round
    // as the screen can show at the closest gameplay zoom: a circle of radius r gets enough sides
    // that each flat side bulges less than `chord` metres from the true curve (half a pixel
    // at the closest zoom, orthoHeight 1.1, on a 1080p screen), between minSides and maxSides. Profiles of turned
    // pieces are refined the same way along their smooth stretches; creases (a turn of more than
    // `crease` degrees) stay sharp. Rods along curves get a point every `curveStep` metres. Box
    // bevels are swept in up to `bevelSegs` steps per face (one per `bevelStep` metres of radius),
    // so an edge catches a soft highlight; the flat middle of a face is cut no finer than
    // `flatCell`. `crease` is also where shading breaks: faces meeting at less than this many
    // degrees share smooth normals, more is a real edge. `roughCell`: the hand-made wobble is a
    // smooth noise over cells this big (metres), never a per-vertex jitter that would speckle
    // smooth shading. The people keep their own carved facets (LOOK.figure.facet).
    geometry: { chord: 0.001, minSides: 5, maxSides: 72, crease: 40, curveStep: 0.025, bevelSegs: 3, bevelStep: 0.004, flatCell: 0.25, roughCell: 0.07,
        // Engine primitives drawn through prim() (src/world/build.js): segment counts.
        prim: { sphere: [40, 56], cylinder: 64, cone: 64, capsule: 48 } },

    // Resolution (src/engine.js): the scene renders at native pixels (CSS size x device pixel ratio,
    // the ratio capped at 2, 1.25 on touch screens) up to `pixels` (2560 x 1440 is 3.69 M), so
    // 1080p and 1440p screens and a 1080p laptop at 125-150% scaling are drawn 1:1, unstretched.
    // governor: if more than `share` of `window` real frames are slower than minFps (after `settle`
    // seconds), the budget steps down by `step` (never below minPixels, 1600 x 900), once per settle.
    render: { pixels: 3.7e6, minPixels: 1.44e6, governor: { minFps: 40, window: 90, share: 0.5, step: 0.8, settle: 4 } },
    // Parts smaller than this (metres, largest side) don't cast shadows unless asked to.
    shadowMinSize: 0.12,
    // Static batches are cut into cells this many metres across, so off-screen parts still cull.
    batchCell: 6,

    post: {
        toneMapping: 'neutral',
        exposure: 1.0,
        // Bloom only on what is brighter than a sunlit wall (Phase G2): `threshold` is in linear
        // scene light (a cream wall in full sun is about 1.3; knee half of it), so the lamps, the
        // relationship light and the dust in a sunbeam glow and nothing else hazes. Without it
        // (before G2) 0.008 lifted every daylight frame by about 5 levels. The menu candle keeps
        // exactly its approved bloom: `menu`, no threshold.
        bloom: { intensity: 0.03, threshold: 1.5, menu: 0.022, blurLevel: 16 },
        // No vignette in ordinary play. Chapter 1 (and the ending, which reuses it) keeps the dark
        // drawn close round the first pool of light: that is the birth motif, not a grade.
        vignette: { intensity: 0, inner: 0.35, outer: 1.25, curvature: 0.6 },
        closeness: {
            1: { intensity: 0.85, inner: 0.2, outer: 1.0 },
            menu: { intensity: 0.55, inner: 0.35, outer: 1.25 } // the candle's room stays close and dim at the edges
        },
        // Tilt-shift, restrained: a wide sharp band round the focus, only the far corners soften.
        dof: { focusRange: 3.6, blurRadius: 3, nearBlur: true },
        // Neutral: no tint, no saturation push. Warmth comes from the light, never a filter.
        grading: { saturation: 1.0, contrast: 1.0, brightness: 1.0, tint: new Color(1, 1, 1) },
        // Screen-space ambient occlusion as a small contact cue where things meet the floor and
        // walls, not a second shadow layer. radius is in metres (orthographic patch in engine.js).
        ssao: { type: 'combine', intensity: 0.32, radius: 0.2, samples: 10, power: 2, minAngle: 14, scale: 1, blur: true }
    },

    // The world's light (the relationship light lives in src/light.js).
    light: {
        // The sun: soft shadows from a wide filter on a modest map. (PCSS was tried: on thin floor
        // slabs it self-shadows into grain.)
        sun: { shadowResolution: 1024, shadowDistance: 12, shadowBias: 0.25, normalOffsetBias: 0.06, bounds: { across: 7, height: 4.5 } },
        // Sky fill from above and ground bounce from below: a cheap hemisphere, so faces that
        // look up are cool and faces that look down pick up the warm floor. Colours per preset.
        skyAngle: [70, 20],
        bounceAngle: [-80, 200],
        // Table and floor lamps: warm pools with their own soft shadows.
        // shade: the cloth's colour; shadeGlow: its glow when lit, through the weave's own texture
        // (mean 0.72), so the lit cloth is a warm 1.0, 0.78, 0.5 before the tone map, never white.
        lamp: { table: 2.2, floor: 2.6, rangeTable: 3.6, rangeFloor: 4.6, shadowResolution: 512, color: new Color(1, 0.74, 0.44), shade: new Color(0.95, 0.88, 0.72), shadeGlow: new Color(1.4, 1.08, 0.7) },
        // Daylight through the windows: a spot with a window-frame cookie, landing on the floor.
        window: { tilt: -52, angle: 38, range: 6.5, shadowResolution: 1024 }
    },


    // The carved world (src/world/carve.js): how glossy its surfaces are, and how deep each
    // painted surface's normal map reads (tools/paint/paint.py; fine is the figures' grain scan).
    carve: { gloss: 0.18,
        // The one scan left (fine, the figures' grain): how much of its light-and-dark is kept.
        // Painted surfaces are clean as painted and are not softened.
        grime: { fine: 0.7 },
        ao: 0.55, // how much each surface's own painted occlusion darkens it
        // Mean of each roughness map (green of *_arm), so a material's gloss is what it shows on
        // average. tools/paint/paint.py prints these for the painted sets.
        roughMean: { asphalt: 0.84, bark: 0.88, brick: 0.81, fine: 0.44, grain: 0.7, gravel: 0.88, lawn: 0.86, leaves: 0.86, cotton: 0.95, lino: 0.45, paving: 0.86, plaster: 0.9, quilt: 0.92, rock: 0.82, roof: 0.86, shingle: 0.9, rug2: 0.92, rug: 0.92, satin: 0.6, toy: 0.66, weave: 0.9, worn: 0.72 },
        bump: { grain: 0.75, fine: 0.6, worn: 0.7, satin: 0.5, weave: 0.8, plaster: 0.5, rock: 0.7, rug: 0.8, quilt: 0.7, lawn: 0.5, asphalt: 0.45, paving: 0.4, gravel: 0.6, brick: 0.45, roof: 0.4, shingle: 0.45, soil: 0.3 } },

    // The shared surface library (src/world/surfaces.js, docs/visual-overhaul.md sections 6-7).
    // Every surface is hand-painted (tools/paint/paint.py) as a grey of mean `level`; colours stay
    // in the materials (LOOK.yard, furniture, diorama), so a colour reads about `level` times as
    // bright as written over any of them.
    surfaces: {
        level: 0.72,
        // Broad variation over metres: size of one tile of it (m), the tints where it is low and
        // high (sRGB, at most 1; the material's colour is the average), lattice cells per tile.
        broad: {
            lawn: { size: 7, cells: 3, dark: [0.87, 0.92, 0.89], light: [1, 1, 0.97], contrast: 1.25, seed: 3 }, // value, not hue: the light patches were yellow (blue 0.9) at contrast 1.6, read as blotches (Phase G2)
            asphalt: { size: 9, cells: 3, dark: [0.92, 0.93, 0.95], light: [1, 1, 1], contrast: 1.4, seed: 5 },
            paving: { size: 6, cells: 3, dark: [0.93, 0.93, 0.93], light: [1, 0.99, 0.97], contrast: 1.4, seed: 6 },
            gravel: { size: 5, cells: 3, dark: [0.93, 0.92, 0.9], light: [1, 0.99, 0.97], contrast: 1.4, seed: 12 },
            brick: { size: 3, cells: 3, dark: [0.9, 0.86, 0.84], light: [1, 0.98, 0.94], contrast: 1.5, seed: 8 },
            roof: { size: 4, cells: 3, dark: [0.88, 0.86, 0.86], light: [1, 0.98, 0.95], contrast: 1.5, seed: 9 },
            shingle: { size: 4, cells: 3, dark: [0.9, 0.9, 0.9], light: [1, 1, 1], contrast: 1.4, seed: 10 }
        },
        // How much each surface's own painted occlusion (its AO map) darkens it; others use carve.ao.
        ao: { lawn: 0.35, asphalt: 0.1, paving: 0.2, gravel: 0.3, brick: 0.3, roof: 0.3, shingle: 0.3, soil: 0.2 },
        // The chunk's exposed sides: warm soil in bands from the top down ([sRGB colour, share of
        // the depth]), their edges wandering by `wave` of the depth and blending over `blend` of
        // each band, a little `speckle`, on the relief of the painted plaster.
        soil: {
            bands: [[[0.49, 0.366, 0.269], 0.1], [[0.589, 0.444, 0.324], 0.16], [[0.71, 0.57, 0.428], 0.07], [[0.6, 0.455, 0.335], 0.2], [[0.688, 0.548, 0.411], 0.09], [[0.545, 0.41, 0.307], 0.38]], // understated: each band about half as far from the mean as Phase B's
            wave: 0.025, blend: 0.25, speckle: 0.1, relief: 'plaster'
        }
    },

    // The floating diorama's structure (src/world/diorama.js). Sizes in metres. Colours multiply
    // a grey scan whose mean is about 0.72, so they read about 0.72 times as bright as written.
    diorama: {
        // plank width range, thickness, gap between boards, board length range, how far a ragged
        // end runs past the edge, how off-square ends are sawn, how much a board sags and cups.
        floor: { plank: [0.24, 0.34], thick: 0.085, gap: 0.009, length: [1.3, 2.8], overhang: 0.1, skew: 0.05, sag: 0.008, cup: 0.004, edge: 0.012, rough: 0.0035, texSize: 0.9,
            tones: [new Color(0.8, 0.65, 0.5), new Color(0.74, 0.59, 0.46), new Color(0.86, 0.7, 0.55), new Color(0.7, 0.57, 0.45), new Color(0.82, 0.68, 0.54)] }, // warm honey timber, not heavy brown
        joist: { size: 0.12, out: 0.16, color: new Color(0.5, 0.35, 0.24) },
        // depth below the floor, how far it pinches in toward the bottom (0..1) and how sharply,
        // facet size, how knocked about, roots.
        earth: { depth: 1.5, pinch: 0.6, curve: 2.6, cell: 0.5, rough: 0.09, /* the edge: top bevel radius, straight band of even thickness below it, rows down the taper, corner radius, outline wander at the top and bottom, how far the underside dips */ bevel: 0.06, band: 0.34, rows: 8, corner: 0.04, wander: [0.004, 0.07], drop: 0.06, texSize: 1.6, color: new Color(1, 1, 1), tex: 'soil', bandsAcross: 4, bandDepth: 0.7, /* the soil's own colours (surfaces.soil), in bands from the top, repeating every bandDepth m */ roots: 22, rootLength: [0.35, 0.9], rootRadius: 0.018, rootColor: new Color(0.36, 0.26, 0.2), glow: new Color(0, 0, 0), // no glow of its own: the reveal's black must be black
            // its own night light (from the camera's side, a little below): colour, strength, [pitch, yaw]
            light: { color: new Color(0.7, 0.72, 0.85), intensity: 0.9, angle: [100, 20] } },
        wall: { cell: 0.32, broken: 0.12, rough: 0.012, texSize: 1.3, lift: 1.3, crumble: 0.028, coreThick: 0.6, coreRise: 0.012, coreTex: 0.9, core: new Color(0.72, 0.5, 0.4), nursery: new Color(0.84, 0.72, 0.58), living: new Color(0.8, 0.74, 0.62) }, // lift: plaster is written in the room's palette colours, lifted to undo the scan's grey
        rug: { thick: 0.012, lump: 0.0025, fringe: 0.07, fringeStep: 0.022 }
    },

    // Carved furniture colours (src/world/furniture.js), multiplied over the grey wood scans.
    // The air (src/world/air.js): fireflies round each floating chunk, dust in the sunbeams.
    air: {
        fireflies: { color: new Color(1.0, 0.82, 0.42), intensity: 1.8, size: 0.028, life: 7, perMetre: 1.1, margin: 1.2, height: 2.0, y: -1.3, drift: 0.06 },
        dust: { color: new Color(1.0, 0.92, 0.78), intensity: 1.1, fullAt: 1.5, size: 0.022, life: 9, count: 90, depth: 1.6, drift: 0.035 }
    },

    // The street, the school, the park and the garden (src/world/yard.js): worn, weathered outdoors.
    yard: {
        // Ground surfaces from the shared library (LOOK.surfaces): fresh grass, quiet blue-grey
        // asphalt, pale warm-grey paving (docs/visual-overhaul.md section 4 swatches, over a scan at 0.72).
        lawn: new Color(0.8, 0.88, 0.62),
        paving: new Color(0.99, 1.0, 1.0),
        kerb: new Color(0.92, 0.92, 0.91),
        kerbTop: 0.035, // a little above the pavement, well above the road
        kerbShape: { length: 0.62, height: 0.16, width: 0.12, edge: 0.04 }, // stones with a rounded top
        paver: { gap: 0.01, edge: 0.01, joint: 0.008, jointTone: 0.78 }, // slab gap, slab edge round, bed below the slab tops, the joint's tone
        lip: 0.035, // the rounded top edge of lawn and road slabs where they meet the chunk's side
        asphalt: new Color(0.56, 0.6, 0.64),
        patch: new Color(0.545, 0.585, 0.625), // a later strip of the same tar, barely different
        linePaint: new Color(1.14, 1.12, 1.04),
        dash: { length: 0.9, width: 0.06, every: 2 }, // clean centre dashes, one per `every` metres
        yardPaving: new Color(1.0, 0.98, 0.96),
        gravel: new Color(1.0, 0.9, 0.76),
        // Pitched roofs: black shingles (owner, 13 Dec), a soft charcoal so the rows still read in
        // shade (never pure black, which is kept for the narrative blackouts). roofTex: the painted surface.
        roof: new Color(0.17, 0.17, 0.18), roofTex: 'shingle',
        trim: new Color(1.1, 1.06, 0.96),
        plinth: new Color(0.86, 0.64, 0.56),
        chimney: new Color(1.02, 0.78, 0.66),
        pot: new Color(0.9, 0.56, 0.42),
        step: new Color(0.96, 0.95, 0.93),
        // Glass: a soft sky-and-room blue-grey, a little glossy; never a black hole, never a lamp by day.
        glass: new Color(0.6, 0.69, 0.76),
        glassGloss: 0.62,
        // Front doors: painted sage, dusty blue or cream, or warm timber; [home, neighbours..., school].
        doors: { home: new Color(0.8, 0.9, 0.74), neighbours: [new Color(0.78, 0.9, 1.02), new Color(1.12, 1.06, 0.94)], school: new Color(1.04, 0.8, 0.58), tex: 'worn' },
        fence: new Color(0.95, 0.93, 0.88),
        fenceTones: [[1, 0.98, 0.94], [0.98, 0.97, 0.95], [0.94, 0.93, 0.9]], // close tones of one paint
        // Fences (src/world/yard.js picket): picket width, thickness and spacing (centre to centre),
        // how round the top is (1 a half circle) and in how many facets, how far they stand off the
        // ground; posts (size, spacing, how far above the pickets, cap overhang and height); rails.
        fenceShape: { width: 0.075, thick: 0.03, every: 0.13, round: 1, arc: 6, lift: 0.02, post: 0.085, postEvery: 1.2, postOver: 0.07, cap: [0.025, 0.035], rail: [0.03, 0.06] },
        // The school gateway: post size, arch section [depth, height], arch rise; how far the leaf stands open.
        gate: { post: 0.13, arch: [0.08, 0.1], rise: 0.14, open: 75 },
        bark: new Color(0.62, 0.55, 0.5),
        leaf: new Color(0.336, 0.347, 0.227), // olive (Phase G2: matched to the owner's reference, docs/overhaul/phase-d2/trees-reference.jpg); the canopy's painted light (canopy) goes over it
        // The sculpted tree (src/world/yard.js tree, canopy): the fork's height up the trunk (0..1)
        // and how many branches; the canopy's lift above the fork (crown units), its centre, radii
        // and grid; lobes (how many, how many reach up, size and sharpness ranges); how flat the
        // underside is; the painted light: direction, and the multipliers below (cool olive),
        // middle and above (warm sage); how deep the creases and the shade round the branches go;
        // a matte finish; the bark's surface.
        canopy: {
            // Trunk: fork height up it (0..1), radius in trunk widths, the flare at its foot, the
            // twist of its S-bend; bark (smooth warm painted wood).
            fork: 0.56, trunkRadius: 0.74, flare: 0.36, bark: new Color(0.74, 0.47, 0.29), twist: 1.1, barkTex: 'toy', barkBump: 0.6,
            // Crown: clumps [x, y, z, radius] in crown units (the first is the big top mass),
            // turned per tree; branches reach the clumps lower than branchTo, ending in their
            // undersides; the crown's lift above the fork; branch radius at the trunk.
            clumps: [[0.02, 0.6, -0.04, 0.4], [-0.32, 0.4, 0.16, 0.34], [0.36, 0.34, 0.08, 0.35], [0.02, 0.36, -0.34, 0.3], [-0.5, 0.08, -0.02, 0.25], [0.42, 0.04, 0.3, 0.24]],
            branchTo: 0.2, lift: 0.4, branchRadius: 0.06,
            // Each clump: grid, a few broad lobes, scallops round its lower edge, a little taller
            // than round above, flatter beneath; the felt's scale (crown units).
            rows: 26, cols: 36, lobes: 4, lobeSize: [0.06, 0.16], scallops: [10, 13], scallopSize: 0.16, scallopSharp: 22, stretchY: 0.08, flat: 0.35, texSize: 0.5, tex: 'cotton',
            // Painted light (vertex multipliers over the leaf colour and the felt, whose map averages
            // 0.72): direction; deeper green below, middle, warm yellow-green above; shade where
            // clumps press together and round the branches; matte with a soft felt sheen.
            light: [0.35, 1, 0.25], below: [0.64, 0.75, 0.42], middle: [1.18, 1.24, 0.78], above: [2.07, 1.93, 0.91],
            crease: 0.34, branchShade: 0.45, gain: 2.2, gloss: 0.12, spec: 0.2, sheen: 0.5, sheenGloss: 0.25,
            // Leaf pairs on the top clumps (how many clumps, sprigs each, leaf length), their colour.
            // Leaf sprigs on the clumps' upper rim as the camera sees it (`view` points to the camera).
            sprigs: { clumps: 6, count: 5, apart: 0.2, size: 0.165, width: 0.26, lift: 0.12, cup: 0.25, stem: 0.6, root: -0.3, up: 0.6, fan: 0.85,
                view: [0.58, 0.57, 0.58], rimAt: 0.62, rim: 0.28, minUp: 0.2 },
            sprigColour: [1.62, 1.6, 1.0], sprigTint: [1, 1, 1], // leaf pairs a step lighter and yellower than the clump under them (leaf x this), so they read at play distance
            // At the foot: tufts, flowers, pebbles within a ring [inner, outer] (metres).
            dressing: { tufts: 3, tuftSize: 0.16, flowers: 4, flower: new Color(0.98, 0.92, 0.78), pebbles: 3, pebble: 0.05, pebbleColor: new Color(0.86, 0.82, 0.74), ring: [0.1, 0.24] }
        },
        // A crown in three tones (sunlit top, middle, shaded underside: the shade a little bluer),
        // and how many leafy knobs break each clump's outline.
        leafTones: [[1.1, 1.08, 0.97], [1, 1, 1], [0.82, 0.86, 0.9]], // softer steps: cotton is lit softly
        leafKnobs: 9,
        // Plants (src/world/yard.js): outline wobble of a leaf mass, extra masses round each crown
        // blob, masses in a bush [min, max], bush tones [top, base]; how much plants differ from
        // each other [value, warm-cool], the same for bark; the leaf scan's relief.
        plant: { variants: 3, wobble: 0.035, crownMasses: 5, bushMasses: [5, 7], bushTones: [1.08, 0.86], leafSpread: [0.16, 0.08], barkSpread: [0.18, 0.06], bump: 0.6,
            // Crowns and bushes read as soft green cotton: the painted fluff surface, a fabric sheen
            // (the colour times sheen, lifted by sheenLift) and how tight that sheen is.
            cotton: { tex: 'cotton', sheen: 0.5, sheenLift: 0.08, sheenGloss: 0.22 } },
        // Shrub greens, one per bush in turn: fresh, deeper, a little blue-grey.
        bushes: [new Color(0.3, 0.32, 0.205), new Color(0.265, 0.295, 0.195), new Color(0.28, 0.305, 0.225)], // olive, like the trees (Phase G2)
        // Bushes built like the crowns (yard.js bush), in units of the bush's size: the top clump
        // [height, radius], the ring of lower clumps [height, radius], how far out, how many [min,
        // max]. No leaf sprigs: at a bush's size they read as glints.
        bush3: { top: [0.55, 0.37], low: [0.3, 0.33], out: 0.44, ring: [4, 5] },
        // The garden through the years (chapter eras): leaves, then the lawn.
        seasons: {
            leaf: { winter: new Color(0.4, 0.36, 0.32), spring: new Color(0.365, 0.39, 0.227), autumn: new Color(0.5, 0.32, 0.19) }, // scaled with the olive summer leaf; autumn a muted russet, not pumpkin (Phase G2)
            grass: { winter: new Color(0.7, 0.8, 0.62), spring: new Color(0.64, 0.88, 0.52), summer: new Color(0.66, 0.86, 0.54), autumn: new Color(0.74, 0.82, 0.52) }
        },
        bush: new Color(0.38, 0.46, 0.3),
        tuft: new Color(0.62, 0.74, 0.44),
        stem: new Color(0.34, 0.5, 0.28),
        rock: new Color(0.68, 0.64, 0.6),
        benchWood: new Color(0.62, 0.46, 0.32),
        iron: new Color(0.4, 0.54, 0.46), // park-bench green, satin
        ironGloss: 0.5,
        hydrant: new Color(1.12, 0.46, 0.4), // restrained coral-red, satin
        hydrantGloss: 0.5,
        water: new Color(0.26, 0.38, 0.42), // deep but never black
        steel: new Color(0.7, 0.7, 0.7),
        tyre: new Color(0.13, 0.12, 0.12),
        saddle: new Color(0.2, 0.15, 0.12),
        backpack: new Color(0.42, 0.5, 0.6), // faded denim canvas
        // Facades: the home in brick like its inside walls' warmth, neighbours in brick and render.
        home: new Color(0.96, 0.75, 0.67), // soft terracotta
        neighbours: [new Color(1.2, 1.14, 1.02), new Color(1.12, 0.98, 0.84)], // cream render, buff brick
        neighbourWalls: ['plaster', 'brick'],
        school: new Color(1.14, 0.94, 0.78), // pale warm brick
        schoolRoof: new Color(0.74, 0.77, 0.82), // soft slate
        schoolFence: new Color(0.8, 0.95, 0.74), // soft sage paint, never a dark railing
        // Building shapes (src/world/yard.js house): bevel on wall corners, plinth and roof slabs,
        // roof thickness, the plinth height the doors sit on, the front step, how far window glass
        // sits back behind its frame.
        building: { wallEdge: 0.045, plinthEdge: 0.03, roofThick: 0.1, roofEdge: 0.035, plinth: 0.12, stepOver: 0.15, stepDepth: 0.3, stepEdge: 0.035, reveal: 0.045 },
        // Curtains seen through the front windows: soft cream, muted blue, faded rose.
        curtains: [new Color(1.1, 1.06, 0.96), new Color(0.82, 0.9, 1.0), new Color(1.08, 0.9, 0.86)]
    },

    furniture: {
        bevel: { share: 0.22, max: 0.022 }, // the least bevel on any furniture block: share of its thinnest side, capped (m)
        rocking: { wood: new Color(0.7, 0.5, 0.34), cushion: new Color(0.95, 0.9, 0.85) },
        cot: { wood: new Color(0.74, 0.56, 0.4), sheet: new Color(1.1, 1.06, 0.98) },
        drawers: { wood: new Color(0.68, 0.5, 0.36), front: new Color(0.78, 0.6, 0.44), knob: new Color(0.5, 0.34, 0.22) },
        shelf: new Color(0.62, 0.44, 0.3),
        bed: { wood: new Color(0.66, 0.48, 0.34), sheet: new Color(1.1, 1.06, 0.98) },
        table: new Color(0.62, 0.45, 0.32),
        chair: new Color(0.66, 0.48, 0.33),
        sofa: { cloth: new Color(0.6, 0.6, 0.46), feet: new Color(0.45, 0.3, 0.2) },
        lamp: new Color(0.55, 0.38, 0.26),
        window: new Color(0.8, 0.68, 0.54),
        curtain: { width: 0.22, folds: 2.5, depth: 0.006, tie: 0.12 }, // share of the window each side, folds across, fold depth, pull toward the tie
        door: { frame: new Color(0.86, 0.72, 0.56), leaf: new Color(0.82, 0.62, 0.44), knob: new Color(0.9, 0.7, 0.35),
            // architrave width and depth, its edge round; panel margin (share of the width) and the middle rail (share of the height)
            shape: { frameWidth: 0.075, frameDepth: 0.05, frameEdge: 0.014, margin: 0.14, rail: 0.5, panelTone: 0.86 } }, // warm honey timber, never near-black
        teddy: { fur: new Color(0.86, 0.62, 0.4) },
        kitchen: { enamel: new Color(1.15, 1.1, 1.0), chrome: new Color(0.85, 0.85, 0.82), cupboard: new Color(0.78, 0.7, 0.58), door: new Color(0.84, 0.76, 0.62), top: new Color(0.6, 0.43, 0.3), kettle: new Color(0.95, 0.42, 0.34) },
        box: { card: new Color(0.88, 0.68, 0.46), tape: new Color(0.9, 0.82, 0.62) },
        guitar: { body: new Color(0.95, 0.6, 0.32), neck: new Color(0.45, 0.3, 0.2) },
        armchair: { cloth: new Color(0.7, 0.52, 0.48), feet: new Color(0.42, 0.28, 0.2) },
        hospital: { frame: new Color(0.8, 0.82, 0.8), panel: new Color(0.72, 0.6, 0.46), sheet: new Color(0.96, 0.95, 0.9), duvet: new Color(0.86, 0.7, 0.5), // a honey-coloured blanket, soft and warm
            drape: { loft: 0.09, bend: 0.11, drop: 0.24, footDrop: 0.16, bump: 0.35, texSize: 0.09,
                // where the legs under the duvet lie, bed units (tools/bedfit.js; Phase G2: the ridges ran 0.45 past the feet)
                legs: { x: [-0.15, 0.1], hips: -0.26, feet: 0.27 } }, cabinet: new Color(0.84, 0.82, 0.76), curtain: new Color(0.68, 0.76, 0.7), pot: new Color(0.72, 0.42, 0.3), wall: new Color(0.95, 0.9, 0.8), floor: new Color(0.8, 0.76, 0.68), skirting: new Color(0.62, 0.68, 0.64),
            slab: { color: new Color(0.98, 0.95, 0.9), tex: 'plaster', edge: 0.045, rough: 0.0015, chips: 0, chipSize: [0.12, 0.34], texSize: 0.9 } }, // a clean, softly bevelled pale slab: no rock scan, no spalled chips
        frame: new Color(0.46, 0.32, 0.22),
        paper: new Color(0.9, 0.86, 0.76),
        paint: { fade: { grey: 0.3, wood: 0.18 }, wood: new Color(0.62, 0.5, 0.38) },
        covers: [new Color(0.75, 0.4, 0.35), new Color(0.45, 0.55, 0.7), new Color(0.85, 0.75, 0.45), new Color(0.5, 0.65, 0.5)]
    }
};

// Palette. Each character keeps a signature colour and hair shape for life.
export const PALETTE = {
    wood: new Color(0.55, 0.36, 0.22),
    woodDark: new Color(0.36, 0.22, 0.13),
    floor: new Color(0.56, 0.43, 0.33),
    wall: new Color(0.86, 0.76, 0.64),
    wallTrim: new Color(0.95, 0.9, 0.82),
    rug: new Color(0.42, 0.5, 0.55), // dusty blue: a cool note so the warm light has something to glow against
    rugInner: new Color(0.6, 0.6, 0.56),
    fabric: new Color(0.55, 0.62, 0.7),
    blanket: new Color(0.95, 0.88, 0.74),
    // Natural skin tones, painted (src/characters/woodperson.js): the family line runs fair to
    // golden across the generations; the partner and the school friends bring their own.
    skin: [new Color(0.93, 0.77, 0.64), new Color(0.9, 0.72, 0.58), new Color(0.84, 0.66, 0.5), new Color(0.74, 0.55, 0.4), new Color(0.45, 0.3, 0.21),
        new Color(0.96, 0.81, 0.69), new Color(0.4, 0.26, 0.18), new Color(0.8, 0.62, 0.45)],
    parentTop: new Color(0.42, 0.5, 0.42), // sage jumper
    parentHair: new Color(0.24, 0.16, 0.11),
    childSignature: new Color(0.84, 0.64, 0.13), // the child's yellow scarf, from swaddle to adult (a real dye, not albedo 1: it burnt out under the warm light)
    childHair: new Color(0.36, 0.22, 0.12)
};
