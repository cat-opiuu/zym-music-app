/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* 评论模块：某首歌的评论分页、发表评论/回复、删除、点赞 */

const zym_express = require('express');
const { zym_query } = require('../db');
const { zym_ok, zym_fail, zym_needLogin, zym_pageArgs, zym_int, zym_text, zym_wrap } = require('../zym_util');

const zym_router = zym_express.Router();

/* ---------- 某首歌的评论列表 ---------- */
/* GET /api/comment/list?songId=4&page=1&size=10 */
zym_router.get('/list', zym_wrap(async function (zym_req, zym_res) {
  const zym_songId = zym_int(zym_req.query.songId);
  if (!zym_songId) return zym_fail(zym_res, 1, 'songId 不能为空');

  const { page, size, offset } = zym_pageArgs(zym_req.query);

  const zym_count = await zym_query('SELECT COUNT(*) AS zym_total FROM zym_comment WHERE zym_song_id = ?', [zym_songId]);
  const zym_list = await zym_query(
    'SELECT m.zym_comment_id, m.zym_song_id, m.zym_user_id, m.zym_content, m.zym_like_count, ' +
    'm.zym_parent_id, m.zym_created_at, u.zym_nickname, u.zym_avatar ' +
    'FROM zym_comment m LEFT JOIN zym_user u ON u.zym_user_id = m.zym_user_id ' +
    'WHERE m.zym_song_id = ? ' +
    'ORDER BY m.zym_parent_id IS NOT NULL ASC, m.zym_created_at DESC, m.zym_comment_id DESC ' +
    'LIMIT ? OFFSET ?',
    [zym_songId, size, offset]
  );

  /* 一级评论的回复数，前端显示「N 条回复」 */
  const zym_replies = await zym_query(
    'SELECT zym_parent_id, COUNT(*) AS zym_reply_count FROM zym_comment ' +
    'WHERE zym_song_id = ? AND zym_parent_id IS NOT NULL GROUP BY zym_parent_id',
    [zym_songId]
  );
  const zym_replyMap = {};
  zym_replies.forEach(function (zym_row) { zym_replyMap[zym_row.zym_parent_id] = zym_row.zym_reply_count; });

  zym_list.forEach(function (zym_item) {
    zym_item.zym_reply_count = zym_replyMap[zym_item.zym_comment_id] || 0;
  });

  return zym_ok(zym_res, { list: zym_list, total: zym_count[0].zym_total, page, size });
}));

/* ---------- 发表评论 / 回复 ---------- */
/* POST /api/comment  { songId, content, parentId }  需要登录 */
zym_router.post('/', zym_needLogin, zym_wrap(async function (zym_req, zym_res) {
  const zym_songId = zym_int(zym_req.body.songId);
  const zym_content = zym_text(zym_req.body.content, 500);
  const zym_parentId = zym_int(zym_req.body.parentId);

  if (!zym_songId) return zym_fail(zym_res, 1, 'songId 不能为空');
  if (!zym_content) return zym_fail(zym_res, 1, '评论内容不能为空');

  const zym_song = await zym_query('SELECT zym_song_id FROM zym_song WHERE zym_song_id = ? LIMIT 1', [zym_songId]);
  if (!zym_song.length) return zym_fail(zym_res, 3, '歌曲不存在');

  /* 回复的上级评论必须存在，且属于同一首歌 */
  if (zym_parentId) {
    const zym_parent = await zym_query(
      'SELECT zym_comment_id, zym_song_id FROM zym_comment WHERE zym_comment_id = ? LIMIT 1',
      [zym_parentId]
    );
    if (!zym_parent.length || zym_parent[0].zym_song_id !== zym_songId) {
      return zym_fail(zym_res, 4, '要回复的评论不存在');
    }
  }

  const zym_result = await zym_query(
    'INSERT INTO zym_comment (zym_song_id, zym_user_id, zym_content, zym_like_count, zym_parent_id) VALUES (?, ?, ?, 0, ?)',
    [zym_songId, zym_req.zym_user.uid, zym_content, zym_parentId || null]
  );

  console.log('[zym] 新增评论', zym_result.insertId, '歌曲', zym_songId, '用户', zym_req.zym_user.uid);
  return zym_ok(zym_res, { zym_comment_id: zym_result.insertId }, '评论成功');
}));

/* ---------- 删除评论（本人或管理员） ---------- */
/* DELETE /api/comment/:id */
zym_router.delete('/:id', zym_needLogin, zym_wrap(async function (zym_req, zym_res) {
  const zym_id = zym_int(zym_req.params.id);
  if (!zym_id) return zym_fail(zym_res, 1, '评论ID不合法');

  const zym_rows = await zym_query('SELECT zym_comment_id, zym_user_id FROM zym_comment WHERE zym_comment_id = ?', [zym_id]);
  if (!zym_rows.length) return zym_fail(zym_res, 3, '评论不存在');

  const zym_isOwner = Number(zym_rows[0].zym_user_id) === Number(zym_req.zym_user.uid);
  const zym_isAdmin = Number(zym_req.zym_user.role) === 1;
  if (!zym_isOwner && !zym_isAdmin) return zym_fail(zym_res, 403, '只能删除自己的评论');

  await zym_query('DELETE FROM zym_comment WHERE zym_comment_id = ?', [zym_id]);
  return zym_ok(zym_res, { zym_comment_id: zym_id }, '删除成功');
}));

/* ---------- 点赞 ---------- */
/* POST /api/comment/:id/like */
zym_router.post('/:id/like', zym_wrap(async function (zym_req, zym_res) {
  const zym_id = zym_int(zym_req.params.id);
  if (!zym_id) return zym_fail(zym_res, 1, '评论ID不合法');

  const zym_result = await zym_query('UPDATE zym_comment SET zym_like_count = zym_like_count + 1 WHERE zym_comment_id = ?', [zym_id]);
  if (!zym_result.affectedRows) return zym_fail(zym_res, 3, '评论不存在');

  const zym_rows = await zym_query('SELECT zym_like_count FROM zym_comment WHERE zym_comment_id = ?', [zym_id]);
  return zym_ok(zym_res, { zym_comment_id: zym_id, zym_like_count: zym_rows[0].zym_like_count }, '点赞成功');
}));

module.exports = zym_router;
