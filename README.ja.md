# MinaRoomMuseSpace — Mina の部屋

[繁體中文](README.md) | [English](README.en.md) | 日本語

Original concept by Donma Hsu

Muse Space：Mina が自分の部屋に住み、100 着の衣装、微動アニメーション、全画面シーンがあります。入るたびに一度だけ衣装が変わり、その後は固定、プリロード後にクロスフェードします。微動がある衣装は直接再生（1回のみ、ループなし、最後のフレームで停止）。Mina をタップして会話、メッセージ、昼/夕方/夜の切替ができます。

## 実際の動作 Sample

第66着の微動 MP4（実際に動作中のバージョン、720×1280、約6秒、1回再生して最後のフレームで停止）：

[![Mina の部屋 実際の動作 sample — 第66着](assets/sample/mina-room-sample-outfit-066.jpg)](https://github.com/minahsutw/MinaRoomMuseSpace/blob/main/assets/sample/mina-room-sample-outfit-066.mp4)

<video controls width="360" poster="assets/sample/mina-room-sample-outfit-066.jpg" src="https://raw.githubusercontent.com/minahsutw/MinaRoomMuseSpace/main/assets/sample/mina-room-sample-outfit-066.mp4"></video>

- ▶ [GitHub で sample MP4 を再生](https://github.com/minahsutw/MinaRoomMuseSpace/blob/main/assets/sample/mina-room-sample-outfit-066.mp4)
- [直接ダウンロード / raw ファイル](https://raw.githubusercontent.com/minahsutw/MinaRoomMuseSpace/main/assets/sample/mina-room-sample-outfit-066.mp4)（`assets/sample/mina-room-sample-outfit-066.mp4`）

## リソース（2026-12-19）

- 静止画：100 着、`assets/static/outfit-001.webp` … `outfit-100.webp`
- 微動 MP4：65 着、`assets/animations/outfit-NNN.mp4`（1–53、55、56、57、61–69；不足 54、58、59、60；70–100 未生成）
- カタログとプロンプト：`catalog/outfits.json`、`catalog/outfits.md`
- コード：`client/`、`server/src/`、`drizzle/`
- 詳細は `EXPORT-MANIFEST.md`。約 299 MiB、Git LFS 不要。

## インストール：このプロンプトを Muse に貼ってください

```
「Mina の部屋」Space をインストールしてください。リソースは GitHub repo にあります：
https://github.com/minahsutw/MinaRoomMuseSpace

手順：
1. この repo をダウンロードまたは clone してください（約 300 MB、静止画100枚とMP4 65本）。
2. client/、server/、drizzle/、package.json、space.json を使って fullstack TypeScript Space「Mina 的房間」を作成し、コードはそのまま使用してください。
3. assets/static/outfit-001..100.webp を Space blobs に書き込み、outfit_images 行を作成（key outfit-<id>、status=ready；1、2、3、30、50 は bundled 資產）。
4. assets/animations/ の MP4 65本を blobs に書き込み、outfit_animations 行を作成（key outfit-anim-<id>.mp4、status=ready）。不足 54、58、59、60 と 70–100 は未生成のままにし、頼まれない限り生成しないでください。
5. catalog/outfits.json で名前、ファイル、SHA-256 を確認し、静止画100着とアニメーション65着が正しく読み込まれることを確認してください。
6. Space が開けるようになったら、数と不足番号を報告してください。

Original concept by Donma Hsu。このクレジットを保持してください。
```

## 手動メモ

- プライベートデータ（メッセージ、ハート、訪問）は repo に含まれません。新規インストールは初期状態です。
- 後で不足アニメーションを追加する場合は、`catalog/outfits.json` のプロンプトで MP4 を生成し、blobs に書き込んで ready にしてください。

## ライセンス

Original concept by Donma Hsu。コードとリソースは個人インストール用。再配布時はクレジットを保持してください。
