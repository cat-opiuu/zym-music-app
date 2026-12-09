# 接口文档（zym_interface.md）

> 姓名：赵予萌 | 学号：24002120219
> 后端：Node.js + Express，端口 8219，统一响应格式 `{ "code": 0, "message": "提示信息", "data": {} }`

---

## 2026-12-07 14:30 | AI 聊天接口

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/chat` |
| HTTP 方法 | POST |
| 说明 | 代理硅基流动 Chat Completions 接口，返回 AI 回复 |
| 修改时间 | 2026-12-07 14:30 |

### 请求参数（JSON Body）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| messages | Array | 是 | 对话消息数组，元素为 `{ role, content }`，role 取 `system` / `user` / `assistant` |

请求示例：

```json
{
  "messages": [
    { "role": "system", "content": "你是酷小狗，酷狗音乐的AI智能助手。" },
    { "role": "user", "content": "你好，介绍一下你自己" }
  ]
}
```

### 响应格式

成功示例：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "reply": "你好，我是酷小狗，酷狗音乐的 AI 智能助手，可以陪你聊音乐、推荐歌曲。"
  }
}
```

失败示例：

```json
{
  "code": 1,
  "message": "messages 不能为空",
  "data": {}
}
```

```json
{
  "code": 401,
  "message": "AI 服务调用失败",
  "data": {}
}
```

### 错误码说明

| code | 含义 |
| --- | --- |
| 0 | 成功 |
| 1 | messages 参数为空 |
| 2 | 未配置 SILICONFLOW_API_KEY |
| 401/429/5xx | 硅基流动接口返回的错误状态码 |
| 500 | 请求硅基流动时发生异常 |

### 环境变量（backend/.env）

```
PORT=8219
SILICONFLOW_API_KEY=<硅基流动 API Key>
SILICONFLOW_MODEL=Qwen/Qwen2.5-7B-Instruct

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=<本机 MySQL root 密码>
DB_NAME=zym_music
```

---

## 2026-12-07 16:40 | 数据库业务接口（用户 / 分类 / 歌曲 / 评论 / 统计）

> 本批接口全部以 `/api/` 为前缀，统一响应 `{ code, message, data }`，`code = 0` 成功；失败时 `data` 为 `null`。
> 数据来自 MySQL `zym_music` 库（见 `zym_database.md`）。

### 公共约定

**鉴权**：登录/注册成功后返回 `token`，需要登录的接口在请求头带上

```
Authorization: Bearer <token>
```

**错误码**

| code | 含义 |
| --- | --- |
| 0 | 成功 |
| 1 | 参数不合法（必填为空、格式错误、长度越界） |
| 2 | 数据已存在（手机号已注册、分类重名） |
| 3 | 数据不存在 |
| 4 | 关联数据不存在 / 密码错误 |
| 5 | 原密码不正确 |
| 6 | 用户不存在 |
| 401 | 未登录或 token 失效 |
| 403 | 无权限（非管理员、非本人） |
| 404 | 接口不存在 |
| 500 | 服务器异常 |

**分页**：`page`（默认 1）、`size`（默认 10，上限 50），返回 `{ list, total, page, size }`。

---

### 1. 用户注册

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/user/register` |
| HTTP 方法 | POST |
| 修改时间 | 2026-12-07 16:40 |

请求参数：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| username | String | 是 | 11 位手机号，作为登录账号 |
| password | String | 是 | 6-20 位 |
| nickname | String | 否 | 昵称，不传自动生成「酷狗用户+后四位」 |

```json
{ "username": "13900000666", "password": "abc123456", "nickname": "听歌的猫" }
```

响应（注册后直接返回登录态）：

```json
{
  "code": 0,
  "message": "注册成功",
  "data": {
    "token": "eyJ1aWQiOjksInJvbGUiOjAsImV4cCI6MTc2NTU4NDAwMH0.9f2c...",
    "user": {
      "zym_user_id": 9,
      "zym_username": "13900000666",
      "zym_nickname": "酷狗用户0666",
      "zym_avatar": "images/zym_avatar_1.svg",
      "zym_role": 0,
      "zym_created_at": "2026-12-07 16:41:02"
    }
  }
}
```

失败：`{"code":2,"message":"该手机号已注册，请直接登录","data":{}}`

### 2. 用户登录

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/user/login` |
| HTTP 方法 | POST |
| 修改时间 | 2026-12-07 16:40 |

```json
{ "username": "admin", "password": "123456" }
```

响应同注册（`token` + `user`）。密码错误返回 `code = 4`，账号不存在返回 `code = 3`。

> 测试账号：`admin / 123456`（管理员），`13800000001 ~ 13800000007 / 123456`（普通用户）。

### 3. 当前登录用户

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/user/me` |
| HTTP 方法 | GET |
| 鉴权 | 需要 |
| 修改时间 | 2026-12-07 16:40 |

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "zym_user_id": 1, "zym_username": "admin", "zym_nickname": "管理员",
    "zym_avatar": "images/zym_avatar_1.svg", "zym_role": 1,
    "zym_created_at": "2026-12-07 16:00:00"
  }
}
```

### 4. 修改我的资料

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/user/me` |
| HTTP 方法 | PUT |
| 鉴权 | 需要 |
| 修改时间 | 2026-12-07 16:40 |

请求参数（都选填，改密码必须同时传 `oldPassword`）：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| nickname | String | 新昵称 |
| avatar | String | 新头像路径 |
| oldPassword | String | 原密码 |
| newPassword | String | 新密码，6-20 位 |

```json
{ "nickname": "新昵称", "oldPassword": "123456", "newPassword": "654321" }
```

响应：`data` 为更新后的用户对象。原密码不正确返回 `code = 5`。

### 5. 用户列表（后台，分页 + 搜索）

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/user/list?page=1&size=10&keyword=138` |
| HTTP 方法 | GET |
| 鉴权 | 需要，仅管理员 |
| 修改时间 | 2026-12-07 16:40 |

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| page / size | Number | 分页 |
| keyword | String | 按账号或昵称模糊搜索，可空 |

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      { "zym_user_id": 2, "zym_username": "13800000001", "zym_nickname": "听歌的猫",
        "zym_avatar": "images/zym_avatar_2.svg", "zym_role": 0, "zym_created_at": "2026-12-07 16:00:00" }
    ],
    "total": 7, "page": 1, "size": 3
  }
}
```

### 6. 删除用户（后台）

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/user/:id` |
| HTTP 方法 | DELETE |
| 鉴权 | 需要，仅管理员 |
| 修改时间 | 2026-12-07 16:40 |

响应：`{"code":0,"message":"删除成功","data":{"zym_user_id":9}}`
该用户的评论会随外键级联删除；不能删当前登录的管理员自己（`code = 1`）。

---

### 7. 分类列表

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/category/list` |
| HTTP 方法 | GET |
| 修改时间 | 2026-12-07 16:40 |

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      { "zym_category_id": 1, "zym_name": "华语", "zym_sort": 1, "zym_song_count": 4 },
      { "zym_category_id": 3, "zym_name": "DJ", "zym_sort": 3, "zym_song_count": 0 }
    ],
    "total": 8
  }
}
```

### 8. 新增 / 修改 / 删除分类（后台）

| 接口路径 | 方法 | 鉴权 | 参数 |
| --- | --- | --- | --- |
| `/api/category` | POST | 管理员 | `{ "name": "自测分类", "sort": 99 }` |
| `/api/category/:id` | PUT | 管理员 | `{ "name": "改名", "sort": 5 }`（都可选） |
| `/api/category/:id` | DELETE | 管理员 | 无 |

修改时间：2026-12-07 16:40

```json
{ "code": 0, "message": "新增成功", "data": { "zym_category_id": 9 } }
```

> 删除分类不会删歌曲，歌曲的分类会被置空（外键 `ON DELETE SET NULL`）。

---

### 9. 歌曲列表（分页 + 搜索 + 分类筛选 + 排序）

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/song/list?page=1&size=10&keyword=周杰伦&categoryId=1&sort=hot` |
| HTTP 方法 | GET |
| 修改时间 | 2026-12-07 16:40 |

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| page / size | Number | 分页 |
| keyword | String | 歌名 / 歌手 / 专辑模糊搜索 |
| categoryId | Number | 分类筛选 |
| sort | String | `hot` 按播放量、`new` 按入库时间、不传按 ID |

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      { "zym_song_id": 6, "zym_title": "晴天", "zym_artist": "周杰伦", "zym_album": "叶惠美",
        "zym_tag": "青春回忆", "zym_cover": "images/zym_cover_3.svg",
        "zym_audio_url": "/audio/zym_qing_tian.mp3", "zym_duration": 269,
        "zym_play_count": 512880, "zym_category_id": 1, "zym_category_name": "华语",
        "zym_created_at": "2026-12-07 16:00:00" }
    ],
    "total": 10, "page": 1, "size": 3
  }
}
```

### 10. 歌曲详情

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/song/detail/:id` |
| HTTP 方法 | GET |
| 修改时间 | 2026-12-07 16:40 |

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "zym_song_id": 4, "zym_title": "走马", "zym_artist": "陈粒", "zym_album": "小梦大半",
    "zym_tag": "民谣里的江湖气", "zym_cover": "images/zym_cover_1.svg",
    "zym_audio_url": "/audio/zym_zou_ma.mp3", "zym_duration": 251,
    "zym_play_count": 305212, "zym_category_id": 6, "zym_category_name": "民谣",
    "zym_created_at": "2026-12-07 16:00:00", "zym_comment_count": 3
  }
}
```

### 11. 播放计数

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/song/:id/play` |
| HTTP 方法 | POST |
| 修改时间 | 2026-12-07 16:40 |

响应：`{"code":0,"message":"播放量已更新","data":{"zym_song_id":4,"zym_play_count":305212}}`

### 12. 新增 / 修改 / 删除歌曲（后台）

| 接口路径 | 方法 | 鉴权 | 参数 |
| --- | --- | --- | --- |
| `/api/song` | POST | 管理员 | `title`（必填）、`artist`、`album`、`tag`、`cover`、`audioUrl`、`duration`、`categoryId` |
| `/api/song/:id` | PUT | 管理员 | 上面任一字段，传哪个改哪个；`categoryId` 传 0 表示取消分类 |
| `/api/song/:id` | DELETE | 管理员 | 无，歌曲下评论级联删除 |

修改时间：2026-12-07 16:40

```json
{ "title": "自测歌曲", "artist": "测试歌手", "album": "测试专辑", "tag": "自测",
  "cover": "images/zym_cover_1.svg", "audioUrl": "/audio/zym_test.mp3",
  "duration": 180, "categoryId": 9 }
```

响应：`{"code":0,"message":"新增成功","data":{"zym_song_id":11}}`

---

### 13. 某首歌的评论列表

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/comment/list?songId=4&page=1&size=10` |
| HTTP 方法 | GET |
| 修改时间 | 2026-12-07 16:40 |

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      { "zym_comment_id": 2, "zym_song_id": 4, "zym_user_id": 3,
        "zym_content": "陈粒的声音一开口就有江湖气，副歌部分太上头了。",
        "zym_like_count": 98, "zym_parent_id": null,
        "zym_created_at": "2026-12-07 16:00:00",
        "zym_nickname": "夜曲收藏家", "zym_avatar": "images/zym_avatar_3.svg",
        "zym_reply_count": 1 }
    ],
    "total": 3, "page": 1, "size": 5
  }
}
```

一级评论排在前面，回复的 `zym_parent_id` 不为空。

### 14. 发表评论 / 回复

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/comment` |
| HTTP 方法 | POST |
| 鉴权 | 需要 |
| 修改时间 | 2026-12-07 16:40 |

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| songId | Number | 是 | 歌曲ID |
| content | String | 是 | 最多 500 字 |
| parentId | Number | 否 | 回复某条评论时传，形成二级回复 |

```json
{ "songId": 4, "content": "接口自测：这条评论应当被删除", "parentId": null }
```

响应：`{"code":0,"message":"评论成功","data":{"zym_comment_id":12}}`

### 15. 删除评论 / 点赞

| 接口路径 | 方法 | 鉴权 | 说明 |
| --- | --- | --- | --- |
| `/api/comment/:id` | DELETE | 需要 | 只能删自己的，管理员可删任意一条 |
| `/api/comment/:id/like` | POST | 不需要 | 点赞数 +1 |

修改时间：2026-12-07 16:40

```json
{ "code": 0, "message": "点赞成功", "data": { "zym_comment_id": 2, "zym_like_count": 99 } }
```

---

### 16. 仪表盘统计

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/stats/overview` |
| HTTP 方法 | GET |
| 鉴权 | 需要，仅管理员 |
| 修改时间 | 2026-12-07 16:40 |

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "zym_total": { "zym_user": 8, "zym_song": 10, "zym_category": 8, "zym_comment": 10, "zym_play": 3158082 },
    "zym_topSongs": [
      { "zym_song_id": 6, "zym_title": "晴天", "zym_artist": "周杰伦", "zym_play_count": 512880 }
    ],
    "zym_categoryDist": [ { "zym_name": "华语", "zym_song_count": 4 } ],
    "zym_commentTrend": [ { "zym_day": "2026-12-01", "zym_count": 0 }, { "zym_day": "2026-12-07", "zym_count": 10 } ],
    "zym_userTrend": [ { "zym_day": "2026-12-01", "zym_count": 0 } ]
  }
}
```

`zym_commentTrend` / `zym_userTrend` 固定返回近 7 天，没有数据的天补 0，图表可直接用。

---

## 2026-12-07 18:20 | 用户注册 / 登录接口升级（用户名 + 手机号 + 邮箱）

登录页、注册页已接入真实接口：注册成功直接返回 `token`，前端写入 `localStorage`；
刷新页面后带 `Authorization: Bearer <token>` 调 `/api/user/me` 校验，保持登录状态。
密码仍以 SHA-256 哈希入库（`zym_util.js` 的 `zym_sha256`），不存明文。

### 17. 用户注册（升级）

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/user/register` |
| HTTP 方法 | POST |
| 修改时间 | 2026-12-07 18:20 |

| 字段 | 类型 | 必填 | 校验规则 |
| --- | --- | --- | --- |
| username | String | 是 | 用户名：`^[a-zA-Z][a-zA-Z0-9_]{3,15}$`，4-16 位，字母开头 |
| phone | String | 是 | 手机号：`^1[3-9]\d{9}$`，唯一 |
| email | String | 否 | 邮箱：`^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$` |
| password | String | 是 | 6-20 位，SHA-256 哈希后入库 |
| nickname | String | 否 | 不传自动生成「酷狗用户 + 手机号后四位」 |

请求示例：

```json
{
  "username": "musicfan88",
  "phone": "13912345678",
  "email": "musicfan88@example.com",
  "password": "abc12345"
}
```

成功响应（注册即登录）：

```json
{
  "code": 0,
  "message": "注册成功",
  "data": {
    "token": "eyJ1aWQiOjExLCJyb2xlIjowLCJleHAiOjE3OTcyNDQyMjN9.7c1a...",
    "user": {
      "zym_user_id": 11,
      "zym_username": "musicfan88",
      "zym_phone": "13912345678",
      "zym_email": "musicfan88@example.com",
      "zym_nickname": "酷狗用户5678",
      "zym_avatar": "images/zym_avatar_1.svg",
      "zym_role": 0,
      "zym_created_at": "2026-12-07 18:28:41"
    }
  }
}
```

失败示例：

```json
{ "code": 1, "message": "用户名需 4-16 位，以字母开头，只含字母、数字和下划线", "data": {} }
{ "code": 1, "message": "请输入正确的 11 位手机号", "data": {} }
{ "code": 1, "message": "邮箱格式不正确", "data": {} }
{ "code": 1, "message": "密码长度需为 6-20 位", "data": {} }
{ "code": 2, "message": "该手机号已注册，请直接登录", "data": {} }
{ "code": 2, "message": "该用户名已被注册", "data": {} }
```

### 18. 用户登录（升级）

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/user/login` |
| HTTP 方法 | POST |
| 修改时间 | 2026-12-07 18:20 |

`username` 字段现在支持三种账号：用户名、手机号、邮箱，后端用一条 SQL 同时匹配。

```json
{ "username": "musicfan88", "password": "abc12345" }
```

```json
{ "username": "13912345678", "password": "abc12345" }
```

响应与注册一致（`token` + `user`）。账号不存在 `code = 3`，密码错误 `code = 4`。

### 19. 当前登录用户（返回字段增加）

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/user/me` |
| HTTP 方法 | GET |
| 鉴权 | 需要 |
| 修改时间 | 2026-12-07 18:20 |

`data` 在原有字段基础上增加 `zym_phone`、`zym_email`，前端刷新时用它恢复登录态。

### 20. 修改用户（后台）

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/user/:id` |
| HTTP 方法 | PUT |
| 鉴权 | 需要（管理员 `zym_role = 1`） |
| 修改时间 | 2026-12-09 14:17 |

请求体字段均可选，至少传一项；`email` 传空字符串表示清空，`role` 只能是 0 / 1，管理员不能取消自己的管理员权限。

```json
{
  "nickname": "音乐小王子",
  "email": "music@example.com",
  "role": 0
}
```

```json
{
  "code": 0,
  "message": "修改成功",
  "data": {
    "zym_user_id": 3,
    "zym_username": "musicfan88",
    "zym_phone": "13912345678",
    "zym_email": "music@example.com",
    "zym_nickname": "音乐小王子",
    "zym_role": 0,
    "zym_created_at": "2026-12-07 16:00:00"
  }
}
```

错误返回：未登录 `401`，非管理员 `403`，参数不合法 `code = 1`，用户不存在 `code = 3`。

### 21. 歌曲搜索（列表、详情、搜索三个前台接口之一）

| 项目 | 内容 |
| --- | --- |
| 接口路径 | `/api/song/search` |
| HTTP 方法 | GET |
| 鉴权 | 不需要 |
| 修改时间 | 2026-12-09 15:45 |

请求参数（Query）：

| 参数 | 类型 | 必填 | 示例 | 说明 |
| --- | --- | --- | --- | --- |
| kw | string | 是 | 周杰伦 | 搜索关键词，匹配歌名 / 歌手 / 专辑 |
| page | number | 否 | 1 | 页码，默认 1 |
| size | number | 否 | 10 | 每页条数，默认 10，最大 50 |

请求示例：

```
GET /api/song/search?kw=周杰伦&page=1&size=10
```

响应示例：

```json
{
  "code": 0,
  "message": "成功",
  "data": {
    "list": [
      {
        "zym_song_id": 6,
        "zym_title": "晴天",
        "zym_artist": "周杰伦",
        "zym_album": "叶惠美",
        "zym_play_count": 512880,
        "zym_category_id": 1,
        "zym_category_name": "华语"
      }
    ],
    "total": 3,
    "page": 1,
    "size": 10,
    "kw": "周杰伦"
  }
}
```

错误返回：未传关键词 `code = 1`（`kw` 不能为空）。

