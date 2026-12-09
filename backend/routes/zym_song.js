/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* 歌曲模块：列表（分页/搜索/分类筛选/排序）、详情、播放量、后台增删改 */

const zym_express = require('express');
const { zym_query } = require('../db');
const { zym_ok, zym_fail, zym_needLogin, zym_needAdmin, zym_pageArgs, zym_int, zym_text, zym_wrap } = require('../zym_util');

const zym_router = zym_express.Router();

/* 列表/详情共用的字段，带上分类名 */
const ZYM_SONG_SELECT =
  'SELECT s.zym_song_id, s.zym_title, s.zym_artist, s.zym_album, s.zym_tag, s.zym_cover, ' +
  's.zym_audio_url, s.zym_duration, s.zym_play_count, s.zym_category_id, s.zym_created_at, ' +
  'c.zym_name AS zym_category_name ' +
  'FROM zym_song s LEFT JOIN zym_category c ON c.zym_category_id = s.zym_category_id ';

/* ---------- 歌曲列表 ---------- */
/* GET /api/song/list?page=1&size=10&keyword=周杰伦&categoryId=1&sort=hot */
/* sort: hot=按播放量、new=按入库时间、default=按ID */
zym_router.get('/list', zym_wrap(async function (zym_req, zym_res) {
  const { page, size, offset } = zym_pageArgs(zym_req.query);
  const zym_keyword = zym_text(zym_req.query.keyword, 50);
  const zym_categoryId = zym_int(zym_req.query.categoryId);

  const zym_where = [];
  const zym_params = [];

  if (zym_keyword) {
    zym_where.push('(s.zym_title LIKE ? OR s.zym_artist LIKE ? OR s.zym_album LIKE ?)');
    zym_params.push('%' + zym_keyword + '%', '%' + zym_keyword + '%', '%' + zym_keyword + '%');
  }
  if (zym_categoryId) {
    zym_where.push('s.zym_category_id = ?');
    zym_params.push(zym_categoryId);
  }

  const zym_sqlWhere = zym_where.length ? ' WHERE ' + zym_where.join(' AND ') : '';

  let zym_order = ' ORDER BY s.zym_song_id ASC';
  if (zym_req.query.sort === 'hot') zym_order = ' ORDER BY s.zym_play_count DESC, s.zym_song_id ASC';
  if (zym_req.query.sort === 'new') zym_order = ' ORDER BY s.zym_created_at DESC, s.zym_song_id DESC';

  const zym_count = await zym_query('SELECT COUNT(*) AS zym_total FROM zym_song s' + zym_sqlWhere, zym_params);
  const zym_list = await zym_query(
    ZYM_SONG_SELECT + zym_sqlWhere + zym_order + ' LIMIT ? OFFSET ?',
    zym_params.concat([size, offset])
  );

  return zym_ok(zym_res, { list: zym_list, total: zym_count[0].zym_total, page, size });
}));

/* ---------- 搜索歌曲 ---------- */
/* GET /api/song/search?kw=周杰伦&page=1&size=10 */
zym_router.get('/search', zym_wrap(async function (zym_req, zym_res) {
  const { page, size, offset } = zym_pageArgs(zym_req.query);
  const zym_kw = zym_text(zym_req.query.kw || zym_req.query.keyword, 50);
  if (!zym_kw) return zym_fail(zym_res, 1, '搜索关键词 kw 不能为空');

  const zym_like = '%' + zym_kw + '%';
  const zym_params = [zym_like, zym_like, zym_like];
  const zym_where = ' WHERE (s.zym_title LIKE ? OR s.zym_artist LIKE ? OR s.zym_album LIKE ?)';

  const zym_count = await zym_query('SELECT COUNT(*) AS zym_total FROM zym_song s' + zym_where, zym_params);
  const zym_list = await zym_query(
    ZYM_SONG_SELECT + zym_where + ' ORDER BY s.zym_play_count DESC, s.zym_song_id ASC LIMIT ? OFFSET ?',
    zym_params.concat([size, offset])
  );

  return zym_ok(zym_res, { list: zym_list, total: zym_count[0].zym_total, page, size, kw: zym_kw });
}));

/* ---------- 歌曲详情 ---------- */
/* GET /api/song/detail/:id  带分类名和评论数，播放页/详情页用 */
zym_router.get('/detail/:id', zym_wrap(async function (zym_req, zym_res) {
  const zym_id = zym_int(zym_req.params.id);
  if (!zym_id) return zym_fail(zym_res, 1, '歌曲ID不合法');

  const zym_rows = await zym_query(ZYM_SONG_SELECT + 'WHERE s.zym_song_id = ?', [zym_id]);
  if (!zym_rows.length) return zym_fail(zym_res, 3, '歌曲不存在');

  const zym_commentCount = await zym_query('SELECT COUNT(*) AS zym_total FROM zym_comment WHERE zym_song_id = ?', [zym_id]);
  const zym_song = zym_rows[0];
  zym_song.zym_comment_count = zym_commentCount[0].zym_total;

  return zym_ok(zym_res, zym_song);
}));

/* ---------- 播放一次：播放量 +1 ---------- */
/* POST /api/song/:id/play */
zym_router.post('/:id/play', zym_wrap(async function (zym_req, zym_res) {
  const zym_id = zym_int(zym_req.params.id);
  if (!zym_id) return zym_fail(zym_res, 1, '歌曲ID不合法');

  const zym_result = await zym_query('UPDATE zym_song SET zym_play_count = zym_play_count + 1 WHERE zym_song_id = ?', [zym_id]);
  if (!zym_result.affectedRows) return zym_fail(zym_res, 3, '歌曲不存在');

  const zym_rows = await zym_query('SELECT zym_play_count FROM zym_song WHERE zym_song_id = ?', [zym_id]);
  return zym_ok(zym_res, { zym_song_id: zym_id, zym_play_count: zym_rows[0].zym_play_count }, '播放量已更新');
}));

/* ---------- 新增歌曲（后台） ---------- */
/* POST /api/song  { title, artist, album, tag, cover, audioUrl, duration, categoryId } */
zym_router.post('/', zym_needLogin, zym_needAdmin, zym_wrap(async function (zym_req, zym_res) {
  const zym_title = zym_text(zym_req.body.title, 100);
  if (!zym_title) return zym_fail(zym_res, 1, '歌名不能为空');

  const zym_categoryId = zym_int(zym_req.body.categoryId);
  if (zym_categoryId) {
    const zym_cate = await zym_query('SELECT zym_category_id FROM zym_category WHERE zym_category_id = ? LIMIT 1', [zym_categoryId]);
    if (!zym_cate.length) return zym_fail(zym_res, 4, '分类不存在');
  }

  const zym_result = await zym_query(
    'INSERT INTO zym_song (zym_title, zym_artist, zym_album, zym_tag, zym_cover, zym_audio_url, zym_duration, zym_play_count, zym_category_id) ' +
    'VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)',
    [
      zym_title,
      zym_text(zym_req.body.artist, 100),
      zym_text(zym_req.body.album, 100),
      zym_text(zym_req.body.tag, 50),
      zym_text(zym_req.body.cover, 255),
      zym_text(zym_req.body.audioUrl, 255),
      parseInt(zym_req.body.duration, 10) || 0,
      zym_categoryId
    ]
  );

  console.log('[zym] 新增歌曲', zym_title, '->', zym_result.insertId);
  return zym_ok(zym_res, { zym_song_id: zym_result.insertId }, '新增成功');
}));

/* ---------- 修改歌曲（后台） ---------- */
/* PUT /api/song/:id  传哪个字段改哪个 */
zym_router.put('/:id', zym_needLogin, zym_needAdmin, zym_wrap(async function (zym_req, zym_res) {
  const zym_id = zym_int(zym_req.params.id);
  if (!zym_id) return zym_fail(zym_res, 1, '歌曲ID不合法');

  const zym_map = {
    title: ['zym_title', 100],
    artist: ['zym_artist', 100],
    album: ['zym_album', 100],
    tag: ['zym_tag', 50],
    cover: ['zym_cover', 255],
    audioUrl: ['zym_audio_url', 255]
  };

  const zym_sets = [];
  const zym_params = [];

  Object.keys(zym_map).forEach(function (zym_key) {
    if (zym_req.body[zym_key] !== undefined) {
      zym_sets.push(zym_map[zym_key][0] + ' = ?');
      zym_params.push(zym_text(zym_req.body[zym_key], zym_map[zym_key][1]));
    }
  });

  if (zym_req.body.duration !== undefined) {
    zym_sets.push('zym_duration = ?');
    zym_params.push(parseInt(zym_req.body.duration, 10) || 0);
  }
  if (zym_req.body.categoryId !== undefined) {
    const zym_categoryId = zym_int(zym_req.body.categoryId);
    zym_sets.push('zym_category_id = ?');
    zym_params.push(zym_categoryId);   // 传 0 / 空表示取消分类
  }
  if (!zym_sets.length) return zym_fail(zym_res, 1, '没有需要修改的内容');

  zym_params.push(zym_id);
  const zym_result = await zym_query('UPDATE zym_song SET ' + zym_sets.join(', ') + ' WHERE zym_song_id = ?', zym_params);
  if (!zym_result.affectedRows) return zym_fail(zym_res, 3, '歌曲不存在');

  return zym_ok(zym_res, { zym_song_id: zym_id }, '修改成功');
}));

/* ---------- 删除歌曲（后台） ---------- */
/* DELETE /api/song/:id  歌曲下的评论级联删除 */
zym_router.delete('/:id', zym_needLogin, zym_needAdmin, zym_wrap(async function (zym_req, zym_res) {
  const zym_id = zym_int(zym_req.params.id);
  if (!zym_id) return zym_fail(zym_res, 1, '歌曲ID不合法');

  const zym_result = await zym_query('DELETE FROM zym_song WHERE zym_song_id = ?', [zym_id]);
  if (!zym_result.affectedRows) return zym_fail(zym_res, 3, '歌曲不存在');

  console.log('[zym] 删除歌曲', zym_id, '，其评论已级联删除');
  return zym_ok(zym_res, { zym_song_id: zym_id }, '删除成功');
}));

module.exports = zym_router;
