# Their Whole World

A floating home, eight chapters and a very opinionated candle. Raise a child from their first grip on your finger to the day they have a child of their own.

![The nursery in the opening light](nursery.png)

## Play

Download **index.html** and open it in a current WebGL 2 browser. The art, font, voice, music and effects are embedded. The game needs no account, downloads during play or installation. For hosting, **their-whole-world-itch.zip** contains the same page at the archive root. Use a resizable HTML embed with fullscreen available.

Allow about 15–25 minutes. A scripted run responding promptly to cues takes around 15½ minutes of simulated time. Actual play time depends on the player and device. The browser saves chapter checkpoints, choices, settings and photographs locally where storage is available. Stay on the same browser and site to resume. Export favourite pictures before starting another generation, as new photos replace the same album slots.

## Controls

The opening plays on its own until the baby settles. Touch the bright point as four arcs close in. A single glowing circle means keep holding. The whole room warms as you hold. When two ripples spread apart, let go.

* Touch the scene, click, press Space or Enter, or use the bottom face button on a controller. A short tap is enough for some gestures. With Toggle hold, press again to release. An early release is safe.
* Visual hints can be switched off independently of the lighting. Reduced motion keeps the same three shapes still. Reduce flicker also softens the light change.
* Move with WASD, arrows or the left stick. Holding from a distance can bring the parent into reach. Some short gestures play through after a touch.
* Move across the hanging stars to shape the lullaby. Try hiding and revealing your face, rolling the ball, guiding the train or ringing the bell. Tap a block or crayon, or use Q and E. Drag on the paper to draw together.
* Press Esc, P, controller Start or tap the upper right corner for settings and the family album. Use M to mute. Photographs can be downloaded separately or together. After completing the story you can revisit moments from the title menu album.
* Choose Mother or Father before entering the hospital. The candle speaks by default once the browser permits audio. Settings include optional subtitles, separate voice volume, a narration switch, toggle hold, reduced motion and reduced flicker. The story can be played silently.

## Source

Use Node.js 22 with npm and Python 3. Run these commands from the repository root.

    cd src
    npm ci
    python3 build.py

The build writes index.html in the repository root. Run **python3 jam.py** from src to update the upload archive. Edit game.js for the scenes, animation, camera, sound and chapter logic. The menus are in shell.html. See [the design notes](DESIGN.md) and [asset credits](CREDITS.md).

With the Python Playwright package and Chromium on PATH, run **python3 regression.py** from src. The simulated clock checks both hospital routes, early releases, joint positions, pedal contact, the seated pose, audio decoding, a subtitle cue, eight album moments and continuation into another generation. The nursery check samples two-handed support, clearance above the rail and the resting position at 60 Hz. It also checks that global light rises during a hold and settles after release with visual hints disabled. Add **cues** for an extra run driven by the three shapes with narration off, or **export** to render an example album. Run **python3 bake.py** to regenerate the candle still life before rebuilding.

[View an example album with story spoilers](family-album.jpg)
