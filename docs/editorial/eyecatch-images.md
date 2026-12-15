# 共通アイキャッチ画像一覧

2026年12月15日登録。記事化の選定ルールは [記事化プロンプト v20261215](https://github.com/urayasu-portal/urayasu-research/blob/main/config/article-writing-prompt.md) 第6節を参照する。

## 施設・エリア・ディズニー関連の13枚

運営者が指定した共通イメージ画像。元画像の構図を保ち、幅1280pxのJPEGへ縮小・圧縮した。すべて約200KB。KBは1,000バイトとして記載する。

新規記事では対象に合う画像を選び、`cover.image` に公開パスを記載する。記載例は `/images/posts/newcoast-shinurayasu-common.jpg`。画像ファイルはリポジトリの `static/images/posts/` に置く。

| 対象 | ファイル | 公開パス | 寸法 | 容量 |
|---|---|---|---|---:|
| ニューコースト新浦安 | [newcoast-shinurayasu-common.jpg](../../static/images/posts/newcoast-shinurayasu-common.jpg) | `/images/posts/newcoast-shinurayasu-common.jpg` | 1280×720 | 202.2 KB |
| イクスピアリ | [ikspiari-common.jpg](../../static/images/posts/ikspiari-common.jpg) | `/images/posts/ikspiari-common.jpg` | 1280×720 | 197.9 KB |
| イオン新浦安 | [aeon-shinurayasu-common.jpg](../../static/images/posts/aeon-shinurayasu-common.jpg) | `/images/posts/aeon-shinurayasu-common.jpg` | 1280×720 | 200.1 KB |
| モナ新浦安 | [mona-shinurayasu-common.jpg](../../static/images/posts/mona-shinurayasu-common.jpg) | `/images/posts/mona-shinurayasu-common.jpg` | 1280×720 | 202.8 KB |
| アトレ新浦安 | [atre-shinurayasu-common.jpg](../../static/images/posts/atre-shinurayasu-common.jpg) | `/images/posts/atre-shinurayasu-common.jpg` | 1280×720 | 203.0 KB |
| ソコラ南行徳 | [socola-minamigyotoku-common.jpg](../../static/images/posts/socola-minamigyotoku-common.jpg) | `/images/posts/socola-minamigyotoku-common.jpg` | 1280×720 | 198.2 KB |
| 妙典エリア | [myoden-area-common.jpg](../../static/images/posts/myoden-area-common.jpg) | `/images/posts/myoden-area-common.jpg` | 1280×720 | 198.8 KB |
| 行徳エリア | [gyotoku-area-common.jpg](../../static/images/posts/gyotoku-area-common.jpg) | `/images/posts/gyotoku-area-common.jpg` | 1280×721 | 200.0 KB |
| 南行徳エリア | [minamigyotoku-area-common.jpg](../../static/images/posts/minamigyotoku-area-common.jpg) | `/images/posts/minamigyotoku-area-common.jpg` | 1280×721 | 202.2 KB |
| 浦安駅エリア | [urayasu-station-area-common.jpg](../../static/images/posts/urayasu-station-area-common.jpg) | `/images/posts/urayasu-station-area-common.jpg` | 1280×720 | 201.2 KB |
| 東京ディズニーリゾート | [tokyo-disney-resort-common.jpg](../../static/images/posts/tokyo-disney-resort-common.jpg) | `/images/posts/tokyo-disney-resort-common.jpg` | 1280×720 | 202.6 KB |
| 東京ディズニーランド | [tokyo-disneyland-common.jpg](../../static/images/posts/tokyo-disneyland-common.jpg) | `/images/posts/tokyo-disneyland-common.jpg` | 1280×720 | 197.2 KB |
| 東京ディズニーシー | [tokyo-disneysea-common.jpg](../../static/images/posts/tokyo-disneysea-common.jpg) | `/images/posts/tokyo-disneysea-common.jpg` | 1280×720 | 202.7 KB |

合計容量は2,608,892バイト。元の13枚の合計47,291,699バイトから約94.5%削減した。

これらの共通画像は施設やエリアを紹介するイメージとして使用する。記事に書く当日の状況・店舗構成・イベント内容の根拠には使わない。使用した新規記事の本文冒頭に、対象に応じて「※アイキャッチは施設・エリアを紹介するイメージ画像です（AI生成）。」などの注記を1回入れる。

## 既存チームロゴ3点

登録済みのロゴを同じパスで再利用する。すべて200KB未満。今回の再圧縮・上書きは行っていない。

| 対象 | 記事で指定する公開パス | 容量 |
|---|---|---:|
| ブリオベッカ | `/images/posts/burio.jpg` | 37.1 KB |
| バルドラール浦安のプリメーロ・ラス・ボニータス | `/images/posts/bardral.jpg` | 70.1 KB |
| 浦安D-Rocks | `/images/posts/d-rocks.png` | 121.7 KB |

試合結果では上記のロゴを最優先する。公式イベント・お知らせで適切な公式画像がある場合は、その画像を使える。バルドラールのトップチーム以外には通常のスポーツ用画像を使う。

## 記事への反映

```yaml
cover:
  image: "/images/posts/newcoast-shinurayasu-common.jpg"
  alt: "ニューコースト新浦安の共通イメージ画像"
```

画像選定は編集者メモと実際の記事ファイルを一致させる。`cover.thumb` や `cover.bodyImage` がある場合、記事カードや本文で別画像が優先されるため、新規記事の雛形から不要な指定を持ち越さない。現行テーマでは `cover.alt` は主な表示画像のaltに使われず記事タイトルが使われ、`cover.caption` は表示されない。本文に必要な注記を記載する。

既存記事の画像は維持する。既存の `newcoast-shinurayasu-cover.webp` を含め、従来の画像ファイルは上書きしない。

## カテゴリ別の既存表示

テーマ画像がない場合は記事化プロンプトの既存カテゴリ指定に従う。カテゴリ用ファイルは `static/images/categories/` にある。現行テーマの本文・記事カードではカテゴリ色とアイコンによる代替表示になる場合があり、この登録に伴うテンプレートの変更は行っていない。

## 登録データ

登録した画像と参照パスの対応を確認し、JPEGとして開けること・容量・寸法を検査した。以下は圧縮後ファイルのSHA-256。

| ファイル | SHA-256 |
|---|---|
| `newcoast-shinurayasu-common.jpg` | `437d9f25a00621d069f859213e759f235806e50f9d83d96065e8f89748c79557` |
| `ikspiari-common.jpg` | `2e383fbd889b04f0c2e708e129d5d6b130ab04ff702a023903d99f8efef0c0d3` |
| `aeon-shinurayasu-common.jpg` | `97d9ac5085fb28e7054d69dfccd731b1bce72175ccb356a23298911bfe33396e` |
| `mona-shinurayasu-common.jpg` | `dd143b21290d8dbb783a434d75d255f1aab8d73d367b860162a6689e4a55a9ba` |
| `atre-shinurayasu-common.jpg` | `4b775566ab5109d4f458199fd177d419de896e1753e21253c2fda4b02709ec4d` |
| `socola-minamigyotoku-common.jpg` | `619978ee5ae8c8e532d443e352c991c0ce4571fe6d77584d2968086fab2f32d1` |
| `myoden-area-common.jpg` | `5645ce5c23772fafffe201afcbbd4c687076f373e67630be9359758a355f2b5a` |
| `gyotoku-area-common.jpg` | `4c83326eae11d94c214a39b8e74be39822a73e77b298bf257bf71724c3f5616c` |
| `minamigyotoku-area-common.jpg` | `1c2ffa73a77027f802efa392b6c12b9a3315f7544cac2995bebae692bef48223` |
| `urayasu-station-area-common.jpg` | `5965ae6f16b5aa57f8fe4724de4ee3f2884f540dd3205405e618227169c6539d` |
| `tokyo-disney-resort-common.jpg` | `1e76dd225bb83e1377feaabe0a55a9fff28d20573a877d1d1e9daff507c45580` |
| `tokyo-disneyland-common.jpg` | `e878d7a507d2c0b1590648affb471d5fb271a6375e9d5d4b1f3166a2fc107310` |
| `tokyo-disneysea-common.jpg` | `1be2ce4312ad837f963c141453753c3822784fe53f989f70639122f15ea59ca0` |
