/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-09 | 大模型：DeepSeek-V4.1-Flash */
/* JavaScript 效果与动画截图脚本：通过 Chrome DevTools 协议操作真实页面后截图
   用法：启动后端（8219）后执行 node docs/js-effects/run-effect-shots.js */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://localhost:8219';
const OUT = path.join(__dirname, 'screenshots');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const pending = new Map();
    let seq = 0;
    ws.addEventListener('open', () => {
      resolve({
        send(method, params) {
          const id = ++seq;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params: params || {} }));
          });
        },
        close() { ws.close(); }
      });
    });
    ws.addEventListener('error', reject);
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) p.rej(new Error(msg.error.message));
        else p.res(msg.result);
      }
    });
  });
}

async function openPage(port, width, height) {
  const profile = path.join(__dirname, '.chrome-tmp-' + port);
  const proc = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--no-default-browser-check', '--disable-extensions',
    '--remote-debugging-port=' + port,
    '--user-data-dir=' + profile,
    '--window-size=' + width + ',' + height,
    'about:blank'
  ], { stdio: 'ignore' });

  let target = null;
  for (let i = 0; i < 100 && !target; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
      target = list.find((t) => t.type === 'page');
    } catch (e) { /* Chrome 还没起来 */ }
    if (!target) await sleep(100);
  }
  if (!target) throw new Error('Chrome 启动失败');

  const cdp = await connect(target.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 2, mobile: false
  });
  return { proc, cdp, profile };
}

async function js(cdp, expression) {
  const r = await cdp.send('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true
  });
  return r.result && r.result.value;
}

async function go(cdp, url, wait) {
  await cdp.send('Page.navigate', { url });
  await sleep(wait || 900);
}

async function shot(cdp, name, clip) {
  const params = { format: 'png', captureBeyondViewport: false };
  if (clip) params.clip = { x: clip.x, y: clip.y, width: clip.width, height: clip.height, scale: 2 };
  const r = await cdp.send('Page.captureScreenshot', params);
  fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64'));
  console.log('已截图', name);
}

async function close(page) {
  try { page.cdp.close(); } catch (e) { /* 忽略 */ }
  page.proc.kill();
  await sleep(800);
  try { fs.rmSync(page.profile, { recursive: true, force: true }); } catch (e) { /* 忽略 */ }
}

async function runCase(no, name, viewport, steps) {
  /* 支持只重跑指定编号：node run-effect-shots.js 6 */
  if (process.argv[2] && Number(process.argv[2]) !== no) return;
  const page = await openPage(9400 + no, viewport[0], viewport[1]);
  try {
    await steps(page.cdp);
  } catch (e) {
    console.error('用例失败', name, e.message);
  } finally {
    await close(page);
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  /* 清理上次运行残留的临时 Chrome 配置目录 */
  fs.readdirSync(__dirname)
    .filter((n) => n.startsWith('.chrome-tmp-'))
    .forEach((n) => { try { fs.rmSync(path.join(__dirname, n), { recursive: true, force: true }); } catch (e) { /* 忽略 */ } });

  /* 先登录拿 token 与用户信息，供“登录态保持”“后台管理”截图使用 */
  const loginRes = await fetch(BASE + '/api/user/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: '123456' })
  });
  const login = await loginRes.json();
  const token = login.data.token;
  const user = login.data.user;

  /* 01 首页渲染 */
  await runCase(1, '首页渲染', [520, 1000], async (cdp) => {
    await go(cdp, BASE + '/index.html', 1000);
    await shot(cdp, '01-index-render.png');
  });

  /* 02 收藏切换 */
  await runCase(2, '收藏切换', [520, 1000], async (cdp) => {
    await go(cdp, BASE + '/index.html', 1000);
    await js(cdp, "document.querySelectorAll('.zym_song-like')[1].click()");
    await sleep(400);
    await shot(cdp, '02-favorite-toggle.png');
  });

  /* 03 搜索历史 */
  await runCase(3, '搜索历史', [520, 1000], async (cdp) => {
    await go(cdp, BASE + '/list.html', 900);
    await js(cdp, "const i=document.getElementById('zym_search_input');i.value='周杰伦';i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));");
    await sleep(500);
    await shot(cdp, '03-search-history.png');
  });

  /* 04 表单校验 */
  await runCase(4, '表单校验', [520, 1000], async (cdp) => {
    await go(cdp, BASE + '/register.html', 900);
    await js(cdp, [
      "document.getElementById('zym_register_username').value='ab';",
      "document.getElementById('zym_register_phone').value='123';",
      "document.getElementById('zym_register_email').value='bad-email';",
      "document.getElementById('zym_register_pwd').value='123';",
      "document.getElementById('zym_register_confirm').value='456';",
      "document.getElementById('zym_register_check').click();",
      "document.getElementById('zym_register_submit').click();"
    ].join(''));
    await sleep(150);
    await shot(cdp, '04-form-validation.png');
  });

  /* 05 登录态保持：写入 token 后打开“我的”页面 */
  await runCase(5, '登录态保持', [520, 1000], async (cdp) => {
    await go(cdp, BASE + '/index.html', 600);
    await js(cdp, "localStorage.setItem('zym_token', " + JSON.stringify(token) + ");localStorage.setItem('zym_user', " + JSON.stringify(JSON.stringify(user)) + ");");
    await go(cdp, BASE + '/profile.html', 1400);
    await shot(cdp, '05-login-state.png');
  });

  /* 06 滚动恢复：首页滚到底 → 进关于页 → 返回 */
  await runCase(6, '滚动恢复', [520, 900], async (cdp) => {
    await go(cdp, BASE + '/index.html', 1000);
    await js(cdp, "document.documentElement.style.scrollBehavior='auto';window.scrollTo(0, document.body.scrollHeight);");
    await sleep(400);
    await js(cdp, "document.querySelector('.zym_about-entry a[href=\"about.html\"]').click();");
    await sleep(900);
    await js(cdp, "document.getElementById('zym_about_back').click()");
    await sleep(1200);
    await shot(cdp, '06-scroll-restore.png');
  });

  /* 07 播放控制 */
  await runCase(7, '播放控制', [520, 1000], async (cdp) => {
    await go(cdp, BASE + '/detail.html', 1000);
    await js(cdp, "document.getElementById('zym_play').click()");
    await sleep(400);
    await shot(cdp, '07-player-control.png');
  });

  /* 08 后台管理（含用户表格与 Canvas 图表） */
  await runCase(8, '后台管理', [1440, 1000], async (cdp) => {
    await go(cdp, BASE + '/index.html', 600);
    await js(cdp, "localStorage.setItem('zym_token', " + JSON.stringify(token) + ");localStorage.setItem('zym_user', " + JSON.stringify(JSON.stringify(user)) + ");");
    await go(cdp, BASE + '/admin.html', 1800);
    await shot(cdp, '08-admin-manage.png');
  });

  /* 09 动画：悬停过渡（后台导航项背景过渡） */
  await runCase(9, '悬停过渡', [1440, 1000], async (cdp) => {
    await go(cdp, BASE + '/index.html', 600);
    await js(cdp, "localStorage.setItem('zym_token', " + JSON.stringify(token) + ");localStorage.setItem('zym_user', " + JSON.stringify(JSON.stringify(user)) + ");");
    await go(cdp, BASE + '/admin.html', 1600);
    const rect = await js(cdp, "(()=>{const r=document.querySelectorAll('.zym_admin-nav-item')[1].getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y });
    await sleep(400);
    await shot(cdp, '09-hover-transition.png', { x: 0, y: 0, width: 340, height: 520 });
  });

  /* 10 动画：错误抖动（提交后 120ms 截取动画过程） */
  await runCase(10, '错误抖动', [520, 1000], async (cdp) => {
    await go(cdp, BASE + '/login.html', 900);
    await js(cdp, "document.getElementById('zym_login_check').click();document.getElementById('zym_login_pwd').click();");
    await sleep(500);
    await js(cdp, "document.getElementById('zym_login_account_input').value='admin';document.getElementById('zym_login_pwd_input').value='000000';document.getElementById('zym_login_submit').click();");
    await sleep(150);
    await shot(cdp, '10-error-shake.png');
  });

  /* 11 动画：页面滑入（打开关于页瞬间截图） */
  await runCase(11, '页面滑入', [520, 1000], async (cdp) => {
    await go(cdp, BASE + '/about.html', 130);
    await shot(cdp, '11-page-slide-in.png');
  });

  console.log('全部截图完成，输出目录：', OUT);
}

main().catch((e) => { console.error(e); process.exit(1); });
