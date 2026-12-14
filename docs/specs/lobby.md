# 大廳與網站框架（lobby）規格

> 狀態：**草稿**，等待 Kai 確認。

## 技術選型（已定案，2026-12-14）

- Vite + 原生 TypeScript，不用前端框架或遊戲引擎。
- 畫面用 DOM + CSS，動畫用 CSS 3D transform 與 Web Animations API。
- 部署到 GitHub Pages，由 GitHub Actions 自動建置。

## 大廳

- 頁首：logo、「腦力學堂」、語言切換。
- 「選擇玩法」標題下，列出所有玩法。每個玩法是一個圓角方形 icon，下方是名稱和一句說明。
- 點 icon 進入該玩法的遊戲畫面。
- 第一版只有翻翻樂。
- 整體風格：學院風。具體排版**待定**，四個選項在設計畫布上，等 Kai 挑選。

## 遊戲畫面

- 上方有「回大廳」按鈕和玩法名稱。
- 網址用 hash 路由：大廳是 `#/`，玩法是 `#/play/<game-id>`。不存在的玩法導回大廳。
- 手機切到背景時，呼叫玩法的 `pause()`，回來時呼叫 `resume()`。

## 多語系

- 第一版支援繁體中文（zh-TW）和英文（en）。
- 預設依瀏覽器語言：中文一律顯示繁中，英文顯示英文，其他語言顯示繁中。
- 玩家手動切換後記在本機（localStorage），下次打開沿用。
- 切換語言時畫面立即更新，不用重新整理，也不會中斷遊戲。
- 每個字串都要有兩種語言，少一個 TypeScript 會編譯失敗。

## 玩法介面

每個玩法放在 `src/games/<game-id>/`，對外只匯出一個 `GameModule`（見 `src/games/types.ts`）：

- 大廳顯示用：`id`、名稱與說明的字串 key、icon SVG、主題色。
- `mount(container, ctx)` 回傳 `start` / `pause` / `resume` / `destroy` / `refreshText`。
- `ctx.reportResult({ score })` 回報成績，`ctx.exit()` 回大廳。

## 排行榜

- 共用排行榜（跨玩家）**暫不做**（2026-12-14 Kai 決定），因為需要後端。
- 改為結算時讓玩家分享戰績，細節寫在各玩法規格。
- 要不要保留本機排行榜：**待定**。

## 驗收條件

- iOS Safari、Android Chrome 直式畫面完整顯示，可點區域至少 44×44 px。
- 語言切換後，大廳與遊戲畫面的文字、`<html lang>`、網頁標題都跟著換。
- 重新整理後語言設定還在。
- push 到 main 後，GitHub Pages 自動更新。
