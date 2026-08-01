import { defineConfig } from 'vite';

export default defineConfig({
  // 使用相对路径，适配 GitHub Pages 子目录部署
  base: './',
  server: {
    port: 3000,
    open: true,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
});
