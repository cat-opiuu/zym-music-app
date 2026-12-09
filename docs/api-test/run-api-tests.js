/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-09 | 大模型：DeepSeek-V4.1-Flash */
/* 接口自动测试脚本：逐个调用接口，生成请求/响应截图与测试报告
   用法：先启动后端（端口 8219），在项目根目录执行 node docs/api-test/run-api-tests.js */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const BASE = 'http://localhost:8219';
const OUT_DIR = __dirname;
const SHOT_DIR = path.join(OUT_DIR, 'screenshots');
const HTML_DIR = path.join(OUT_DIR, 'html');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const CHROME_PROFILE = path.join(require('os').tmpdir(), 'zym-api-test-chrome');

const results = [];
let adminToken = '';

function maskToken(text) {
  return String(text).replace(/("token"\s*:\s*")([^"]{16})[^"]*(")/g, '$1$2…$3');
}

async function callApi(no, title, method, apiPath, displayUrl, options) {
  const opt = options || {};
  const headers = {};
  if (opt.token) headers.Authorization = 'Bearer ' + opt.token;
  if (opt.body) headers['Content-Type'] = 'application/json';

  const resp = await fetch(BASE + apiPath, {
    method,
    headers,
    body: opt.body ? JSON.stringify(opt.body) : undefined
  });
  const text = await resp.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* 非 JSON 原样展示 */ }

  const shownHeaders = Object.assign({}, headers);
  if (shownHeaders.Authorization) shownHeaders.Authorization = 'Bearer ' + maskToken(JSON.stringify({ token: opt.token })).split('"')[3];

  const item = {
    no,
    title,
    desc: opt.desc || '',
    method,
    url: displayUrl,
    headers: shownHeaders,
    body: opt.body || null,
    status: resp.status,
    response: maskToken(json ? JSON.stringify(json, null, 2) : text),
    expected: opt.expected === undefined ? 0 : opt.expected,
    pass: !!(json && Number(json.code) === (opt.expected === undefined ? 0 : opt.expected))
  };
  results.push(item);
  console.log((item.pass ? 'PASS' : 'FAIL'), no, title, 'code=' + (json ? json.code : '?'));
  return json;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function badge(method) {
  const colors = { GET: '#61affe', POST: '#49cc90', PUT: '#fca130', DELETE: '#f93e3e' };
  return '<span class="badge" style="background:' + (colors[method] || '#888') + '">' + method + '</span>';
}

function buildHtml(item) {
  const headers = Object.keys(item.headers).length
    ? Object.entries(item.headers).map(function (kv) { return kv[0] + ': ' + kv[1]; }).join('\n')
    : '（无）';
  return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>' + esc(item.title) + '</title>' +
    '<style>' +
    'body{margin:0;background:#f4f5f7;font-family:"Microsoft YaHei",Arial,sans-serif;color:#1f2329}' +
    '.wrap{width:1160px;margin:24px auto;background:#fff;border-radius:10px;box-shadow:0 4px 24px rgba(0,0,0,.08);overflow:hidden}' +
    '.head{padding:20px 28px;border-bottom:1px solid #eceef1;display:flex;align-items:center;gap:12px;flex-wrap:wrap}' +
    '.head h1{font-size:20px;margin:0}' +
    '.result{margin-left:auto;font-size:14px;font-weight:700;padding:5px 14px;border-radius:14px;color:#fff;background:' + (item.pass ? '#2ea121' : '#d93f3f') + '}' +
    '.urlbar{display:flex;align-items:center;gap:10px;padding:14px 28px;background:#fafbfc;border-bottom:1px solid #eceef1}' +
    '.badge{color:#fff;font-weight:700;font-size:13px;padding:6px 14px;border-radius:5px}' +
    '.url{font-family:Consolas,monospace;font-size:14px;color:#1f2329;word-break:break-all}' +
    '.cols{display:flex;gap:0}' +
    '.col{flex:1;padding:18px 28px;min-height:520px}' +
    '.col+.col{border-left:1px solid #eceef1}' +
    '.col h2{font-size:15px;margin:0 0 10px;color:#646a73}' +
    'pre{background:#1e1f22;color:#d5d9e0;padding:14px 16px;border-radius:8px;font-size:13px;line-height:1.65;white-space:pre-wrap;word-break:break-all;margin:0 0 16px}' +
    '.status{font-size:13px;color:#2ea121;font-weight:700;margin-bottom:8px}' +
    '.desc{font-size:13px;color:#646a73;margin:0 0 6px}' +
    '</style></head><body><div class="wrap">' +
    '<div class="head"><h1>' + item.no + '. ' + esc(item.title) + '</h1><span class="result">' + (item.pass ? 'PASS' : 'FAIL') + '</span></div>' +
    '<div class="urlbar">' + badge(item.method) + '<span class="url">' + esc(item.url) + '</span></div>' +
    '<div class="cols"><div class="col"><h2>Request</h2>' + (item.desc ? '<p class="desc">' + esc(item.desc) + '</p>' : '') +
    '<pre>' + esc(headers) + '</pre>' + (item.body ? '<pre>' + esc(JSON.stringify(item.body, null, 2)) + '</pre>' : '') + '</div>' +
    '<div class="col"><h2>Response</h2><div class="status">HTTP ' + item.status + ' · code ' + JSON.parse(item.response).code + '</div>' +
    '<pre>' + esc(item.response) + '</pre></div></div></div></body></html>';
}

async function main() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  fs.mkdirSync(HTML_DIR, { recursive: true });

  const suffix = String(Date.now()).slice(-5);
  const newUser = 'zymtest' + suffix;
  const newPhone = '139' + String(Date.now()).slice(-8);

  await callApi(1, '歌曲列表（分页）', 'GET', '/api/song/list?page=1&size=2', BASE + '/api/song/list?page=1&size=2', {
    desc: '分页返回 total 与 list，列表页使用'
  });

  await callApi(2, '歌曲详情', 'GET', '/api/song/detail/2', BASE + '/api/song/detail/2', {
    desc: '按 id 返回单条完整数据，含分类名与评论数'
  });

  await callApi(3, '歌曲搜索', 'GET', '/api/song/search?kw=' + encodeURIComponent('周杰伦') + '&page=1&size=2',
    BASE + '/api/song/search?kw=周杰伦&page=1&size=2', {
      desc: '关键词匹配歌名 / 歌手 / 专辑，分页返回'
    });

  const login = await callApi(4, '用户登录', 'POST', '/api/user/login', BASE + '/api/user/login', {
    desc: '返回 token 与用户信息，后续管理接口携带 token',
    body: { username: 'admin', password: '123456' }
  });
  if (login && login.data) adminToken = login.data.token;

  const reg = await callApi(5, '用户注册', 'POST', '/api/user/register', BASE + '/api/user/register', {
    desc: '校验用户名、手机号唯一，注册成功自动返回 token',
    body: { username: newUser, phone: newPhone, password: '123456', nickname: '接口测试用户' }
  });
  const newUserId = reg && reg.data && reg.data.user ? reg.data.user.zym_user_id : null;

  await callApi(6, '分类列表', 'GET', '/api/category/list', BASE + '/api/category/list', {
    desc: '返回全部分类，列表页筛选用'
  });

  await callApi(7, '评论列表', 'GET', '/api/comment/list?songId=4&page=1&size=2', BASE + '/api/comment/list?songId=4&page=1&size=2', {
    desc: '某首歌的评论列表，含昵称、头像与回复数'
  });

  const addSong = await callApi(8, '新增歌曲（后台）', 'POST', '/api/song', BASE + '/api/song', {
    desc: '需携带 token，管理员权限',
    token: adminToken,
    body: { title: '接口测试歌曲', artist: '测试歌手', album: '测试专辑', duration: 200, categoryId: 1 }
  });
  const songId = addSong && addSong.data ? addSong.data.zym_song_id : null;

  await callApi(9, '修改歌曲（后台）', 'PUT', '/api/song/' + songId, BASE + '/api/song/' + songId, {
    desc: '需携带 token，按 id 修改歌曲信息',
    token: adminToken,
    body: { title: '接口测试歌曲（已修改）', artist: '测试歌手' }
  });

  await callApi(10, '删除歌曲（后台）', 'DELETE', '/api/song/' + songId, BASE + '/api/song/' + songId, {
    desc: '需携带 token，删除后级联清理评论',
    token: adminToken
  });

  await callApi(11, '仪表盘统计', 'GET', '/api/stats/overview', BASE + '/api/stats/overview', {
    desc: '需携带 token，管理员仪表盘图表数据',
    token: adminToken
  });

  await callApi(12, '未登录拦截', 'POST', '/api/song', BASE + '/api/song', {
    desc: '不携带 token 调用后台新增接口，应返回 401',
    body: { title: '未授权测试' },
    expected: 401
  });

  if (newUserId) {
    await callApi(13, '删除用户（清理测试账号）', 'DELETE', '/api/user/' + newUserId, BASE + '/api/user/' + newUserId, {
      desc: '需携带 token，测试结束后清理注册的测试账号',
      token: adminToken
    });
  }

  fs.writeFileSync(path.join(OUT_DIR, 'api-test-data.json'), JSON.stringify(results, null, 2), 'utf8');

  results.forEach(function (item) {
    const no = String(item.no).padStart(2, '0');
    const htmlFile = path.join(HTML_DIR, 'case-' + no + '.html');
    fs.writeFileSync(htmlFile, buildHtml(item), 'utf8');
    execFileSync(CHROME, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--user-data-dir=' + CHROME_PROFILE,
      '--window-size=1250,1200',
      '--screenshot=' + path.join(SHOT_DIR, no + '-' + item.method.toLowerCase() + '.png'),
      'file:///' + htmlFile.replace(/\\/g, '/')
    ], { stdio: 'ignore' });
    console.log('screenshot', no, item.title);
  });

  fs.rmSync(HTML_DIR, { recursive: true, force: true });

  const lines = [];
  lines.push('# 接口测试报告');
  lines.push('');
  lines.push('> 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-09 | 大模型：DeepSeek-V4.1-Flash');
  lines.push('');
  lines.push('测试环境：Node.js + Express，`http://localhost:8219`，MySQL `zym_music`。');
  lines.push('测试方式：按接口文档逐个发送真实请求并记录状态码与响应体，截图见 `screenshots/`。');
  lines.push('');
  lines.push('| 序号 | 接口 | 方法 | 路径 | 期望 code | 实际 code | 结果 | 截图 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
  results.forEach(function (item) {
    const code = JSON.parse(item.response).code;
    const no = String(item.no).padStart(2, '0');
    // eslint-disable-next-line no-useless-escape
    lines.push('| ' + item.no + ' | ' + item.title + ' | ' + item.method + ' | `' + item.url.replace(BASE, '') + '` | ' +
      item.expected + ' | ' + code + ' | ' + (item.pass ? '通过' : '失败') + ' | [查看](screenshots/' + no + '-' + item.method.toLowerCase() + '.png) |');
  });
  lines.push('');
  lines.push('共 ' + results.length + ' 个用例，通过 ' + results.filter(function (r) { return r.pass; }).length + ' 个。');
  fs.writeFileSync(path.join(OUT_DIR, 'api-test-report.md'), lines.join('\n'), 'utf8');
  console.log('报告已生成：docs/api-test/api-test-report.md');
}

main().catch(function (err) {
  console.error('测试脚本执行失败：', err);
  process.exit(1);
});
