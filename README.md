# 腦力學院 Brain School

在手機瀏覽器上就能玩的腦力小遊戲合集，專門考驗記憶力。打開網頁就能玩，不用下載。

**立即遊玩：<https://kai-tw.github.io/brain-school/>**（手機直式最佳，支援繁體中文與 English）

## 玩法

| 玩法 | 說明 | 狀態 |
| --- | --- | --- |
| 翻翻樂 | 24 張牌、12 對學院文具圖案，翻開兩張找出成對的，計時挑戰最佳紀錄 | 已上線 |

翻翻樂的特色：發牌動畫、扭轉翻牌、配對成功時魔法燒熔；真實樂器取樣的原創小步舞曲配樂與音效（可在遊戲中關閉）；過關頒發結業證書，可分享成績。最佳紀錄只存在自己的裝置上，不需要帳號。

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
- 規格在 `docs/specs/`，先定規格再實作。
- 配樂與部分音效由 `tools/audio/render_music.py` 用 VSCO 2 Community Edition（CC0）取樣算出來，用法見檔案開頭說明。素材來源記錄在 `assets/CREDITS.md`。

### 部署

push 到 `main` 會由 GitHub Actions（`.github/workflows/deploy.yml`）建置並部署到 GitHub Pages。PR 只跑建置檢查。
第一次使用前，要到 repo 的 **Settings → Pages**，把 **Source** 設成 **GitHub Actions**。

## 授權

- **程式碼**：MIT License，詳見 [LICENSE](LICENSE)。
- **美術、音效等素材**：除非另有標示，保留所有權利，不在 MIT 授權範圍內。詳見 [ASSETS_LICENSE.md](ASSETS_LICENSE.md)。
- 「腦力學院」名稱與 logo 不在授權範圍內。
