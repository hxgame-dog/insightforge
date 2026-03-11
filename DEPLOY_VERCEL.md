# InsightForge 部署到 Vercel

## 1. 环境变量（必填）

在 Vercel 项目 **Settings → Environment Variables** 中添加：

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `DATABASE_URL` | PostgreSQL 连接串（Neon/Supabase） | `postgresql://user:pass@ep-xxx.neon.tech/insightforge?sslmode=require` |
| `DIRECT_URL` | 直连 URL（与 DATABASE_URL 相同或同库） | 同上 |

- 生产/预览环境都勾选。
- 部署前就要填好，否则 Prisma 构建会报错。

## 2. 部署方式

### 方式 A：GitHub 一键部署（推荐）

1. 打开 [vercel.com](https://vercel.com) 并登录。
2. **Add New → Project**，选择仓库 `hxgame-dog/insightforge`。
3. 在 **Environment Variables** 里添加上述 `DATABASE_URL`、`DIRECT_URL`。
4. 点击 **Deploy**，等待完成。

### 方式 B：Vercel CLI

```bash
# 安装 CLI（未安装时）
npm i -g vercel

# 登录（首次）
vercel login

# 在项目根目录执行
vercel --prod
```

按提示关联或新建项目，并在 Vercel 网页端为该项目配置好 `DATABASE_URL`、`DIRECT_URL` 后重新部署。

## 3. 首次部署后

1. 在 Vercel 提供的域名打开应用。
2. 若使用 Neon/Supabase，在本地或 CI 对**生产库**执行一次迁移（仅首次）：
   ```bash
   DATABASE_URL="你的生产库连接串" npx prisma db push
   ```
   或使用 Neon/Supabase 控制台执行 SQL。

## 4. 说明

- **Gemini API Key** 由用户在前端「模型设置」里填写并保存在浏览器，无需在 Vercel 配置。
- Vercel 运行在海外，可直接访问 Google API，无需代理。
