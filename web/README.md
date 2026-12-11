# 南大分身 NUTN Avatar — Web Demo v3

依根目錄 `README.md` 的專案需求，製作的純前端網頁版示範。無需建置步驟，可直接以靜態網站部署（GitHub Pages）。

**線上示範：** https://isofuckungtired.github.io/nutn-avatar/

> 這是學生專案的概念驗證，不是正式上架產品。原專案以 Unity 6 + AR Foundation + ARCore Geospatial + Firebase 開發；本 Web 版重現主要互動流程，資料僅存在瀏覽器 `localStorage`。
>
> 合作頁面中的商家、成效數字、方案報價、ROI 試算與洽詢名單**全部是示範資料**，不代表真實合作或合約。

## v3 新增：手機優先、可安裝、可治理

- **PWA 可安裝**：Service Worker 離線快取 App shell；`beforeinstallprompt` 安裝提示、iOS「加入主畫面」教學、主畫面捷徑（探索／留言／分身）。
- **手機底部 sheet**：拖曳把手關閉、背景滾動鎖定、focus trap 與返回焦點、ESC／關閉鈕、路由切換自動收合。
- **每日校園投票**：每天一題、即時結果長條圖、投票 +3 XP，並列為每日任務。
- **升級與徽章慶祝**：Canvas 彩帶、升級／解鎖卡片、觸覺回饋；尊重 `prefers-reduced-motion`。
- **內容治理後台**（`#/admin`）：待審核留言、檢舉佇列、未通過紀錄、合作洽詢名單與治理統計；可通過、退回、刪除與結案。
- **合作 ROI 試算器**：調整預算、客單價與到店率，即時估算曝光、領券、到店與營收（示範模型）。
- **合作洽詢表單**：品牌、聯絡方式、方案與需求；送出的名單會出現在治理後台（僅本機）。
- **未通過留言狀態**：使用者可區分「審核中」與「未通過」，後者可刪除重送。

## v2 功能（保留）

- **每日任務與成長**：4 項每日任務、XP、等級稱號、連續活躍天數、一鍵領取。
- **排行榜與徽章**：依 XP、留言與互動計算排名；5 種行為徽章自動解鎖。
- **校園即時簽到**：圖書館、操場、學餐等 6 個地點回報「安靜／普通／熱鬧」，+5 XP。
- **個人化探索**：搜尋、8 種分類、附近／最新／熱門／我的排序、興趣推薦。
- **收藏與分享**：收藏留言、產生分享卡片（QR 風圖案）、複製連結或原生分享。
- **匿名與檢舉**：匿名發布仍保留管理紀錄；5 種檢舉原因。
- **活動 RSVP**：校園活動報名、名額進度與提醒通知。
- **通知中心**：任務、活動與留言熱度通知，含未讀數。
- **3 步 onboarding**：校內信箱／暱稱 → 捏分身 → 選擇興趣。

## 已實作功能

| 需求 | Web 版實作 |
| --- | --- |
| AR 化身留言 | 相機畫面（可選）＋方位模擬 AR 視角；附近 300 公尺留言依方位排列，可點擊化身查看 |
| 化身捏製 | SVG 圖層組合：5 種髮型、4 種服裝、5 種配件、4 組配色，可隨機與即時預覽 |
| 探索地圖 | 抽象校園地圖、留言聚合圖釘、搜尋、分類、排序與興趣推薦 |
| 訊息回覆 | 留言詳情、按讚、收藏、留言串回覆、分享卡、檢舉、刪除自己的留言 |
| 內容審核 | 新留言預設「審核中」僅自己可見；治理後台可通過／退回／刪除並處理檢舉 |
| 地理圍籬 | 教室、宿舍、廁所、行政區、施工區不可留言 |
| 校內信箱 | `@nutn.edu.tw` / `@mail.nutn.edu.tw` 驗證，另有訪客試玩 |
| 塗鴉躲貓貓 | 25 秒限時找化身小遊戲，含計分、最佳紀錄與 XP |
| 每日任務／等級 | 任務進度、領取 XP、等級稱號、連續活躍、排行榜、徽章 |
| 即時簽到 | 6 個校園地點的人流回報與每日簽到 |
| 每日投票 | 每天一題校園投票，即時結果與 +3 XP 任務 |
| 活動與通知 | 活動列表、RSVP、通知中心與未讀提示 |
| 手機體驗 | PWA 安裝、離線快取、底部 sheet、觸覺回饋、慶祝動畫 |
| 治理後台 | 待審核、檢舉、未通過、合作名單與統計（示範） |
| 商業化展示 | 贊助商家、優惠碼、示範成效後台、ROI 試算、方案頁與洽詢表單 |

## 資料層

- 儲存 key：`nutn-avatar:web:v3`；首次載入會自動讀取舊版 `nutn-avatar:web:v2`／`v1` 並遷移。
- 舊使用者升級時，`seenBadges` 會初始化為目前已解鎖徽章，避免一次補跳所有慶祝動畫。
- 所有欄位（XP、活躍天數、興趣、收藏、任務、簽到、活動、通知、檢舉、投票、治理與洽詢）都由 `js/store.js` 統一管理。
- 之後可將 `store.js` 的讀寫替換為 Firestore，介面 API 不需大改。

## PWA 與離線

- `js/sw.js`：導覽請求 network-first、靜態資源 stale-while-revalidate，版本化快取 `nutn-avatar-v3.0.0`。
- `js/pwa.js`：註冊 Service Worker、攔截安裝提示、偵測 standalone 模式、提供 iOS 安裝說明。
- `manifest.webmanifest`：192／512／maskable 圖示與三個主畫面捷徑。
- 離線時仍可開啟 App shell；已快取的頁面與選單可正常顯示，資料以 `localStorage` 為準。

## 技術

- 原生 HTML / CSS / JavaScript（ES Modules），零依賴、零建置
- SVG 化身與抽象地圖
- `localStorage` 資料層（`js/store.js`），可替換為 Firestore
- 相機：`getUserMedia`；方位：`DeviceOrientationEvent`（需 HTTPS 與使用者授權）
- Service Worker + Web App Manifest（PWA）
- 震動：`navigator.vibrate`（不支援時自動略過）

## 本機預覽

專案使用 ES Modules 與 Service Worker，需透過 HTTP 伺服器開啟（不可直接雙擊 `index.html`）：

```bash
cd web
node serve.mjs
# 開啟 http://localhost:8080
```

或使用 `npx serve web`。Windows 上的 `python -m http.server` 可能把 `.js` 回傳成 `text/plain`，導致模組載入失敗。

## 部署

推送 `main` 分支後，GitHub Actions（`.github/workflows/pages.yml`）會自動將 `web/` 部署到 GitHub Pages。

## 產品與商業化文件

成長迴圈、商業模式、示範方案、指標與路線圖請見 [`../docs/PRODUCT.md`](../docs/PRODUCT.md)。

## 與正式版的差異

- 無真實 GPS／ARCore Geospatial 錨定，地圖與座標皆為示意。
- 無 Firebase 後端、無跨裝置同步；換裝置或清除瀏覽器資料即遺失。
- 內容審核、信箱驗證、通知、金流與核銷皆為前端模擬，治理後台只影響本機。
- 排行榜、活動、商家、後台數字與 ROI 皆為示範資料。
- AR 化身以 2D 卡片呈現，尚未使用 3D 模型。
