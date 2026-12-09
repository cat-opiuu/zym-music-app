/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* 统计模块：后台仪表盘用，一次返回总数、热门歌曲、分类分布、近 7 日趋势 */

const zym_express = require('express');
const { zym_query } = require('../db');
const { zym_ok, zym_needLogin, zym_needAdmin, zym_wrap } = require('../zym_util');

const zym_router = zym_express.Router();

/* 把 yyyy-mm-dd 列表补齐成连续 7 天，没数据的补 0，图表不会断 */
function zym_fillDays(zym_rows, zym_days) {
  const zym_map = {};
  zym_rows.forEach(function (zym_row) { zym_map[String(zym_row.zym_day).slice(0, 10)] = Number(zym_row.zym_count); });

  const zym_result = [];
  for (let zym_i = zym_days - 1; zym_i >= 0; zym_i -= 1) {
    const zym_day = new Date(Date.now() - zym_i * 24 * 3600 * 1000);
    const zym_key = zym_day.getFullYear() + '-' +
      String(zym_day.getMonth() + 1).padStart(2, '0') + '-' +
      String(zym_day.getDate()).padStart(2, '0');
    zym_result.push({ zym_day: zym_key, zym_count: zym_map[zym_key] || 0 });
  }
  return zym_result;
}

/* ---------- 仪表盘总览 ---------- */
/* GET /api/stats/overview */
zym_router.get('/overview', zym_needLogin, zym_needAdmin, zym_wrap(async function (zym_req, zym_res) {
  const zym_users = await zym_query('SELECT COUNT(*) AS zym_total FROM zym_user');
  const zym_songs = await zym_query('SELECT COUNT(*) AS zym_total, COALESCE(SUM(zym_play_count), 0) AS zym_plays FROM zym_song');
  const zym_categories = await zym_query('SELECT COUNT(*) AS zym_total FROM zym_category');
  const zym_comments = await zym_query('SELECT COUNT(*) AS zym_total FROM zym_comment');

  const zym_topSongs = await zym_query(
    'SELECT zym_song_id, zym_title, zym_artist, zym_play_count FROM zym_song ORDER BY zym_play_count DESC LIMIT 5'
  );

  const zym_categoryDist = await zym_query(
    'SELECT c.zym_name, COUNT(s.zym_song_id) AS zym_song_count ' +
    'FROM zym_category c LEFT JOIN zym_song s ON s.zym_category_id = c.zym_category_id ' +
    'GROUP BY c.zym_category_id, c.zym_name ORDER BY c.zym_sort ASC'
  );

  const zym_commentRows = await zym_query(
    'SELECT DATE(zym_created_at) AS zym_day, COUNT(*) AS zym_count FROM zym_comment ' +
    'WHERE zym_created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY DATE(zym_created_at)'
  );
  const zym_userRows = await zym_query(
    'SELECT DATE(zym_created_at) AS zym_day, COUNT(*) AS zym_count FROM zym_user ' +
    'WHERE zym_created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY DATE(zym_created_at)'
  );

  return zym_ok(zym_res, {
    zym_total: {
      zym_user: zym_users[0].zym_total,
      zym_song: zym_songs[0].zym_total,
      zym_category: zym_categories[0].zym_total,
      zym_comment: zym_comments[0].zym_total,
      zym_play: Number(zym_songs[0].zym_plays)
    },
    zym_topSongs,
    zym_categoryDist,
    zym_commentTrend: zym_fillDays(zym_commentRows, 7),
    zym_userTrend: zym_fillDays(zym_userRows, 7)
  });
}));

module.exports = zym_router;
