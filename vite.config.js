import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';
import fs from 'fs';

// Custom plugin to ensure manifest.json is copied to dist
function copyManifestPlugin() {
  return {
    name: 'copy-manifest',
    closeBundle() {
      const src = resolve(__dirname, 'manifest.json');
      const dest = resolve(__dirname, 'dist', 'manifest.json');
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest);
        console.log('✓ Copied manifest.json to dist/');
      }
    }
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    copyManifestPlugin()
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        sidepanel: resolve(__dirname, 'index.html')
      },
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]'
      }
    }
  }
});
