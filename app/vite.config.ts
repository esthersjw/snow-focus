import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 构建成一个独立的 index.html（脚本、样式、图片、字体全部内联），
// Mac 应用直接用 file:// 打开它；声音文件放在 public/sounds，原样拷到 dist/sounds
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { target: 'safari15', assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 5000 },
});
