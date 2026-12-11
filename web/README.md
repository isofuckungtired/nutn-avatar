# 南大分身 NUTN Avatar — Web Demo

依根目錄 `README.md` 的專案需求，製作的純前端網頁版示範。無需建置步驟，可直接以靜態網站部署（GitHub Pages）。

**線上示範：** https://isofuckungtired.github.io/nutn-avatar/

> 這是學生專案的概念驗證，不是正式上架產品。原專案以 Unity 6 + AR Foundation + ARCore Geospatial + Firebase 開發；本 Web 版重現主要互動流程，資料僅存在瀏覽器 `localStorage`。

## 已實作功能

| 需求 | Web 版實作 |
| --- | --- |
| AR 化身留言 | 相機畫面（可選）＋方位模擬 AR 視角；附近 300 公尺留言依方位排列，可點擊化身查看 |
| 化身捏製 | SVG 圖層組合：5 種髮型、4 種服裝、5 種配件、4 組配色，可隨機與即時預覽 |
| 探索地圖 | 抽象校園地圖、留言聚合圖釘、依距離／最新／熱門／我的排序 |
| 訊息回覆 | 留言詳情、按讚、留言串回覆、分享連結、刪除自己的留言 |
| 內容審核 | 新留言預設「審核中」僅自己可見，附「模擬審核通過」按鈕（示範 Cloud Functions） |
| 地理圍籬 | 教室、宿舍、廁所、行政區、施工區不可留言 |
| 校內信箱 | `@nutn.edu.tw` / `@mail.nutn.edu.tw` 驗證，另有訪客試玩 |
| 塗鴉躲貓貓 | 25 秒限時找化身小遊戲，含計分與最佳紀錄（README 標示為規劃中玩法） |

## 技術

- 原生 HTML / CSS / JavaScript（ES Modules），零依賴、零建置
- SVG 化身與抽象地圖
- `localStorage` 資料層（`js/store.js`），可替換為 Firestore
- 相機：`getUserMedia`；方位：`DeviceOrientationEvent`（需 HTTPS 與使用者授權）
- PWA manifest（可加入手機主畫面）

## 本機預覽

專案使用 ES Modules，需透過 HTTP 伺服器開啟（不可直接雙擊 `index.html`）：

```bash
cd web
node serve.mjs
# 開啟 http://localhost:8080
```

或使用 `npx serve web`。Windows 上的 `python -m http.server` 可能把 `.js` 回傳成 `text/plain`，導致模組載入失敗。

## 部署

推送 `main` 分支後，GitHub Actions（`.github/workflows/pages.yml`）會自動將 `web/` 部署到 GitHub Pages。

## 與正式版的差異

- 無真實 GPS／ARCore Geospatial 錨定，地圖與座標皆為示意。
- 無 Firebase 後端、無跨裝置同步；換裝置或清除瀏覽器資料即遺失。
- 內容審核、信箱驗證為前端模擬，不具實際安全保證。
- AR 化身以 2D 卡片呈現，尚未使用 3D 模型。
