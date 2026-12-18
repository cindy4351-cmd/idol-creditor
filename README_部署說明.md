# 偶像債權人 Idol Creditor — 自己架站版

這個資料夾就是完整的 App，可以放到任何靜態網站空間，用手機瀏覽器開啟。

## 資料存在哪裡
- 每個人的儲值紀錄、日記、照片都只存在**自己手機的瀏覽器**裡（localStorage＋IndexedDB），不會上傳到任何伺服器，朋友之間互相看不到。
- 換手機或清除瀏覽器資料前，到「我的 › 資料管理 › 完整備份」下載備份檔；新手機開啟後按「匯入」即可還原（含照片）。
- 在獨立網址版中，DM 截圖辨識／翻譯等需要 Claude 的功能無法使用，會自動改成手動輸入。

## 免費架站（擇一）
**GitHub Pages**
1. 登入 GitHub → New repository（例如 `idol-creditor`）。
2. 「Add file › Upload files」，把這個資料夾裡的**所有檔案與資料夾**拖進去 → Commit。
3. Settings › Pages › Source 選 `Deploy from a branch`，Branch 選 `main`、資料夾 `/ (root)` → Save。
4. 約 1 分鐘後網址會是 `https://你的帳號.github.io/idol-creditor/`。

**Netlify Drop**：打開 https://app.netlify.com/drop ，把整個資料夾拖進去，會得到一個網址。

## 加到手機主畫面
- iPhone（Safari）：分享 → 加入主畫面。
- Android（Chrome）：右上角 ⋮ → 加到主畫面／安裝應用程式。
開啟後就像一般 App，沒網路時也能打開。

## 更新
拿到新版資料夾後，把檔案重新上傳覆蓋（GitHub：Upload files 覆蓋後 Commit；Netlify：重新拖一次）。
大家的資料存在各自手機，更新程式**不會**清掉資料。手機下次連網開啟時就會載入新版。
