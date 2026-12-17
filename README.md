# Their Whole World

A floating home, eight chapters and a very opinionated candle. Raise a child from their first grip on your finger to the day they have a child of their own.

![The nursery in the opening light](nursery.png)

## Play

Download **index.html** and open it in a current WebGL 2 browser. The art, font, voice, music and effects are embedded. The game needs no account, downloads during play or installation. For hosting, **their-whole-world-itch.zip** contains the same page at the archive root. Use a resizable HTML embed with fullscreen available.

Allow about 15–25 minutes. A scripted run responding promptly to cues takes around 16½ minutes of simulated time. Actual play time depends on the player and device. The browser saves chapter checkpoints, choices, settings and photographs locally where storage is available. In the first nursery, Resume also remembers the grasp, rocking, completed notes in the window and settling the baby. Start over clears progress and keeps your album. Stay on the same browser and site to resume. Export favourite pictures before starting another generation, as new photos replace the same album slots.

When you let go, the room settles and a pool of golden light stays with the child. Watch where the light lands as the child walks through the school gate and rides around the bend.

The previous generation’s drawing, melody, block colours and choice of keepsake travel to the new nursery. A fresh drawing and tune can take their place. Start over clears those inherited choices.

## Controls

On a fresh start, the candle tells a short story. Touch the flame when the ring appears to blow it out, or wait a few seconds. The lower-right skip button takes you straight to the breath. As the baby settles, the candle remembers the feel of that tiny hand. Follow the pointing hand as four arcs close in. Hold while the gold ring fills. When the hand traces gold arrows, drag in that direction or keep holding for assistance. As you hold, the room warms and the view opens up. Some of that space stays in view when you let go. Lift when the mint hand opens and rises from the glass.

* Touch the scene, click, press Space or Enter, or use the bottom face button on a controller. A short tap is enough for some gestures. With Toggle hold, press again to release. An early release is safe. If the child wobbles while walking or learning to ride, you can reach back in straight away.
* Watch for an outstretched hand. A glimmer and then a moving guide will appear if you wait. **Show hints immediately** skips the pause. Shrinking arcs invite a touch. A gold ring fills during holds and drags. Follow the arrows to drag. A rising open palm and an expanding ripple mean lift. Supported phones give two short vibrations. With touch or pen input the active guide moves clear of your finger. Visual hints can be switched off independently of the lighting. Reduce motion keeps the four gestures still and disables widening on contact. Reduce flicker also softens the light change.
* Move with WASD, arrows or the left stick. Holding from a distance can bring the parent into reach. Some short gestures play through after a touch.
* Drag sideways to rock the baby. Pause your finger on either side to keep the baby there. Holding without moving lets the parent set the rhythm. Lift when the palm opens to settle the baby back into the crib. Tap or brush across the window stars to play eight notes. Each suggested star turns mint when you play it. Follow the gold light to the next note, or try a variation while you hold. Space, Enter and the controller’s bottom button play the next suggested note. A steady hold also works. Pull the ball back and lift your finger to roll it. Slide the train along the floor in either direction. Tap a block or crayon, or use Q and E. Sweep upwards to lift a block. Push diagonally forward to help the bicycle gather speed. A small stroke while holding hands in the hospital moves the joined hands. Drag on the paper to draw together. When packing, sweep up to lift each keepsake, then down to set it in the box.
* Use the controller D-pad to navigate settings, A to activate and B to go back. The bumpers select colours, blocks or album photos. Press Esc, P, controller Start or tap the upper right corner for settings and the family album. Use M to mute. Photographs can be downloaded separately or together. After completing the story you can revisit moments from the title menu album.
* Choose **Starting parent** before a new game. Father is the default. **Child grows up to be a** sets the grown child’s role separately. That child becomes the parent when you continue into the next generation. At the bedside, you can keep holding through the final breath or let go. The candle speaks by default once the browser permits audio. **Extra candle lines** brings back four observations during the tea, farewell and final nursery scenes. Settings include optional subtitles, separate voice volume, a narration switch, toggle hold, reduced motion and reduced flicker. The story can be played silently.

## Source

Use Node.js 22 with npm and Python 3. Run these commands from the repository root.

    cd src
    npm ci
    python3 build.py

The build writes index.html in the repository root. Run **python3 jam.py** from src to update the upload archive. With Chromium and Python Playwright installed, run **python3 browser_checks.py --nursery** from src to exercise the real opening, rapid taps on the stars and three reloads. Edit game.js for the scenes, animation, camera, sound and chapter logic. The menus are in shell.html. See [the design notes](DESIGN.md) and [asset credits](CREDITS.md).

The candle’s opening uses a small Three.js scene behind the table. The selected starting parent rocks the sleeping baby in a glider. **src/vigil.js** renders the family in soft focus before the game draws steam and the flame. Reduced motion holds the chair still. The chapter one baby keeps the interactive hand and arm rig.

The supplied **baby.glb** has already been converted to **src/vigil-infant.json** for offline play. To repeat the conversion with the original file, install NumPy and run **python3 bake_vigil.py path/to/baby.glb** from **src**. Run **python3 vigil_check.py** after building to check both parents’ arm reach, swaddle contact, seated posture, reduced motion, lighting and framing in Chromium.

The father and mother use fitted meshes in **src/parents.json**. **src/parents.js** maps their bones to the same poses that drive the palms, eyes and feet. The animation solver keeps the elbow outside the ribs as a hand crosses the chest. A joint halfway around the bend helps retain the shape of the sleeve. The ends of the mother’s hair hang from the nape, and the skirt falls around the knees when she crouches. Both models are embedded in the page. A normal build needs no modelling tools or GLB files.

The starting parent ages from 25 to 55. The chapter ages in **src/parents.js** drive posture, hair colour, facial detail and skin roughness. **src/skin.js** adds a single-pass approximation of subsurface scattering to the Three.js physical lighting model. The shader uses local thickness to let more warm light through ears and fingertips. A separate mask preserves the smooth eyes and brows over the faceted faces.

To repeat the asset conversion, install NumPy, SciPy and Pillow and run the following command from src with the seven original Tripo exports in the indicated order. The converter expects their original topology and orientation. It samples the textures, fits the clothes and writes the skin weights and geometry to parents.json.

    python3 bake_parents.py mother.glb dress.glb flats.glb jumper.glb trousers.glb shoes.glb father.glb

Run **python3 browser_checks.py** in src after building and packaging with **python3 jam.py**. It verifies the ZIP matches the standalone page and checks immediate keyboard input after resume, replay through Settings, exporting a partially damaged album, title controls at four sizes, keyboard and simulated gamepad navigation, audio settings, unavailable storage, missing WebGL, touch cancellation, graphics loss and recovery. These Chromium checks use emulation for touch and controller input. Run **python3 browser_checks.py --nursery --feel** to check saved notes, first-frame responses, overlapping holds, release outside the canvas and a full song by key, tap and swipe.

With the Python Playwright package and Chromium on PATH, run **python3 regression.py** from src. The tests cover both hospital routes, early releases, the window stars, train clearance, the drawing and lunchbox handoffs, pedal contact, the seated pose, saddle support, both handlebar grips, high-five contact duration, all 70 audio decodes and peaks, chapter music, subtitles, eight album moments and continuation into another generation. The nursery check samples two-handed support, elbow speed and height, sleeve clearance above the rail and the resting position at 60 Hz. The family checks validate both fitted meshes, skin weights and joints. They follow the light through all eight chapters and the closing nursery, including footfalls, the solo ride and the transfer to the newborn. The camera checks sample chapter openings on desktop and portrait screens, including the position of each visible character in the street and living room. The cue replay checks that the family rooms fit their original plot, the neighbourhood grows around the home but stays out of the hospital, and mobile guides stay clear of the player’s thumb, and the nursery test checks that the newborn releases the grip. Both walks check palm separation while the characters are holding hands. It also checks that global light rises during a hold and settles after release with visual hints disabled. Add **cues** for an extra run driven by gesture hints with narration off, plus a packing and grip test at 30, 60 and 120 Hz, or **export** to render an example album. The cue suite also checks rocking at 30, 60 and 144 Hz with a 100 ms hitch, hand contact during a stumble, an early eye rub and repeated notes with Reduce motion on. The motion checks in the cue suite track shoulder direction, elbow speed, forearm clearance and the positions of fitted elbow vertices at 30 and 60 Hz. They also check the first walking grip against the toddler’s temple, the hand on the teapot and both characters’ knees and shoes around the moving box. The cue suite also checks that the child initiates contact, rebuilds all six block orders unaided and that the two nurseries share their opening notes. It plays the hospital both ways on each route, including a continuous hold. The build uses the finished candle backdrop in src/title.webp. Run **python3 bake.py** only to export the original 3D reference to title-reference.webp.

For a character pass, run **python3 regression.py cues** from **src**. The 30 and 60 Hz playthroughs check that every scheduled action in each visited stage runs. Both count three separate claps after the tower falls, time the high five, and follow each shoe around the carton on the walk back from the empty chair. During the train, tea and packing chapters the tests also measure the posed fabric against the original mesh. An edge longer than three times its resting length flags a weighting problem even when all the joints are in range.

The character pass checks both seated figures against the three moving couch cushions at every simulation step. It samples the adult garment mesh, the teenager’s leg contours, both actors’ palms and seated shoe heights. It checks the forward lean during the sit, the reach for the cup handle, the resting head, and the hand clasp. It also checks the eye rub at the first steps, bicycle support, the school gate and the moving door. Test failures identify the rate, chapter, stage, action and time when available.

For a visual check, watch the sit from a low angle and from the game camera. Look at the backs of the knees, the underside of the dress, the palms above the lap and the feet while the bodies lean. Repeat for both first parents. In the next chapter, check each keepsake through the doorway and follow the return walk past the couch. Numeric checks can miss visible collisions.

Run **python3 narration.py** from src to replay both routes in Chromium. Speech runs at normal speed while quiet intervals advance in simulation steps. This checks all 39 recordings across both keepsake choices and both narration settings, early contact, captions, pause and album interruptions, the quiet hospital and the ending.

[View an example album with story spoilers](family-album.jpg)

## Recording the candle

All audio is pre-recorded with ElevenLabs. The game includes 39 voice recordings from Adam Stone, five instrumental pieces from Eleven Music, four pitched samples and 22 effects and ambiences. The playable build needs no key or network access. Building, testing and playing spend no credits.

The optional ElevenLabs narration tool runs locally from **src** with Node 22.9 or later and the development dependencies installed by **npm ci**.

Set **ELEVENLABS_API_KEY** in your environment or the ignored **src/.env** file. Use **npx -y @elevenlabs/cli@latest onboard check --env-path .env** to check setup. Never commit a key or include it in HTML. The default voice is Adam Stone – Smooth and Relaxed (`auq43ws1oslv0tO4BDa7`). The first release line uses Eleven v3 with a sad delivery and a pause after “sometimes”. The remaining lines use Eleven Multilingual v2. **ELEVENLABS_VOICE_ID** and **ELEVENLABS_MODEL_ID** override those defaults.

* **npm run voice -- night** renders one line to **src/.narration/**. Use any ID in **candle.json**.
* **npm run voice -- --all** renders the script and stages a complete **.narration/sounds.json**, preserving the score and effects. Both commands use ElevenLabs credits for uncached takes. Matching takes are reused.
* Trim excess silence after the last word of the first release take. Match the current game at about −21.5 LUFS integrated per line, or −22.5 LUFS for the quietest lines. Measure the encoded MP3 and keep true peaks below −3.5 dBTP. The browser sums the voice, music and echo through a shared soft limiter. The regression suite checks both volume sliders at maximum. Review the takes, timing, usage rights and credits before replacing **src/sounds.json** with the staged bank. Keep **candle.json** in sync with the audio and update the narration credit in **shell.html** and **CREDITS.md**. Rebuild and run the regression checks before publishing.
