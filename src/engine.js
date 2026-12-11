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
    TONEMAP_ACES2,
    TONEMAP_NEUTRAL,
    TONEMAP_AGX,
    Mouse,
    Keyboard,
    TouchDevice
} from 'playcanvas';
import { LOOK } from './look.js';

const TONEMAPS = { aces2: TONEMAP_ACES2, neutral: TONEMAP_NEUTRAL, agx: TONEMAP_AGX };

export function createApp(canvas) {
    const app = new Application(canvas, {
        mouse: new Mouse(canvas),
        keyboard: new Keyboard(window),
        touch: 'ontouchstart' in window ? new TouchDevice(canvas) : null,
        graphicsDeviceOptions: { antialias: false, alpha: false, preserveDrawingBuffer: false }
    });

    app.setCanvasFillMode(FILLMODE_FILL_WINDOW);
    app.setCanvasResolution(RESOLUTION_AUTO);
    app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio, 2);
    window.addEventListener('resize', () => app.resizeCanvas());

    const scene = app.scene;
    scene.ambientLight = LOOK.ambient.clone();
    scene.exposure = LOOK.post.exposure;
    scene.lighting.shadowsEnabled = true;
    scene.lighting.cookiesEnabled = false;
    scene.lighting.shadowAtlasResolution = 2048;
    scene.lighting.shadowType = SHADOW_PCF3_32F;
    scene.lighting.maxLightsPerCell = 8;

    app.start();
    return app;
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
    frame.dof.highQuality = true;
    frame.dof.focusDistance = LOOK.camera.distance;

    frame.grading.enabled = true;
    frame.grading.saturation = p.grading.saturation;
    frame.grading.contrast = p.grading.contrast;
    frame.grading.brightness = p.grading.brightness;

    frame.update();
    return { camera, frame };
}
