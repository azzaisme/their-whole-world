import { defineConfig } from 'vite';

// base './' so the build works from any folder, which is how itch.io serves HTML5 games.
export default defineConfig({
    base: './',
    server: { host: true },
    build: { target: 'es2022', chunkSizeWarningLimit: 4000 }
});
