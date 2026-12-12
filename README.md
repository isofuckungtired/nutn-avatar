# 南大分身 NUTN Avatar

僅限國立臺南大學校園使用的擴增實境（AR）社交應用。使用者可在校園中建立專屬的 Q 版虛擬化身，將它放置在真實地點並留下訊息，其他使用者走近後能在相機畫面中看見並回覆。

> 本專案為學生自主開發的畢業研究／實作專案，非正式上架產品。

## Web 版（可立即試玩）

依本文件需求實作的純前端網頁版示範，已部署到 GitHub Pages：

- 線上試玩：<https://isofuckungtired.github.io/nutn-avatar/>
- 原始碼：`web/`（零依賴、免建置，直接以靜態網站部署）
- v1 功能：AR 視角模擬、化身捏製、探索地圖與聚合圖釘、留言／回覆／按讚、審核流程模擬、地理圍籬、校內信箱驗證、塗鴉躲貓貓小遊戲
- v2 成長功能：每日任務與 XP／等級、連續活躍、校園即時簽到、搜尋與分類、收藏、分享卡、匿名／檢舉、活動 RSVP、通知中心、排行榜與徽章
- v2 商業化展示：校園合作商家、優惠碼、示範成效後台、三種合作方案與洽詢頁（所有數字與報價均為示範）
- v3 手機優先：PWA 安裝與離線快取、底部 sheet 手勢、每日校園投票、升級／徽章慶祝動畫、內容治理後台、合作 ROI 試算與洽詢表單
- v4 後端與治理：可切換本機／Firebase 後端、雲端帳號與同步、角色權限、自動內容標記與申訴、優惠券領取／核銷、合作商家後台、名單 pipeline 與 CSV 匯出
- 說明文件：[`web/README.md`](web/README.md)
- 產品與商業化規劃：[`docs/PRODUCT.md`](docs/PRODUCT.md)

## 功能

- **AR 化身留言**：以相機將虛擬化身與訊息錨定在真實校園座標上（ARCore Geospatial API）。
- **化身捏製**：組合式設計（髮型／服裝／配件／配色），第一版採 2D 立繪呈現。
- **探索地圖**：以抽象地圖瀏覽校園內的留言熱點，圖釘依留言數聚合。
- **訊息回覆**：留言串式介面，附近使用者可即時回覆、按讚。
- **每日任務與簽到**：完成任務、簽到與互動累積 XP，解鎖等級、徽章與排行榜。
- **校園活動與通知**：活動報名、名額進度、通知中心與未讀提示。
- **校園合作**：贊助商家曝光、優惠碼與示範成效後台，驗證校園商業模式。
- **塗鴉躲貓貓小遊戲**：限定區域的偽裝捉迷藏玩法，Web 版已提供試玩。

## 技術棧

| 項目 | 採用方案 |
| --- | --- |
| 引擎 | Unity 6 LTS |
| AR 框架 | AR Foundation（ARCore / ARKit 共用同一份程式） |
| 定位錨定 | ARCore Extensions — Geospatial API |
| 後端 | Firebase（Authentication、Firestore、Cloud Functions） |
| UI | UI Toolkit（或 uGUI，二擇一） |

## 開發環境需求

- Unity 6 LTS，已安裝 Android Build Support（含 OpenJDK、Android SDK/NDK）
- 支援 ARCore 的 Android 裝置，或支援 ARKit 的 iPhone（iOS 打包需 Mac + Xcode）
- Google Cloud 專案（已啟用 ARCore API、Geospatial API）
- Firebase 專案（已啟用 Authentication、Firestore、Functions）

## 快速開始

1. 用 Unity Hub 開啟本專案，確認編輯器版本與 Unity 6 LTS 一致。
2. Package Manager 確認已安裝：AR Foundation、Google ARCore XR Plug-in、ARCore Extensions（需另行下載套件包安裝，不在預設 Registry 內）。
3. 將 Firebase 主控台下載的 `google-services.json`（Android）／`GoogleService-Info.plist`（iOS）放入 `Assets/` 根目錄。
   **這兩個檔案含有專案金鑰，請勿提交到公開版本庫**，已在 `.gitignore` 中排除。
4. 在 `ARCore Extensions` 元件的 Inspector 填入 Geospatial API 金鑰。
5. Edit → Project Settings → XR Plug-in Management，Android 分頁勾選 ARCore。
6. Build and Run 到實機測試（AR 功能無法在編輯器 Play 模式中完整預覽）。

## 專案結構

```
Assets/
  Scenes/Main.unity        單一場景架構，各畫面以 UI Panel 切換
  Scripts/
    Data/                  資料類別（AvatarConfig, Note, Reply）
    AR/                    Geospatial 錨定、AR 畫面邏輯
    Avatar/                化身渲染與捏製
    Backend/               Firebase 讀寫封裝
    UI/                    各畫面控制器
  Prefabs/
    Avatar/                化身容器與部件
    UI/                    訊息泡泡、地點卡片等
  Data/
    AvatarParts/           ScriptableObject 部件庫
```

## 資料與隱私

- 相機畫面不上傳，僅上傳化身設定、文字留言與座標。
- 留言預設 `Approved = false`，須經 Cloud Functions 審核通過才會被其他使用者查到。
- 地理圍籬排除教室、宿舍、廁所、行政辦公區與施工區。
- 使用校內信箱登入，介面僅顯示暱稱。

## 已知限制 / 待辦

- [ ] 校園各候選地點的 Geospatial 定位精度尚待現場逐點測試確認。
- [ ] 校內信箱登入（目前以匿名登入作為開發期替代方案）。
- [ ] 內容審核的關鍵字規則與頻率限制（Cloud Functions）。
- [ ] 塗鴉躲貓貓小遊戲尚未排入開發主線。

## 參考文件

專案的完整系統架構、資料模型、各畫面實作細節與 Unity 逐步建置指南，請見團隊內部的《校園 AR 社交 App——Unity 實作指南》；UI 視覺設計稿另見設計檔案。
