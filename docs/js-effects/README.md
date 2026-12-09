# JavaScript 效果与动画清单（截图）

项目：酷狗音乐模仿与制作 · 作者：赵予萌 · 学号：24002120219

截图均由 `run-effect-shots.js` 通过 Chrome DevTools 协议操作真实页面后自动截取，页面地址为 `http://localhost:8219`。

## 一、JavaScript 效果（8 个）

| 编号 | 效果 | 用途 | 触发方式 | 关键代码 | 截图 |
| --- | --- | --- | --- | --- | --- |
| 1 | 首页渲染 | 推荐入口卡片、精选歌单动态生成 | 页面加载 | `js/zym_index.js` 中 `zym_renderTiles()`、`zym_renderSongs()` 使用模板字符串渲染 `innerHTML` | ![首页渲染](screenshots/01-index-render.png) |
| 2 | 收藏切换 | 收藏/取消收藏状态切换 | 点击歌曲右侧收藏按钮 | `js/zym_index.js`：`classList.toggle('zym_song-like--active')` | ![收藏切换](screenshots/02-favorite-toggle.png) |
| 3 | 搜索历史 | 关键词搜索、历史记录与热搜展示 | 输入框回车、点击标签 | `js/zym_search.js`：`localStorage` 读写 + `keydown` 事件 | ![搜索历史](screenshots/03-search-history.png) |
| 4 | 表单校验 | 用户名、密码、邮箱、手机号格式校验 | 提交表单、输入时校验 | `js/zym_register.js`：正则 `.test()` 校验，错误提示写入 `.zym_register-error` | ![表单校验](screenshots/04-form-validation.png) |
| 5 | 登录态保持 | token 与用户信息持久化，刷新仍登录 | 登录成功、页面加载 | `js/zym_login.js`：`localStorage.setItem('zym_token')`，`profile.html` 调用 `/api/user/me` 校验 | ![登录态保持](screenshots/05-login-state.png) |
| 6 | 滚动恢复 | 页面往返时恢复滚动位置 | 点击页面入口、返回首页 | `js/zym_index.js`：`sessionStorage` 记录 `scrollY`，返回后 `window.scrollTo` 恢复 | ![滚动恢复](screenshots/06-scroll-restore.png) |
| 7 | 播放控制 | 播放/暂停、进度、收藏 | 点击播放按钮 | `js/zym_player.js`：切换播放状态并更新按钮与进度条 | ![播放控制](screenshots/07-player-control.png) |
| 8 | 后台管理 | 用户/歌曲/分类增删改查、分页搜索、Canvas 图表 | 点击菜单、翻页、搜索 | `js/zym_admin.js`：`zym_api()` 封装 fetch，Canvas 绘制趋势图与分类分布 | ![后台管理](screenshots/08-admin-manage.png) |

## 二、动画（3 处）

| 编号 | 类型 | 效果 | 用途 | 触发方式 | 关键代码 | 截图 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | transition | 悬停过渡 | 后台侧边导航悬停时背景与文字颜色渐变 | 鼠标移入「用户管理」，0.2s | `css/zym_admin.css`：`.zym_admin-nav-item:hover` + `transition` | ![悬停过渡](screenshots/09-hover-transition.png) |
| 2 | animation | 错误抖动 | 登录失败时表单左右抖动 | 提交错误账号触发，0.3s | `css/zym_login.css`：`@keyframes zym_login_shake` | ![错误抖动](screenshots/10-error-shake.png) |
| 3 | animation | 页面滑入 | 页面切换时滑入入场 | 打开关于页时触发 | `css/zym_about.css`：`@keyframes zym_about_page_in` | ![页面滑入](screenshots/11-page-slide-in.png) |

## 三、重新生成

保证后端已启动（`node backend/server.js`，端口 8219），在项目根目录执行：

```bash
node docs/js-effects/run-effect-shots.js
```

只重跑某一张：

```bash
node docs/js-effects/run-effect-shots.js 6
```
