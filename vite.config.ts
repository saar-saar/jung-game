import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained index.html: it opens from disk, needs no server and calls nothing.
export default defineConfig({ base: './', plugins: [viteSingleFile()], build: { target: 'es2022' } });
