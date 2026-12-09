/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* 公共工具：统一响应、密码哈希、登录令牌、鉴权中间件、分页参数 */

const zym_crypto = require('crypto');

/* ---------- 1. 统一响应格式 { code, message, data } ---------- */
function zym_ok(zym_res, zym_data, zym_msg) {
  return zym_res.json({ code: 0, message: zym_msg || 'ok', data: zym_data || {} });
}

function zym_fail(zym_res, zym_code, zym_msg, zym_data) {
  return zym_res.json({
    code: zym_code || 1,
    message: zym_msg || '操作失败',
    data: zym_data === undefined ? null : zym_data
  });
}

/* ---------- 2. 密码：SHA-256，与测试数据里的哈希算法保持一致 ---------- */
function zym_sha256(zym_text) {
  return zym_crypto.createHash('sha256').update(String(zym_text), 'utf8').digest('hex');
}

/* ---------- 3. 登录令牌：自签 HMAC，不引第三方库 ---------- */
const ZYM_SECRET = process.env.TOKEN_SECRET || 'zym_music_2026_secret';
const ZYM_EXPIRE = 7 * 24 * 3600;   // 7 天有效期（秒）

function zym_b64(zym_str) {
  return Buffer.from(zym_str, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function zym_unb64(zym_str) {
  zym_str = zym_str.replace(/-/g, '+').replace(/_/g, '/');
  while (zym_str.length % 4) zym_str += '=';
  return Buffer.from(zym_str, 'base64').toString('utf8');
}

function zym_signToken(zym_user) {
  const zym_payload = {
    uid: zym_user.zym_user_id,
    role: zym_user.zym_role,
    exp: Math.floor(Date.now() / 1000) + ZYM_EXPIRE
  };
  const zym_body = zym_b64(JSON.stringify(zym_payload));
  const zym_sig = zym_crypto.createHmac('sha256', ZYM_SECRET).update(zym_body).digest('hex');
  return zym_body + '.' + zym_sig;
}

/* 解析令牌：成功返回 payload，失败返回 null */
function zym_verifyToken(zym_token) {
  if (!zym_token || typeof zym_token !== 'string' || zym_token.indexOf('.') < 0) return null;

  const zym_parts = zym_token.split('.');
  if (zym_parts.length !== 2) return null;

  const zym_sig = zym_crypto.createHmac('sha256', ZYM_SECRET).update(zym_parts[0]).digest('hex');
  if (zym_sig !== zym_parts[1]) return null;

  try {
    const zym_payload = JSON.parse(zym_unb64(zym_parts[0]));
    if (!zym_payload.exp || zym_payload.exp < Math.floor(Date.now() / 1000)) return null;
    return zym_payload;
  } catch (zym_err) {
    return null;
  }
}

/* 从请求头拿令牌：Authorization: Bearer xxx */
function zym_readToken(zym_req) {
  const zym_head = zym_req.headers.authorization || '';
  return zym_head.startsWith('Bearer ') ? zym_head.slice(7).trim() : '';
}

/* ---------- 4. 鉴权中间件 ---------- */
/* 必须登录 */
function zym_needLogin(zym_req, zym_res, zym_next) {
  const zym_payload = zym_verifyToken(zym_readToken(zym_req));
  if (!zym_payload) return zym_fail(zym_res, 401, '登录已失效，请重新登录');
  zym_req.zym_user = zym_payload;
  zym_next();
}

/* 必须是管理员（放在 zym_needLogin 后面用） */
function zym_needAdmin(zym_req, zym_res, zym_next) {
  if (!zym_req.zym_user || Number(zym_req.zym_user.role) !== 1) {
    return zym_fail(zym_res, 403, '没有权限，仅管理员可操作');
  }
  zym_next();
}

/* 可选登录：登录了就带上身份，没登录也放行（点赞、评论列表用） */
function zym_maybeLogin(zym_req, zym_res, zym_next) {
  const zym_payload = zym_verifyToken(zym_readToken(zym_req));
  if (zym_payload) zym_req.zym_user = zym_payload;
  zym_next();
}

/* ---------- 5. 分页与参数 ---------- */
function zym_pageArgs(zym_query) {
  let zym_page = parseInt(zym_query.page, 10);
  let zym_size = parseInt(zym_query.size, 10);

  if (!Number.isInteger(zym_page) || zym_page < 1) zym_page = 1;
  if (!Number.isInteger(zym_size) || zym_size < 1) zym_size = 10;
  if (zym_size > 50) zym_size = 50;             // 上限，防止一次拉爆

  return { page: zym_page, size: zym_size, offset: (zym_page - 1) * zym_size };
}

/* 转正整数，非法就给 null */
function zym_int(zym_value) {
  const zym_num = parseInt(zym_value, 10);
  return Number.isInteger(zym_num) && zym_num > 0 ? zym_num : null;
}

/* 去掉首尾空格并限长 */
function zym_text(zym_value, zym_max) {
  if (zym_value === undefined || zym_value === null) return '';
  return String(zym_value).trim().slice(0, zym_max || 255);
}

/* ---------- 6. 异步路由包装：把 await 的异常交给统一错误处理 ---------- */
function zym_wrap(zym_handler) {
  return function (zym_req, zym_res, zym_next) {
    Promise.resolve(zym_handler(zym_req, zym_res, zym_next)).catch(zym_next);
  };
}

module.exports = {
  zym_ok, zym_fail, zym_sha256, zym_signToken, zym_verifyToken, zym_readToken,
  zym_needLogin, zym_needAdmin, zym_maybeLogin,
  zym_pageArgs, zym_int, zym_text, zym_wrap
};
