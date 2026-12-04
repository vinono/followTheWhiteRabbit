# 照片存储策略

## 结论

不要把 `media/` 提交到 Git，也不要把摄影原件放进网站的公开目录。

采用两个逻辑区域：

| 区域 | 内容 | 可见性 |
| --- | --- | --- |
| 相机 / Instagram 导出的原文件 | 未压缩的源照片 | 私有，保存在项目之外，不上传 |
| Vercel Blob 公开存储 | 供展览显示的 JPEG 衍生图 | 公开 URL 读取 |

线上使用 Vercel Blob（Store 名 `follow-the-white-rabbit-blob`，ID `store_FloJtwwb5PiCb5h0`，区域 HND1）。它适合小型静态摄影展：文件不进 Git，由 Vercel CDN 直接交付，不需要数据库或媒体服务。存储基数址：

```text
https://flojtwwb5picb5h0.public.blob.vercel-storage.com
```

## 本地开发

`media/` 是被 `.gitignore` 排除的本地展示衍生图目录。开发时，`/api/artwork/<key>` 只读这个目录，因此克隆代码的人即使没有照片也不会把它们误提交。相机或平台导出的源原件应保存在这个项目之外的私有位置。

作品数据只保存稳定对象键，例如：

```ts
"17940891781080539.jpg"
```

不保存机器路径，也不保存会失效的第三方链接。

## 发布时切换

在 Vercel 项目的 Production 环境变量中设置（不要带结尾斜杠）：

```bash
NEXT_PUBLIC_MEDIA_BASE_URL=https://flojtwwb5picb5h0.public.blob.vercel-storage.com
```

页面会自动从：

```text
/api/artwork/17940891781080539.jpg
```

切换到：

```text
https://flojtwwb5picb5h0.public.blob.vercel-storage.com/17940891781080539.jpg
```

无需修改组件或把图片加入 Git。

## 新增或替换作品

1. 把处理好的展示图放进本地 `media/`，文件名与 `content/artworks.ts` 里的 key 一致。
2. 用同一文件名上传到 Blob 存储，key 必须完全一致。
3. 线上只上传 `content/artworks.ts` 中列出的 key；不要批量上传整个本地 `media/` 目录。

上传方式任选其一：

- **Vercel 控制台**：Storage → `follow-the-white-rabbit-blob` → Manage Blobs → Upload。
- **`@vercel/blob` SDK**：使用项目环境变量里的 `BLOB_READ_WRITE_TOKEN`，设置 `access: "public"`、`addRandomSuffix: false`、`cacheControlMaxAge: 2592000`。

上传后用 `curl -I` 确认对象返回 `200`。页面只引用 `content/artworks.ts` 中列出的 key，缺图时该作品会触发加载失败兜底。

## 凭证

`BLOB_READ_WRITE_TOKEN` 由连接 Blob 存储的 Vercel 项目自动注入，不要写进仓库或对话记录。需要作废时在 Store 的 Settings → Rotate Credentials 里轮换，可以选择让旧凭证延迟过期（最长 30 天），连接项目的环境变量会自动更新为新的值。

## 上传前处理

1. 保留本地原件，不覆盖。
2. 每张生成最大边 1600px 的 JPEG（质量约 82）。
3. 展示图可以公开；源原件不进 Git、不上传。

当前 17 件均使用具有固有宽高记录的 JPEG 展示衍生图。发布前逐一确认人物内容风险，只向公开存储上传 `content/artworks.ts` 中列出的 key。
