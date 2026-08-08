# FitCoach 教練助手 🎂

呢個係送俾健身教練嘅生日禮物——一個可以安裝喺 iPhone 主畫面嘅網頁應用程式（PWA）。唔使 App Store、唔使 Apple 開發者帳號，免費離線都用得。

## 功能

- 學員管理：新增、編輯、刪除學員，記錄電話、訓練目標、開始日期、備註同相片
- 訓練紀錄：每次訓練嘅類型、時長、動作、組數、次數、重量、RPE、備註
- 進度追蹤：記錄體重、體脂、胸/腰/臀圍、手臂、大腿，仲有體重趨勢圖
- 首頁儀表板：學員總數、本週/本月訓練次數、一週未練嘅學員
- 離線可用：加入主畫面之後冇網絡都用得
- 私隱安全：所有資料只儲存喺部電話，唔會上傳去任何伺服器
- 資料備份：一鍵匯出 / 匯入 JSON 檔案

## 喺 iPhone 安裝（免費）

1. 將呢個 `fitcoach-app` folder 上線（見下面「免費上線」）
2. 用 iPhone 嘅 **Safari** 打開個網址
3. 按底部「分享」按鈕（⬆️）
4. 揀「加入主畫面」→「新增」
5. 完成！主畫面會出現 FitCoach 圖示，好似普通 App 咁用，離線都得

## 免費上線方法

### 方法 A：GitHub Pages（推薦）

1. 開 [GitHub.com](https://github.com) 帳號 → New repository，例如叫 `fitcoach`
2. 將 `fitcoach-app` 入面**所有檔案**（包括 js/、icons/ 資料夾）上傳到 repository
3. Settings → Pages → Build and deployment → Source 揀「Deploy from a branch」→ Branch 揀 `main` / `root` → Save
4. 等 1–2 分鐘，得到網址：`https://你的帳號.github.io/fitcoach/`
5. 用 Safari 打開 → 加入主畫面

### 方法 B：Netlify Drop

1. 開 [netlify.com/drop](https://app.netlify.com/drop)
2. 將成個 `fitcoach-app` folder 拖入去
3. 即刻得到網址（建議開個免費帳號，個網址先會長期有效）

## 備份資料

- 設定頁 →「匯出備份」：下載 JSON 檔案
- 換電話或者想還原：「匯入備份」揀返個 JSON 檔案

## 自訂

- 設定頁可以改「教練稱呼」（例如教練個名），首頁同生日訊息會自動更新
- 想改生日訊息或者 App 名，直接改 `index.html` 入面嘅文字就得

## 本地測試（唔建議用嚟安裝，因為 iPhone 安裝需要 HTTPS）

```powershell
cd fitcoach-app
python -m http.server 8080
```

然後用瀏覽器開 `http://localhost:8080`
