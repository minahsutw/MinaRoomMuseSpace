# MinaRoomMuseSpace — Mina 的房間

繁體中文 | [English](README.en.md) | [日本語](README.ja.md)

Original concept by Donma Hsu

一個 Muse Space：Mina 住在自己的房間裡，100 套穿搭、微動畫版本、全螢幕場景。
每次進入自動換一套（換一套後固定，預載後交叉淡入），有微動的套裝直接播放動畫版
（播一次、不循環、停在最後一格），可以點 Mina 對話、留言、切換白天/黃昏/夜晚。

## 實際運行 Sample

第 66 套「鋼灰開源娘」微動 MP4（實際運行中版本，720×1280，約 6 秒，播一次停格）：

[![Mina 房間實際運行 sample — 第 66 套](assets/sample/mina-room-sample-outfit-066.jpg)](https://github.com/minahsutw/MinaRoomMuseSpace/blob/main/assets/sample/mina-room-sample-outfit-066.mp4)

<video controls width="360" poster="assets/sample/mina-room-sample-outfit-066.jpg" src="https://raw.githubusercontent.com/minahsutw/MinaRoomMuseSpace/main/assets/sample/mina-room-sample-outfit-066.mp4"></video>

- ▶ [在 GitHub 播放 sample MP4](https://github.com/minahsutw/MinaRoomMuseSpace/blob/main/assets/sample/mina-room-sample-outfit-066.mp4)
- [直接下載 / 原始檔](https://raw.githubusercontent.com/minahsutw/MinaRoomMuseSpace/main/assets/sample/mina-room-sample-outfit-066.mp4)（`assets/sample/mina-room-sample-outfit-066.mp4`）

## 資源盤點（2026-12-19）

- 靜態圖：100 套齊全，`assets/static/outfit-001.webp` … `outfit-100.webp`
- 微動 MP4：65 套，`assets/animations/outfit-NNN.mp4`
  （1–53、55、56、57、61–69；缺 54、58、59、60，70–100 尚未生成，缺的套裝顯示靜態圖）
- 目錄與提示詞：`catalog/outfits.json`、`catalog/outfits.md`
  （100 套名稱、風格、台詞、小動作、電視節目、靜態/微動提示詞、檔案對應與 SHA-256）
- 程式碼：`client/`（React 前端）、`server/src/`（actions / outfits / schema）、`drizzle/`（migrations）
- 詳細清單見 `EXPORT-MANIFEST.md`。總大小約 299 MiB，不需 Git LFS。

## 安裝方式：把下面提示詞貼給你的 Muse

```
請幫我安裝一個「Mina 的房間」Space，資源在 GitHub repo:
https://github.com/minahsutw/MinaRoomMuseSpace

步驟:
1. 下載或 clone 這個 repo（約 300 MB，含 100 張靜態圖與 65 支微動 MP4）。
2. 用 repo 內的 client/、server/、drizzle/、package.json、space.json 建立一個
   fullstack TypeScript Space（名稱「Mina 的房間」），程式碼原樣使用，不要改功能。
3. 把 assets/static/outfit-001..100.webp 寫入 Space 的 blobs，
   並在 DB 的 outfit_images 建對應列（key 為 outfit-<id>，status=ready；
   第 1、2、3、30、50 套是 bundled 資產，已在 client/src/assets/，依程式既有邏輯處理）。
4. 把 assets/animations/ 的 65 支 MP4 寫入 blobs，
   並在 outfit_animations 建對應列（key 為 outfit-anim-<id>.mp4，status=ready）。
   缺號 54、58、59、60 與 70–100 沒有 MP4，維持「微動待生成」即可，不要自己生成補上，
   除非我另外要求。
5. 對照 catalog/outfits.json 核對每套的名稱、檔案與 SHA-256，確認 100 套靜態、
   65 套動態都正確載入，衣櫃進度顯示正確、沒有缺號誤報。
6. 完成後告訴我 Space 已可開啟，並盤點靜態/動態套數與缺號。

Original concept by Donma Hsu，保留這個署名。
```

## 手動安裝重點

- 程式碼放 Space 根目錄；`package.json` 內的 `@hatch/space-sdk` 等版本為範本，
  安裝時由 Muse runtime 適配。
- 私人資料（留言、愛心、來訪紀錄）不在 repo 內，新安裝是全新房間狀態。
- 之後補齊微動：依 `catalog/outfits.json` 內的微動提示詞生成 MP4，
  寫入 blobs 並把該套 `outfit_animations` 設為 ready 即可。

## 授權

Original concept by Donma Hsu。程式碼與資源供個人安裝使用，轉載請保留署名。
