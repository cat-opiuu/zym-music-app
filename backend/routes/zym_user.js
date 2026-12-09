/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* 用户模块：注册、登录、当前用户、修改资料、用户列表（分页/搜索）、删除用户 */

const zym_express = require('express');
const { zym_query } = require('../db');
const {
  zym_ok, zym_fail, zym_sha256, zym_signToken,
  zym_needLogin, zym_needAdmin, zym_pageArgs, zym_int, zym_text, zym_wrap
} = require('../zym_util');

const zym_router = zym_express.Router();

/* 只对外暴露安全字段，绝不返回 zym_password */
const ZYM_USER_FIELDS = 'zym_user_id, zym_username, zym_phone, zym_email, zym_nickname, zym_avatar, zym_role, zym_created_at';

/* 注册字段正则：用户名、手机号、邮箱统一在后端再校验一次 */
const ZYM_USERNAME_REG = /^[a-zA-Z][a-zA-Z0-9_]{3,15}$/;
const ZYM_PHONE_REG = /^1[3-9]\d{9}$/;
const ZYM_EMAIL_REG = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

/* ---------- 注册 ---------- */
/* POST /api/user/register  { username, password, phone, email, nickname } */
zym_router.post('/register', zym_wrap(async function (zym_req, zym_res) {
  const zym_username = zym_text(zym_req.body.username, 50);
  const zym_password = String(zym_req.body.password || '');
  const zym_phone = zym_text(zym_req.body.phone, 20);
  const zym_email = zym_text(zym_req.body.email, 100);
  const zym_nickname = zym_text(zym_req.body.nickname, 50);

  if (!ZYM_USERNAME_REG.test(zym_username)) {
    return zym_fail(zym_res, 1, '用户名需 4-16 位，以字母开头，只含字母、数字和下划线');
  }
  if (zym_password.length < 6 || zym_password.length > 20) {
    return zym_fail(zym_res, 1, '密码长度需为 6-20 位');
  }
  if (!ZYM_PHONE_REG.test(zym_phone)) {
    return zym_fail(zym_res, 1, '请输入正确的 11 位手机号');
  }
  if (zym_email && !ZYM_EMAIL_REG.test(zym_email)) {
    return zym_fail(zym_res, 1, '邮箱格式不正确');
  }

  const zym_exists = await zym_query(
    'SELECT zym_user_id, zym_username, zym_phone FROM zym_user WHERE zym_username = ? OR zym_phone = ? LIMIT 1',
    [zym_username, zym_phone]
  );
  if (zym_exists.length) {
    const zym_hit = zym_exists[0];
    return zym_fail(zym_res, 2, zym_hit.zym_username === zym_username ? '该用户名已被注册' : '该手机号已注册，请直接登录');
  }

  const zym_nick = zym_nickname || '酷狗用户' + zym_phone.slice(-4);
  const zym_result = await zym_query(
    'INSERT INTO zym_user (zym_username, zym_phone, zym_email, zym_password, zym_nickname, zym_avatar, zym_role) VALUES (?, ?, ?, ?, ?, ?, 0)',
    [zym_username, zym_phone, zym_email || null, zym_sha256(zym_password), zym_nick, 'images/zym_avatar_1.svg']
  );

  const zym_rows = await zym_query('SELECT ' + ZYM_USER_FIELDS + ' FROM zym_user WHERE zym_user_id = ?', [zym_result.insertId]);
  const zym_user = zym_rows[0];

  console.log('[zym] 注册成功', zym_user.zym_username, '->', zym_user.zym_user_id);
  return zym_ok(zym_res, { token: zym_signToken(zym_user), user: zym_user }, '注册成功');
}));

/* ---------- 登录 ---------- */
/* POST /api/user/login  { username, password } */
zym_router.post('/login', zym_wrap(async function (zym_req, zym_res) {
  const zym_username = zym_text(zym_req.body.username, 50);
  const zym_password = String(zym_req.body.password || '');

  if (!zym_username || !zym_password) {
    return zym_fail(zym_res, 1, '账号和密码不能为空');
  }

  const zym_rows = await zym_query(
    'SELECT ' + ZYM_USER_FIELDS + ', zym_password FROM zym_user WHERE zym_username = ? OR zym_phone = ? OR zym_email = ? LIMIT 1',
    [zym_username, zym_username, zym_username]
  );
  if (!zym_rows.length) {
    return zym_fail(zym_res, 3, '账号不存在，请先注册');
  }

  const zym_user = zym_rows[0];
  if (zym_user.zym_password !== zym_sha256(zym_password)) {
    return zym_fail(zym_res, 4, '密码错误，请重新输入');
  }
  delete zym_user.zym_password;

  console.log('[zym] 登录成功', zym_user.zym_username, '角色', zym_user.zym_role);
  return zym_ok(zym_res, { token: zym_signToken(zym_user), user: zym_user }, '登录成功');
}));

/* ---------- 当前登录用户 ---------- */
/* GET /api/user/me */
zym_router.get('/me', zym_needLogin, zym_wrap(async function (zym_req, zym_res) {
  const zym_rows = await zym_query('SELECT ' + ZYM_USER_FIELDS + ' FROM zym_user WHERE zym_user_id = ?', [zym_req.zym_user.uid]);
  if (!zym_rows.length) return zym_fail(zym_res, 401, '用户不存在或已注销');
  return zym_ok(zym_res, zym_rows[0]);
}));

/* ---------- 修改我的资料 ---------- */
/* PUT /api/user/me  { nickname, avatar, oldPassword, newPassword } */
zym_router.put('/me', zym_needLogin, zym_wrap(async function (zym_req, zym_res) {
  const zym_rows = await zym_query('SELECT * FROM zym_user WHERE zym_user_id = ?', [zym_req.zym_user.uid]);
  if (!zym_rows.length) return zym_fail(zym_res, 401, '用户不存在');

  const zym_sets = [];
  const zym_params = [];

  const zym_nickname = zym_text(zym_req.body.nickname, 50);
  const zym_avatar = zym_text(zym_req.body.avatar, 255);

  if (zym_nickname) { zym_sets.push('zym_nickname = ?'); zym_params.push(zym_nickname); }
  if (zym_avatar) { zym_sets.push('zym_avatar = ?'); zym_params.push(zym_avatar); }

  /* 改密码必须验证旧密码 */
  const zym_newPwd = String(zym_req.body.newPassword || '');
  if (zym_newPwd) {
    if (zym_rows[0].zym_password !== zym_sha256(String(zym_req.body.oldPassword || ''))) {
      return zym_fail(zym_res, 5, '原密码不正确');
    }
    if (zym_newPwd.length < 6 || zym_newPwd.length > 20) {
      return zym_fail(zym_res, 1, '新密码长度需为 6-20 位');
    }
    zym_sets.push('zym_password = ?');
    zym_params.push(zym_sha256(zym_newPwd));
  }

  if (!zym_sets.length) return zym_fail(zym_res, 1, '没有需要修改的内容');

  zym_params.push(zym_req.zym_user.uid);
  await zym_query('UPDATE zym_user SET ' + zym_sets.join(', ') + ' WHERE zym_user_id = ?', zym_params);

  const zym_new = await zym_query('SELECT ' + ZYM_USER_FIELDS + ' FROM zym_user WHERE zym_user_id = ?', [zym_req.zym_user.uid]);
  return zym_ok(zym_res, zym_new[0], '资料已更新');
}));

/* ---------- 修改用户（后台） ---------- */
/* PUT /api/user/:id  { nickname, email, role } */
zym_router.put('/:id', zym_needLogin, zym_needAdmin, zym_wrap(async function (zym_req, zym_res) {
  const zym_id = zym_int(zym_req.params.id);
  if (!zym_id) return zym_fail(zym_res, 1, '用户ID不合法');

  const zym_sets = [];
  const zym_params = [];

  const zym_nickname = zym_text(zym_req.body.nickname, 50);
  if (zym_nickname) { zym_sets.push('zym_nickname = ?'); zym_params.push(zym_nickname); }

  if (zym_req.body.email !== undefined) {
    const zym_email = zym_text(zym_req.body.email, 100);
    if (zym_email && !ZYM_EMAIL_REG.test(zym_email)) return zym_fail(zym_res, 1, '邮箱格式不正确');
    zym_sets.push('zym_email = ?');
    zym_params.push(zym_email || null);
  }

  if (zym_req.body.role !== undefined) {
    const zym_role = Number(zym_req.body.role);
    if (zym_role !== 0 && zym_role !== 1) return zym_fail(zym_res, 1, '角色只能是 0 或 1');
    if (zym_id === Number(zym_req.zym_user.uid) && zym_role !== 1) {
      return zym_fail(zym_res, 1, '不能取消自己的管理员权限');
    }
    zym_sets.push('zym_role = ?');
    zym_params.push(zym_role);
  }

  if (!zym_sets.length) return zym_fail(zym_res, 1, '没有需要修改的内容');

  zym_params.push(zym_id);
  const zym_result = await zym_query('UPDATE zym_user SET ' + zym_sets.join(', ') + ' WHERE zym_user_id = ?', zym_params);
  if (!zym_result.affectedRows) return zym_fail(zym_res, 3, '用户不存在');

  const zym_new = await zym_query('SELECT ' + ZYM_USER_FIELDS + ' FROM zym_user WHERE zym_user_id = ?', [zym_id]);
  return zym_ok(zym_res, zym_new[0], '修改成功');
}));

/* ---------- 用户列表（后台）：分页 + 昵称/账号搜索 ---------- */
/* GET /api/user/list?page=1&size=10&keyword=138 */
zym_router.get('/list', zym_needLogin, zym_needAdmin, zym_wrap(async function (zym_req, zym_res) {
  const { page, size, offset } = zym_pageArgs(zym_req.query);
  const zym_keyword = zym_text(zym_req.query.keyword, 50);

  let zym_where = '';
  const zym_params = [];
  if (zym_keyword) {
    zym_where = ' WHERE zym_username LIKE ? OR zym_nickname LIKE ? OR zym_phone LIKE ? OR zym_email LIKE ?';
    zym_params.push('%' + zym_keyword + '%', '%' + zym_keyword + '%', '%' + zym_keyword + '%', '%' + zym_keyword + '%');
  }

  const zym_count = await zym_query('SELECT COUNT(*) AS zym_total FROM zym_user' + zym_where, zym_params);
  const zym_list = await zym_query(
    'SELECT ' + ZYM_USER_FIELDS + ' FROM zym_user' + zym_where + ' ORDER BY zym_user_id ASC LIMIT ? OFFSET ?',
    zym_params.concat([size, offset])
  );

  return zym_ok(zym_res, { list: zym_list, total: zym_count[0].zym_total, page, size });
}));

/* ---------- 删除用户（后台） ---------- */
/* DELETE /api/user/:id */
zym_router.delete('/:id', zym_needLogin, zym_needAdmin, zym_wrap(async function (zym_req, zym_res) {
  const zym_id = zym_int(zym_req.params.id);
  if (!zym_id) return zym_fail(zym_res, 1, '用户ID不合法');
  if (zym_id === Number(zym_req.zym_user.uid)) return zym_fail(zym_res, 1, '不能删除当前登录的管理员自己');

  const zym_result = await zym_query('DELETE FROM zym_user WHERE zym_user_id = ?', [zym_id]);
  if (!zym_result.affectedRows) return zym_fail(zym_res, 6, '用户不存在');

  console.log('[zym] 删除用户', zym_id, '，其评论已级联删除');
  return zym_ok(zym_res, { zym_user_id: zym_id }, '删除成功');
}));

module.exports = zym_router;
