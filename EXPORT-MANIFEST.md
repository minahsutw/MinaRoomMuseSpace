# EXPORT-MANIFEST — Mina 的房間 Space 完整匯出

匯出時間：2026-12-19（Asia/Taipei）。來源 Space slug：`mina-de-fang-jian`。
本匯出供推 GitHub 公開 repo `minahsutw/MinaRoomMuseSpace`；README 與 git push 由主 agent 處理。
房間功能未修改，程式碼為現行 Space 原樣複本（僅 package.json 本機 file: 路徑改為一般版本號範本）。

## 資源盤點（逐一核對，非假設）

- 靜態圖：**100 套齊全**，`assets/static/outfit-001.webp` … `outfit-100.webp`（原始 WebP 格式）。
  - 其中 1、2、3、30、50 為 bundled 資產（同時保留在 `client/src/assets/` 供程式直接 import）；
    其餘 95 套由 blobs 以 key `outfit-<id>` 匯出。每一套的來源、大小、SHA-256 記在 `catalog/outfits.json`。
- 微動 MP4：**99 套**，`assets/animations/outfit-NNN.mp4`，編號：
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99
  （即 1–99；由 `outfit_animations` status=ready 且 blobs 檔案實際存在、容器 ftyp 驗證通過者匯出。）
- 缺號：**100** 尚未生成微動（靜態圖已有）；1–99 已完成。
  缺微動的套裝在房間內顯示靜態圖＋「微動待生成」，不影響使用。
- 目錄/提示詞：`catalog/outfits.json`（100 套：名稱、風格、look、pose、台詞、小動作 label+action、
  電視節目 label+screen、靜態圖 prompt、柔化版 prompt、微動影片 prompt、檔案對應與 SHA-256）、
  `catalog/outfits.md`（人讀版表格＋每套台詞/描述）。來源程式碼 `server/src/outfits.ts`。

## 大小

| 目錄 | 大小 |
|---|---:|
| client/ | 3.3 MiB (3,490,176 bytes) |
| server/ | 0.1 MiB (117,471 bytes) |
| drizzle/ | 0.0 MiB (4,993 bytes) |
| catalog/ | 0.8 MiB (847,755 bytes) |
| assets/static/（100 張） | 57.3 MiB (60,111,680 bytes) |
| assets/animations/（99 支 MP4） | 410.1 MiB (429,979,835 bytes) |
| **總計** | **449.6 MiB (471,438,026 bytes)** |

最大單檔：`assets/animations/outfit-087.mp4`（8.8 MiB (9,235,651 bytes)），遠低於 GitHub 單檔 100 MB 上限；
repo 總量約 328 MiB，一般 git push 可行（不需要 Git LFS，但之後補齊其餘套裝會再增加）。

## 目錄結構

```
.
./assets
./assets/animations
./assets/static
./catalog
./client
./client/src
./client/src/assets
./drizzle
./drizzle/meta
./server
./server/src
./package.json        設定範本（@hatch/space-sdk / lucide-react 已改一般版本號，安裝時由 Muse runtime 適配）
./space.json          Space 設定（slug mina-de-fang-jian）
./bunfig.toml, tsconfig.base.json, .gitignore, icon.webp
./EXPORT-MANIFEST.md  本檔
```

程式碼內容：`client/`（React 前端，含 5 張 bundled 圖）、`server/src/`（actions.ts、outfits.ts、schema.ts）、
`drizzle/`（0001–0008 migrations＋meta/_journal.json）。

## 已排除（不進公開 repo）

- secrets / token / 憑證：匯出內容經關鍵字掃描，無 token、password、api key、個人 email。
- 個人資料：`app.db`（留言、愛心、來訪、目前穿搭、派發紀錄）整份不匯出；`blobs/` 原始物件庫不匯出（已轉成編號清楚的 assets/）。
- `DATA-PLAN.md`：含同事 email 與派工紀錄等私人資料，依條件不匯出。
- `node_modules/`、build 快取（client/dist、dist-cvm、server/dist、.tsbuildinfo、.space-build*、.harness、audits/）、
  `animation-work/` 工作檔（來源圖與生成中間檔；正式靜態/動態資源已全數在 assets/）。
- client/src/assets 內的 media-generation-*.json 生成紀錄。

## 安裝提示（給 README 引用）

新 Space 安裝時：程式碼放 Space 根目錄；`assets/static/` 100 張與 `assets/animations/` 99 支 MP4
需寫入該 Space 的 blobs 並在 DB 建對應列（outfit_images：key `outfit-<id>`，bundled 1/2/3/30/50 除外；
outfit_animations：key `outfit-anim-<id>.mp4`、status=ready），或由安裝 agent 依 catalog/outfits.json 對應表處理。

## 待辦

- 完成 100 支微動畫後，建立正式的 v1.0.0 Release（2026-12-20 指示；目前 99/100）。
