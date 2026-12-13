// Creates the PlayCanvas app, the scene settings and the post-processing chain.

import {
    Application,
    CameraFrame,
    Color,
    Entity,
    FILLMODE_FILL_WINDOW,
    RESOLUTION_AUTO,
    PROJECTION_ORTHOGRAPHIC,
    SHADOW_PCF3_32F,
    SSAOTYPE_COMBINE,
    SSAOTYPE_LIGHTING,
    SSAOTYPE_NONE,
    TONEMAP_ACES2,
    TONEMAP_NEUTRAL,
    TONEMAP_AGX,
    Mouse,
    Keyboard,
    TouchDevice,
    ShaderChunks,
    SHADERLANGUAGE_GLSL,
    meshoptInitialize
} from 'playcanvas';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { LOOK } from './look.js';
import { Backdrop } from './backdrop.js';

/** Dev probe: the current pixel budget and scale (tools/perf.js). */
export const resolution = { read: () => null };

const TONEMAPS = { aces2: TONEMAP_ACES2, neutral: TONEMAP_NEUTRAL, agx: TONEMAP_AGX };

export function createApp(canvas) {
    // The people's figures are meshopt-compressed (tools/people/compress.sh): the decoder is bundled.
    meshoptInitialize({ decoder: MeshoptDecoder });
    const app = new Application(canvas, {
        mouse: new Mouse(canvas),
        keyboard: new Keyboard(window),
        touch: 'ontouchstart' in window ? new TouchDevice(canvas) : null,
        graphicsDeviceOptions: { antialias: false, alpha: false, preserveDrawingBuffer: false }
    });

    app.setCanvasFillMode(FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(RESOLUTION_AUTO);
    // Phones and tablets get a lower pixel ratio before the first frame; the pixel budget below
    // then caps what the post chain renders at any size.
    const coarse = matchMedia('(pointer: coarse)').matches;
    const pixelRatio = () => (app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio, coarse ? 1.25 : 2));
    pixelRatio();
    // A window dragged to a screen with another pixel ratio fires resize too: re-read it then.
    window.addEventListener('resize', () => {
        pixelRatio();
        app.resizeCanvas();
    });

    const scene = app.scene;
    scene.ambientLight = LOOK.ambient.clone();
    scene.exposure = LOOK.post.exposure;
    scene.lighting.shadowsEnabled = true;
    scene.lighting.cookiesEnabled = true;
    scene.lighting.cookieAtlasResolution = 1024;
    scene.lighting.shadowAtlasResolution = 4096;
    scene.lighting.shadowType = SHADOW_PCF3_32F;
    scene.lighting.maxLightsPerCell = 8;

    orthoSsao(app.graphicsDevice);
    app.start();
    return app;
}

/**
 * The engine's SSAO rebuilds view-space positions for a perspective camera, so on our
 * orthographic camera flat floors bend and occlude themselves (grain everywhere). Swap in the
 * orthographic reconstruction whenever the engine installs its SSAO chunk. uOrthoSize is the
 * view height in world units, set each frame by createCamera.
 */
function orthoSsao(device) {
    const chunks = ShaderChunks.get(device, SHADERLANGUAGE_GLSL);
    const set = chunks.set.bind(chunks);
    chunks.set = (name, code) => {
        if (name === 'ssaoPS') {
            const fixed = code
                .replace('uniform float uAspect;', 'uniform float uAspect;\n\tuniform float uOrthoSize;')
                .replace('return vec3((0.5 - uv) * vec2(uAspect, 1.0) * linearDepth, linearDepth);', 'return vec3((0.5 - uv) * vec2(uAspect, 1.0) * uOrthoSize, linearDepth);')
                .replace('float ssDiskRadius = -(uProjectionScaleRadius / origin.z);', 'float ssDiskRadius = uProjectionScaleRadius / (0.5 * uOrthoSize);');
            if ((fixed.match(/uOrthoSize/g) ?? []).length === 3) code = fixed;
            else console.warn('SSAO: orthographic patch did not apply; engine chunk changed');
        }
        return set(name, code);
    };
}

export function createCamera(app) {
    const camera = new Entity('camera');
    camera.addComponent('camera', {
        projection: PROJECTION_ORTHOGRAPHIC,
        orthoHeight: LOOK.camera.orthoHeightTight,
        clearColor: LOOK.background,
        nearClip: 1,
        farClip: 80
    });
    app.root.addChild(camera);

    const frame = new CameraFrame(app, camera.camera);
    const p = LOOK.post;
    frame.rendering.toneMapping = TONEMAPS[p.toneMapping] ?? TONEMAP_ACES2;
    frame.rendering.samples = 4;
    frame.rendering.sharpness = 0;

    frame.bloom.intensity = p.bloom.intensity;
    frame.bloom.threshold = p.bloom.threshold;
    frame.bloom.blurLevel = p.bloom.blurLevel;

    frame.vignette.intensity = p.vignette.intensity;
    frame.vignette.inner = p.vignette.inner;
    frame.vignette.outer = p.vignette.outer;
    frame.vignette.curvature = p.vignette.curvature;
    frame.vignette.color = new Color(0, 0, 0);

    frame.dof.enabled = true;
    frame.dof.nearBlur = p.dof.nearBlur;
    frame.dof.focusRange = p.dof.focusRange;
    frame.dof.blurRadius = p.dof.blurRadius;
    frame.dof.highQuality = false; // the tilt-shift is soft anyway; half-resolution costs far less
    frame.dof.focusDistance = LOOK.camera.distance;

    const ao = p.ssao;
    frame.ssao.type = { combine: SSAOTYPE_COMBINE, lighting: SSAOTYPE_LIGHTING }[ao.type] ?? SSAOTYPE_NONE;
    frame.ssao.intensity = ao.intensity;
    frame.ssao.radius = ao.radius;
    frame.ssao.samples = ao.samples;
    frame.ssao.power = ao.power;
    frame.ssao.minAngle = ao.minAngle;
    frame.ssao.scale = ao.scale;
    frame.ssao.blurEnabled = ao.blur;

    frame.grading.enabled = true;
    frame.grading.saturation = p.grading.saturation;
    frame.grading.contrast = p.grading.contrast;
    frame.grading.brightness = p.grading.brightness;
    if (p.grading.tint) frame.grading.tint = p.grading.tint;

    frame.update();

    // The orthographic SSAO patch needs the view height in world units.
    const orthoSize = app.graphicsDevice.scope.resolve('uOrthoSize');
    app.on('prerender', () => orthoSize.setValue(2 * camera.camera.orthoHeight));
    // Resolution (Phase G2): the scene renders at the canvas's own pixels (CSS size x device pixel
    // ratio, capped in createApp) up to LOOK.render.pixels, with nothing stretched. Only a screen
    // bigger than that (a 4K monitor at full ratio) renders smaller and is scaled up. A machine
    // that cannot keep up (LOOK.render.governor) steps the budget down, never below minPixels,
    // and never back up in the same session, so the picture does not pump.
    const R = LOOK.render;
    let pixels = R.pixels;
    const budget = () => {
        const { width, height } = app.graphicsDevice;
        const scale = Math.min(1, Math.sqrt(pixels / Math.max(1, width * height)));
        const r = Math.round(scale * 100) / 100;
        if (frame.rendering.renderTargetScale !== r) {
            frame.rendering.renderTargetScale = r;
            frame.update();
        }
    };
    budget();
    app.graphicsDevice.on('resizecanvas', budget);
    const G = R.governor;
    let slow = 0, seen = 0, wait = G.settle;
    app.on('update', dt => {
        // Real frame time only: manualTime tests and paused tabs give no reading.
        if (!(dt > 0 && dt < 0.5) || app.timeScale === 0) return;
        if ((wait -= dt) > 0) return;
        seen++;
        if (dt > 1 / G.minFps) slow++;
        if (seen < G.window) return;
        const { width, height } = app.graphicsDevice;
        if (slow / seen > G.share && pixels > R.minPixels && width * height > R.minPixels) {
            pixels = Math.max(R.minPixels, Math.min(pixels, width * height) * G.step);
            budget();
            wait = G.settle;
        }
        slow = seen = 0;
    });
    resolution.read = () => ({ pixels, scale: frame.rendering.renderTargetScale });
    const backdrop = new Backdrop(app, camera);
    return { camera, frame, backdrop };
}
