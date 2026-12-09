# 数据库记录（zym_database.md）

> 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash
>
> 本文件按**执行顺序**记录建库、建表、插入测试数据的全部 SQL。
> 在新机器上从零重建数据库时，把下面 6 段 SQL 按顺序整段复制到 MySQL Workbench 执行即可，
> 也可以直接执行同目录的 `zym_database.sql`（内容与本文件完全一致）。
>
> 数据库：MySQL 8.0，字符集 `utf8mb4`，库名 `zym_music`，共 4 张表、36 条测试数据。

---

## 1. 建库（2026-12-07 16:00）

创建 `zym_music` 库，统一使用 `utf8mb4`，中文与 emoji 都能存。

```sql
CREATE DATABASE IF NOT EXISTS zym_music
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE zym_music;
```

## 2. 清空旧表（2026-12-07 16:00）

脚本可重复执行：先删子表再删父表，避免外键报错。

```sql
DROP TABLE IF EXISTS zym_comment;
DROP TABLE IF EXISTS zym_song;
DROP TABLE IF EXISTS zym_category;
DROP TABLE IF EXISTS zym_user;
```

## 3. 建用户表 `zym_user`（2026-12-07 16:00）

实体：用户。登录、注册、鉴权都靠这张表。密码只存 SHA-256 哈希，不存明文。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| zym_user_id | INT UNSIGNED PK AI | 用户ID |
| zym_username | VARCHAR(50) UNIQUE | 登录账号（可存手机号） |
| zym_password | VARCHAR(255) | 密码哈希 |
| zym_nickname | VARCHAR(50) | 昵称 |
| zym_avatar | VARCHAR(255) | 头像路径 |
| zym_role | TINYINT | 0=普通用户 1=管理员 |
| zym_created_at | DATETIME | 注册时间 |

```sql
CREATE TABLE zym_user (
  zym_user_id    INT UNSIGNED NOT NULL AUTO_INCREMENT   COMMENT '用户ID（主键，自增）',
  zym_username   VARCHAR(50)  NOT NULL                  COMMENT '登录账号，唯一（可存手机号）',
  zym_password   VARCHAR(255) NOT NULL                  COMMENT '密码，存 SHA-256 哈希，不存明文',
  zym_nickname   VARCHAR(50)  NOT NULL DEFAULT ''       COMMENT '昵称',
  zym_avatar     VARCHAR(255) NOT NULL DEFAULT ''       COMMENT '头像路径',
  zym_role       TINYINT      NOT NULL DEFAULT 0        COMMENT '角色：0=普通用户 1=管理员',
  zym_created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间',
  PRIMARY KEY (zym_user_id),
  UNIQUE KEY uk_zym_username (zym_username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';
```

## 4. 建分类表 `zym_category`（2026-12-07 16:00）

实体：分类。对应「分类」页的华语、粤语、DJ、古风等。

```sql
CREATE TABLE zym_category (
  zym_category_id INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT '分类ID（主键）',
  zym_name        VARCHAR(50)  NOT NULL                 COMMENT '分类名称，唯一',
  zym_sort        INT          NOT NULL DEFAULT 0       COMMENT '排序值，越小越靠前',
  zym_created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (zym_category_id),
  UNIQUE KEY uk_zym_category_name (zym_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='歌曲分类表';
```

## 5. 建歌曲表 `zym_song`（2026-12-07 16:00）

实体：歌曲。首页精选、搜索列表、播放页、详情页都读这张表。
外键 `zym_category_id` → `zym_category`，分类被删时置空（`ON DELETE SET NULL`），歌曲不丢。

```sql
CREATE TABLE zym_song (
  zym_song_id     INT UNSIGNED NOT NULL AUTO_INCREMENT  COMMENT '歌曲ID（主键）',
  zym_title       VARCHAR(100) NOT NULL                 COMMENT '歌名',
  zym_artist      VARCHAR(100) NOT NULL DEFAULT ''      COMMENT '歌手',
  zym_album       VARCHAR(100) NOT NULL DEFAULT ''      COMMENT '专辑',
  zym_tag         VARCHAR(50)  NOT NULL DEFAULT ''      COMMENT '推荐标签，如「纵使悲凉也是情」',
  zym_cover       VARCHAR(255) NOT NULL DEFAULT ''      COMMENT '封面图路径',
  zym_audio_url   VARCHAR(255) NOT NULL DEFAULT ''      COMMENT '音频文件路径',
  zym_duration    INT          NOT NULL DEFAULT 0       COMMENT '时长（秒）',
  zym_play_count  INT          NOT NULL DEFAULT 0       COMMENT '播放次数，仪表盘统计用',
  zym_category_id INT UNSIGNED     NULL                 COMMENT '所属分类（外键）',
  zym_created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '入库时间',
  PRIMARY KEY (zym_song_id),
  KEY idx_zym_song_category (zym_category_id),
  KEY idx_zym_song_title (zym_title),
  CONSTRAINT fk_zym_song_category FOREIGN KEY (zym_category_id)
    REFERENCES zym_category (zym_category_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='歌曲表';
```

## 6. 建评论表 `zym_comment`（2026-12-07 16:00）

实体：评论。同时记住「谁发的」和「评的哪首歌」，所以有两个外键；
`zym_parent_id` 自关联，用来做二级回复。歌曲或用户被删时评论级联删除。

```sql
CREATE TABLE zym_comment (
  zym_comment_id INT UNSIGNED NOT NULL AUTO_INCREMENT   COMMENT '评论ID（主键）',
  zym_song_id    INT UNSIGNED NOT NULL                  COMMENT '被评论的歌曲（外键）',
  zym_user_id    INT UNSIGNED NOT NULL                  COMMENT '评论人（外键）',
  zym_content    VARCHAR(500) NOT NULL                  COMMENT '评论内容',
  zym_like_count INT          NOT NULL DEFAULT 0        COMMENT '点赞数',
  zym_parent_id  INT UNSIGNED     NULL                  COMMENT '回复的上级评论ID，NULL 表示一级评论',
  zym_created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发表时间',
  PRIMARY KEY (zym_comment_id),
  KEY idx_zym_comment_song (zym_song_id),
  KEY idx_zym_comment_user (zym_user_id),
  CONSTRAINT fk_zym_comment_song FOREIGN KEY (zym_song_id)
    REFERENCES zym_song (zym_song_id) ON DELETE CASCADE,
  CONSTRAINT fk_zym_comment_user FOREIGN KEY (zym_user_id)
    REFERENCES zym_user (zym_user_id) ON DELETE CASCADE,
  CONSTRAINT fk_zym_comment_parent FOREIGN KEY (zym_parent_id)
    REFERENCES zym_comment (zym_comment_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='歌曲评论表';
```

## 7. 测试数据（2026-12-07 16:10）

所有测试账号初始密码均为 `123456`，
`SHA-256('123456') = 8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92`

### 7.1 用户表：8 条（1 个管理员 + 7 个普通用户）

```sql
INSERT INTO zym_user (zym_username, zym_password, zym_nickname, zym_avatar, zym_role) VALUES
('admin',    '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '管理员',   'images/zym_avatar_1.svg', 1),
('13800000001', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '听歌的猫', 'images/zym_avatar_2.svg', 0),
('13800000002', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '夜曲收藏家', 'images/zym_avatar_3.svg', 0),
('13800000003', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '南风知我意', 'images/zym_avatar_1.svg', 0),
('13800000004', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '耳机不离身', 'images/zym_avatar_2.svg', 0),
('13800000005', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '单曲循环', 'images/zym_avatar_3.svg', 0),
('13800000006', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '深夜电台', 'images/zym_avatar_1.svg', 0),
('13800000007', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', '陈粒的歌迷', 'images/zym_avatar_2.svg', 0);
```

### 7.2 分类表：8 条

```sql
INSERT INTO zym_category (zym_name, zym_sort) VALUES
('华语', 1),
('粤语', 2),
('DJ',   3),
('古风', 4),
('摇滚', 5),
('民谣', 6),
('电子', 7),
('怀旧', 8);
```

### 7.3 歌曲表：10 条

```sql
INSERT INTO zym_song (zym_title, zym_artist, zym_album, zym_tag, zym_cover, zym_audio_url, zym_duration, zym_play_count, zym_category_id) VALUES
('你走',                '松紧先生 李宗锦', '你走',        '纵使悲凉也是情',       'images/zym_cover_1.svg', '/audio/zym_ni_zou.mp3',        255, 128640, 1),
('多情种',              '胡杨林',         '多情种',      '肖战助力好歌',         'images/zym_cover_2.svg', '/audio/zym_duo_qing_zhong.mp3',238,  96420, 8),
('BINGBIAN病变（女声版）', '鞠文娴',       '病变',        '',                     'images/zym_cover_3.svg', '/audio/zym_bingbian.mp3',      243, 210355, 1),
('走马',                '陈粒',           '小梦大半',    '民谣里的江湖气',       'images/zym_cover_1.svg', '/audio/zym_zou_ma.mp3',        251, 305210, 6),
('爱情转移',            '陈奕迅',         '认了吧',      '粤语经典',             'images/zym_cover_2.svg', '/audio/zym_ai_qing_zhuan_yi.mp3', 247, 288400, 2),
('晴天',                '周杰伦',         '叶惠美',      '青春回忆',             'images/zym_cover_3.svg', '/audio/zym_qing_tian.mp3',     269, 512880, 1),
('七里香',              '周杰伦',         '七里香',      '怀旧必听',             'images/zym_cover_1.svg', '/audio/zym_qi_li_xiang.mp3',   299, 401025, 8),
('海阔天空',            'Beyond',         '乐与怒',      '运动循环不拖沓',       'images/zym_cover_2.svg', '/audio/zym_hai_kuo_tian_kong.mp3', 326, 460770, 2),
('发如雪',              '周杰伦',         '十一月的萧邦', '古风中国风',           'images/zym_cover_3.svg', '/audio/zym_fa_ru_xue.mp3',     302, 356120, 4),
('夜曲',                '周杰伦',         '十一月的萧邦', '深夜单曲循环',         'images/zym_cover_1.svg', '/audio/zym_ye_qu.mp3',         228, 398260, 1);
```

### 7.4 评论表：10 条（第 10 条是回复，用来演示 zym_parent_id）

```sql
INSERT INTO zym_comment (zym_song_id, zym_user_id, zym_content, zym_like_count, zym_parent_id) VALUES
(4, 2, '第一次听走马是在大学宿舍，现在工作三年了还是会单曲循环。', 126, NULL),
(4, 3, '陈粒的声音一开口就有江湖气，副歌部分太上头了。',             98, NULL),
(1, 4, '纵使悲凉也是情，这句词写得太好了。',                         76, NULL),
(6, 5, '晴天前奏一响，谁的青春回来了。',                           233, NULL),
(6, 6, '2003 年的歌，2026 年还在榜单上，这就是周杰伦。',            187, NULL),
(8, 7, '海阔天空适合健身的时候放，节奏一起来完全不累。',             65, NULL),
(2, 2, '多情种这个版本比原版更有味道。',                             41, NULL),
(9, 3, '发如雪的编曲放到今天依然很高级。',                           58, NULL),
(5, 4, '爱情转移听一次难过一次，但还是忍不住听。',                   112, NULL),
(4, 5, '同感，我毕业那年天天听这首。',                               23, 1);
```

## 8. 连接配置（backend/.env）

数据库凭据只写在 `backend/.env`，不进代码、不进 git（`.env` 已在 `.gitignore` 中）。

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=<本机 MySQL root 密码>
DB_NAME=zym_music
```

## 9. 扩展用户表：手机号与邮箱（2026-12-07 18:20）

登录注册页要求用正则校验用户名、邮箱/手机号，因此给 `zym_user` 增加 `zym_phone`、`zym_email` 两个字段；
原先用手机号当用户名的测试账号，把账号回填到 `zym_phone`，再给手机号加唯一索引（NULL 不参与唯一冲突，`admin` 保持 NULL）。

```sql
ALTER TABLE zym_user
  ADD COLUMN zym_phone VARCHAR(20)  NULL DEFAULT NULL COMMENT '手机号，唯一' AFTER zym_username,
  ADD COLUMN zym_email VARCHAR(100) NULL DEFAULT NULL COMMENT '邮箱' AFTER zym_phone;

UPDATE zym_user
SET zym_phone = zym_username
WHERE zym_username REGEXP '^1[3-9][0-9]{9}$'
  AND (zym_phone IS NULL OR zym_phone = '');

ALTER TABLE zym_user
  ADD UNIQUE KEY uk_zym_phone (zym_phone);
```

## 10. 导出建表 SQL（2026-12-09 15:30）

按「实体设计」任务要求，从当前库重新导出完整建表 SQL 到 `backend/zym_database.sql`：
建库 + 4 张表（用户、分类、歌曲、评论）+ 每表 8 条以上测试数据，用户表已包含
`zym_phone`、`zym_email` 字段及 `uk_zym_phone` 唯一索引，主外键与现库一致。

导出脚本已在临时库 `zym_music_verify` 完整执行验证，各表数据量：用户 8、分类 8、歌曲 10、评论 10，验证后已删除临时库。
