import { defineConfig } from 'vite';

// 用相對路徑，讓網站放在 GitHub Pages 的 /<repo>/ 子路徑下也能正常載入。
export default defineConfig({
  base: './',
});
