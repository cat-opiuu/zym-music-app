/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* =========================================================
   报告 2.2.3「数据库表与测试数据截图」专用脚本
   用法：在 MySQL Workbench 里逐段执行，每段执行完截「结果网格」即可。
   每段前面都标了建议的图注，写完报告直接照着顺序贴。
   ========================================================= */

USE zym_music;

/* ---------- 1. 库与表清单 ----------
   图注：图 2-x zym_music 库共 4 张表（用户/分类/歌曲/评论）
   说明：证明库建对了，4 张表都在 */
SHOW TABLES;

/* ---------- 2. 四张表的字段结构（带字段注释） ----------
   图注：图 2-x zym_song 表结构（字段类型、主键、非空、默认值、注释）
   说明：SHOW FULL COLUMNS 比 DESC 多一列 Comment，能证明字段注释也写了 */
SHOW FULL COLUMNS FROM zym_user;
SHOW FULL COLUMNS FROM zym_category;
SHOW FULL COLUMNS FROM zym_song;
SHOW FULL COLUMNS FROM zym_comment;

/* ---------- 3. 四张表的测试数据（全量，按主键排序） ----------
   图注：图 2-x zym_xxx 表测试数据（N 条）
   说明：一次执行一段，别四段一起执行，不然只出一个结果网格。
   截图前把窗口最大化、列宽拖开，别让歌名被截断 */
SELECT * FROM zym_user     ORDER BY zym_user_id;
SELECT * FROM zym_category ORDER BY zym_sort, zym_category_id;
SELECT * FROM zym_song     ORDER BY zym_song_id;
SELECT * FROM zym_comment  ORDER BY zym_comment_id;

/* ---------- 4. 各表测试数据条数（一眼证明「每表 ≥8 条」） ----------
   图注：图 2-x 各表测试数据条数统计
   说明：这张图最省事，一张顶四张，但老师一般还是想看到数据本身，建议保留 */
SELECT 'zym_user'     AS 表名, COUNT(*) AS 条数 FROM zym_user
UNION ALL SELECT 'zym_category', COUNT(*) FROM zym_category
UNION ALL SELECT 'zym_song',     COUNT(*) FROM zym_song
UNION ALL SELECT 'zym_comment',  COUNT(*) FROM zym_comment;

/* ---------- 5. 建表语句与外键关系 ----------
   图注：图 2-x zym_song 建表语句（含外键 fk_zym_song_category）
   说明：证明表不是随手画的，外键、索引、字符集都有 */

/* 5.1 某张表的完整建表语句，一张一张截 */
SHOW CREATE TABLE zym_user\G
SHOW CREATE TABLE zym_category\G
SHOW CREATE TABLE zym_song\G
SHOW CREATE TABLE zym_comment\G

/* 5.2 全部外键关系一览（一张图看懂四张表怎么连的） */
SELECT
  TABLE_NAME        AS 子表,
  COLUMN_NAME       AS 外键字段,
  REFERENCED_TABLE_NAME  AS 父表,
  REFERENCED_COLUMN_NAME AS 父表字段
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'zym_music' AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME;
