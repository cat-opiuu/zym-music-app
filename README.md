# webproject_zhaoyumeng

#### 介绍
{**以下是 Gitee 平台说明，您可以替换此简介**
Gitee 是 OSCHINA 推出的基于 Git 的代码托管平台（同时支持 SVN）。专为开发者提供稳定、高效、安全的云端软件开发协作平台
无论是个人、团队、或是企业，都能够用 Gitee 实现代码托管、项目管理、协作开发。企业项目请看 [https://gitee.com/enterprises](https://gitee.com/enterprises)}

#### 项目结构

```text
d:\三级项目\
├── index.html / list.html / detail.html
├── login.html / register.html / profile.html
├── menu.html / about.html / ai.html / admin.html
├── practice.html             # 原《高级网页设计》课堂实践首页（保留）
├── cat.html / svg005.html
├── AGENTS.md / README.md / README.en.md
├── zhaoyumeng_prompt.md
├── css/      # 10 个 zym_*.css + cat.css + svg005.css
├── js/       # 10 个 zym_*.js
├── images/   # 13 个素材
├── fonts/    # iconfont 全套（js/css/ttf/woff/woff2/json/demo）
├── data/
├── docs/     # 接口测试报告、截图与 Postman 集合
├── backend/
└── 24002120219_zhaoyumeng/   # 原中文文件夹，已改英文名
```

#### 实体设计

本项目采用 MySQL（路径 A）建库建表，库名 `zym_music`，共 4 个实体，主键均为自增无符号整数。

| 实体 | 表名 | 主键 | 说明 |
| --- | --- | --- | --- |
| 用户 | zym_user | zym_user_id | 登录、注册、鉴权 |
| 分类 | zym_category | zym_category_id | 华语、粤语、DJ、古风等 |
| 歌曲 | zym_song | zym_song_id | 首页、搜索、详情页的内容主体 |
| 评论 | zym_comment | zym_comment_id | 用户对歌曲的评论与回复 |

**主要字段**

- `zym_user`：zym_username（唯一登录账号）、zym_phone（唯一手机号）、zym_email、zym_password（SHA-256 哈希）、zym_nickname、zym_avatar、zym_role（0 普通用户 / 1 管理员）、zym_created_at
- `zym_category`：zym_name（唯一分类名）、zym_sort（排序）、zym_created_at
- `zym_song`：zym_title、zym_artist、zym_album、zym_tag、zym_cover、zym_audio_url、zym_duration、zym_play_count、zym_category_id（外键）、zym_created_at
- `zym_comment`：zym_song_id（外键）、zym_user_id（外键）、zym_content、zym_like_count、zym_parent_id（自关联回复）、zym_created_at

**关联关系**

```text
zym_user 1 ──< N zym_comment >── N 1 zym_song N ──> 1 zym_category
                    │
                    └── zym_parent_id 自关联（1 条评论 N 条回复）
```

- 分类 1 : N 歌曲：`zym_song.zym_category_id → zym_category.zym_category_id`，删除分类时置空（ON DELETE SET NULL）
- 歌曲 1 : N 评论：`zym_comment.zym_song_id → zym_song.zym_song_id`，级联删除（ON DELETE CASCADE）
- 用户 1 : N 评论：`zym_comment.zym_user_id → zym_user.zym_user_id`，级联删除（ON DELETE CASCADE）
- 评论自关联：`zym_comment.zym_parent_id → zym_comment.zym_comment_id`，用于二级回复，级联删除

建表 SQL 见 [backend/zym_database.sql](file:///d:/三级项目/backend/zym_database.sql)，执行记录见 [backend/zym_database.md](file:///d:/三级项目/backend/zym_database.md)。

#### 接口设计

所有接口以 `/api/` 为前缀，统一返回 `{ "code": 0, "message": "ok", "data": {} }`，`code = 0` 表示成功，非 0 表示失败且 `data` 为 `null`。
后台增删改接口必须携带登录 token：请求头 `Authorization: Bearer <token>`，且账号 `zym_role = 1`。

| 接口 | 方法 | 示例路径 | 说明 |
| --- | --- | --- | --- |
| 列表 | GET | /api/song/list?page=1&size=10&categoryId=1&sort=hot | 分页返回 `total` 与 `list` |
| 详情 | GET | /api/song/detail/2 | 按 id 返回单条完整数据（含分类名、评论数） |
| 搜索 | GET | /api/song/search?kw=周杰伦&page=1&size=10 | 按歌名/歌手/专辑关键词过滤并分页 |
| 登录 | POST | /api/user/login | 返回 token 与用户信息 |
| 注册 | POST | /api/user/register | 校验用户名、手机号唯一 |
| 新增歌曲 | POST | /api/song | 需携带 token（管理员） |
| 修改歌曲 | PUT | /api/song/2 | 需携带 token（管理员） |
| 删除歌曲 | DELETE | /api/song/2 | 需携带 token（管理员） |
| 分类列表 | GET | /api/category/list | 返回全部分类 |
| 新增/修改/删除分类 | POST/PUT/DELETE | /api/category、/api/category/2 | 需携带 token（管理员） |
| 评论列表 | GET | /api/comment/list?songId=4&page=1&size=10 | 某首歌的评论与回复数，分页 |
| 发表评论 | POST | /api/comment | 需携带 token |
| 用户列表 | GET | /api/user/list?page=1&size=10&keyword=admin | 需携带 token（管理员） |
| 修改/删除用户 | PUT/DELETE | /api/user/2 | 需携带 token（管理员） |
| 统计 | GET | /api/stats/overview | 需携带 token（管理员），仪表盘图表数据 |

完整请求参数与响应示例见 [backend/zym_interface.md](file:///d:/三级项目/backend/zym_interface.md)。

接口测试共 13 个用例全部通过：测试报告见 [api-test-report.md](file:///d:/三级项目/docs/api-test/api-test-report.md)，请求与响应截图见 [screenshots](file:///d:/三级项目/docs/api-test/screenshots)，可直接导入 Apifox / Postman 的集合见 [postman-collection.json](file:///d:/三级项目/docs/api-test/postman-collection.json)。

#### 软件架构
软件架构说明


#### 安装教程

1.  xxxx
2.  xxxx
3.  xxxx

#### 使用说明

1.  xxxx
2.  xxxx
3.  xxxx

#### 参与贡献

1.  Fork 本仓库
2.  新建 Feat_xxx 分支
3.  提交代码
4.  新建 Pull Request


#### 特技

1.  使用 Readme\_XXX.md 来支持不同的语言，例如 Readme\_en.md, Readme\_zh.md
2.  Gitee 官方博客 [blog.gitee.com](https://blog.gitee.com)
3.  你可以 [https://gitee.com/explore](https://gitee.com/explore) 这个地址来了解 Gitee 上的优秀开源项目
4.  [GVP](https://gitee.com/gvp) 全称是 Gitee 最有价值开源项目，是综合评定出的优秀开源项目
5.  Gitee 官方提供的使用手册 [https://gitee.com/help](https://gitee.com/help)
6.  Gitee 封面人物是一档用来展示 Gitee 会员风采的栏目 [https://gitee.com/gitee-stars/](https://gitee.com/gitee-stars/)
