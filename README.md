# 腦力學院 Brain School

在手機瀏覽器上就能玩的腦力小遊戲合集，專門考驗記憶力。打開網頁就能玩，不用下載。

## 玩法

| 玩法 | 說明 | 狀態 |
| --- | --- | --- |
| 翻翻樂 | 翻開兩張牌，找出成對的圖案 | 開發中 |

之後會陸續加入更多記憶力玩法。

## 開發

技術：Vite + 原生 TypeScript，不用前端框架；遊戲區的繪圖與特效用 PixiJS 8（MIT），進遊戲才載入。需要 Node.js 22 以上。

```bash
npm install
npm run dev      # 開發伺服器，手機要連的話加 -- --host
npm run build    # 型別檢查 + 建置到 dist/
npm run preview  # 預覽建置結果
```

- 每個玩法放在 `src/games/<game-id>/`，介面定義在 `src/games/types.ts`，在 `src/games/registry.ts` 登記後就會出現在大廳。
- 介面文字放在 `src/i18n/`，繁中與英文各一份。

### 部署

push 到 `main` 會由 GitHub Actions（`.github/workflows/deploy.yml`）建置並部署到 GitHub Pages。PR 只跑建置檢查。
第一次使用前，要到 repo 的 **Settings → Pages**，把 **Source** 設成 **GitHub Actions**。

## 授權

- **程式碼**：MIT License，詳見 [LICENSE](LICENSE)。
- **美術、音效等素材**：除非另有標示，保留所有權利，不在 MIT 授權範圍內。詳見 [ASSETS_LICENSE.md](ASSETS_LICENSE.md)。
- 「腦力學院」名稱與 logo 不在授權範圍內。
