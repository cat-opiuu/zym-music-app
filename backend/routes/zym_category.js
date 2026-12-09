/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* 分类模块：列表（带歌曲数）、新增、修改、删除 */

const zym_express = require('express');
const { zym_query } = require('../db');
const { zym_ok, zym_fail, zym_needLogin, zym_needAdmin, zym_int, zym_text, zym_wrap } = require('../zym_util');

const zym_router = zym_express.Router();

/* ---------- 分类列表 ---------- */
/* GET /api/category/list  附带每个分类下的歌曲数，分类页直接用 */
zym_router.get('/list', zym_wrap(async function (zym_req, zym_res) {
  const zym_list = await zym_query(
    'SELECT c.zym_category_id, c.zym_name, c.zym_sort, c.zym_created_at, ' +
    'COUNT(s.zym_song_id) AS zym_song_count ' +
    'FROM zym_category c LEFT JOIN zym_song s ON s.zym_category_id = c.zym_category_id ' +
    'GROUP BY c.zym_category_id, c.zym_name, c.zym_sort, c.zym_created_at ' +
    'ORDER BY c.zym_sort ASC, c.zym_category_id ASC'
  );
  return zym_ok(zym_res, { list: zym_list, total: zym_list.length });
}));

/* ---------- 新增分类（后台） ---------- */
/* POST /api/category  { name, sort } */
zym_router.post('/', zym_needLogin, zym_needAdmin, zym_wrap(async function (zym_req, zym_res) {
  const zym_name = zym_text(zym_req.body.name, 50);
  const zym_sort = Number.isInteger(parseInt(zym_req.body.sort, 10)) ? parseInt(zym_req.body.sort, 10) : 0;

  if (!zym_name) return zym_fail(zym_res, 1, '分类名称不能为空');

  const zym_exists = await zym_query('SELECT zym_category_id FROM zym_category WHERE zym_name = ? LIMIT 1', [zym_name]);
  if (zym_exists.length) return zym_fail(zym_res, 2, '该分类已存在');

  const zym_result = await zym_query('INSERT INTO zym_category (zym_name, zym_sort) VALUES (?, ?)', [zym_name, zym_sort]);
  return zym_ok(zym_res, { zym_category_id: zym_result.insertId }, '新增成功');
}));

/* ---------- 修改分类（后台） ---------- */
/* PUT /api/category/:id  { name, sort } */
zym_router.put('/:id', zym_needLogin, zym_needAdmin, zym_wrap(async function (zym_req, zym_res) {
  const zym_id = zym_int(zym_req.params.id);
  if (!zym_id) return zym_fail(zym_res, 1, '分类ID不合法');

  const zym_sets = [];
  const zym_params = [];
  const zym_name = zym_text(zym_req.body.name, 50);

  if (zym_name) { zym_sets.push('zym_name = ?'); zym_params.push(zym_name); }
  if (zym_req.body.sort !== undefined && Number.isInteger(parseInt(zym_req.body.sort, 10))) {
    zym_sets.push('zym_sort = ?');
    zym_params.push(parseInt(zym_req.body.sort, 10));
  }
  if (!zym_sets.length) return zym_fail(zym_res, 1, '没有需要修改的内容');

  zym_params.push(zym_id);
  const zym_result = await zym_query('UPDATE zym_category SET ' + zym_sets.join(', ') + ' WHERE zym_category_id = ?', zym_params);
  if (!zym_result.affectedRows) return zym_fail(zym_res, 3, '分类不存在');

  return zym_ok(zym_res, { zym_category_id: zym_id }, '修改成功');
}));

/* ---------- 删除分类（后台） ---------- */
/* DELETE /api/category/:id  分类下的歌曲不会被删，只是分类置空 */
zym_router.delete('/:id', zym_needLogin, zym_needAdmin, zym_wrap(async function (zym_req, zym_res) {
  const zym_id = zym_int(zym_req.params.id);
  if (!zym_id) return zym_fail(zym_res, 1, '分类ID不合法');

  const zym_result = await zym_query('DELETE FROM zym_category WHERE zym_category_id = ?', [zym_id]);
  if (!zym_result.affectedRows) return zym_fail(zym_res, 3, '分类不存在');

  const zym_left = await zym_query('SELECT COUNT(*) AS zym_total FROM zym_song WHERE zym_category_id IS NULL');
  console.log('[zym] 删除分类', zym_id, '，当前无分类歌曲数', zym_left[0].zym_total);
  return zym_ok(zym_res, { zym_category_id: zym_id }, '删除成功');
}));

module.exports = zym_router;
