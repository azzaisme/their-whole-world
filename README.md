# Their Whole World

![Their Whole World — the nursery](nursery.png)

[View the family album from a playthrough](family-album.jpg) · Contains story spoilers.

A short, wordless, single-player 3D story about being there as your child grows up. Open **index.html** in a recent browser with WebGL 2 enabled. A mouse, touchscreen or keyboard is enough. The file includes all code, sounds and graphics. No account, installation or network connection is required.

## Play

Start at the candle. The first moments of darkness are intentional. Watch the hands, the child's gaze and the rings.

* Hold a mouse button, touch the scene, or hold Space or Enter to approach and interact. A shrinking ring invites a hold. A ring with outward arrows asks you to release. A new invitation sometimes requires a fresh press. You can release early and try again.
* Use WASD or the arrow keys to move during free movement. During guided actions the parent walks to the right place automatically.
* Move across the nursery stars or use left and right while holding to vary the notes. The melody comes back later.
* Choose the next block with the mouse or touchscreen, or cycle with Q and E before holding. After the child builds, hold to draw together. Drag on the paper to add marks, and release to keep the picture.
* Release at the school gate. When the child turns around, hold to wave back. On the bicycle ride, release once the child is steady, then wave as they return.
* Use Escape, P or the pause icon for controls, audio, toggle hold, reduced camera and scenery motion, reduced flicker and the story variant. Select the variant before entering the hospital. M toggles sound. Basic gamepad support uses left stick, the bottom face button and Start.
* There are no scores or failures. Walk, wait and linger at your own pace.

## Photographs and checkpoints

The album is available at the title and from pause. Click a thumbnail or use left and right to browse. Save an individual photo or export the album as a JPG. Once you finish, open the album from the title to play from an unlocked chapter. Playing again replaces photographs as you revisit those moments.

Chapter checkpoints, settings, drawings, photographs and melodies use local browser storage when available. These are specific to the browser and address. Some browsers restrict saving when opening an HTML file from disk. Keep the exported photographs separately.

## Source and checks

Use Node.js 22 or newer with npm and Python 3. From the repository root run these commands.

    cd src
    npm ci
    python3 build.py

The build places the standalone game in index.html. Edit src/game.js and src/shell.html. The bundled HTML includes licenses for Three.js and Cormorant Garamond. The game generates the scenery and sound. The candle title uses a still life rendered from the same 3D models, with flame and particles animated live. The WebP is included for offline startup. To regenerate it, install Python Playwright and Chromium, then run python3 bake.py before building.

For the optional scripted regression check, install the Python Playwright package and Chromium. Run the following command from src.

    python3 regression.py

This drives both hospital variants through the story and checks all eight photo triggers using a simulated clock. Add the argument export to render an example album to family.jpg. The checks do not measure human play time or replace testing on physical devices.

This edition is condensed. An automated pass that responds immediately takes around four minutes of game time. Performance depends on the browser and graphics hardware.
