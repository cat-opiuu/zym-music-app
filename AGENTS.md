# AGENTS.md

## 项目结构与技术栈

- 前端：项目根目录（前后端分离，页面直接放在根目录）
  - 原生 HTML、CSS、JavaScript，禁止使用任何第三方库、框架、CDN 链接
  - 目录结构：根目录下建 `css/`、`js/`、`fonts/`、`images/`、`data/` 子目录；`fonts/` 存放 iconfont 图标文件（如果有）
- 后端：`backend/` 目录，Node.js + Express，RESTful + MVC 风格；所有接口以 `/api/` 为前缀，端口固定为 `8219`
- 使用 `express.static` 托管项目根目录静态资源，并屏蔽 `/backend` 路径
- 后端通过 `cors` 中间件开放全部跨域访问，此配置仅用于课程作业
- 后端依赖安装：预先将 npm 源切换为国内镜像
  ```
  npm config set registry https://registry.npmmirror.com
  ```
- 后端依赖安装：`npm i 包名`
- 数据库：MySQL（用户名 root）
- 数据库凭据写入 `backend/.env`（变量名：`DB_USER`、`DB_PASSWORD`、`DB_HOST`、`DB_NAME`），不得出现在代码或 AGENTS.md 中；`.env` 同时加入 `.gitignore`
- 根据后端的要求自行建立和修改数据库表，每张表建立后，插入至少 8 条有真实业务意义的测试数据

## 命名与注释

- CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）一律以 `zym_` 开头
- 每个文件头部包含注释块：

  ```
  姓名：赵予萌 | 学号：24002120219 |
  时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称}
  ```

## 记录文件（一律追加写入，禁止覆盖已有内容）

- `zhaoyumeng_prompt.md`（项目根目录）：每次向 AI 发出开发指令后，追加记录：时间 | 提示词全文 | 大模型名称
- `backend/zym_interface.md`：每次创建或修改接口后，追加：接口路径 | HTTP 方法 | 请求参数（含示例）| 响应格式（含 JSON 示例）| 修改时间
- `backend/zym_database.md`：每次建表、改表或插入数据后，按执行顺序追加对应 SQL 语句（含测试数据的 INSERT），要求仅凭此文件即可在新机器上完整重建数据库
- 统一 JSON 响应格式：

  ```json
  { "code": 0, "message": "ok", "data": {} }
  ```

  `code = 0` 表示成功，非 0 表示失败；失败时 `data` 为 `null`

## 前端约定

- 服务器返回的数据和错误信息输出到浏览器控制台（`console.log` / `console.error`）
- 新建 HTML 页面后，在 `index.html` 中追加超链接入口；文件名包含 `detail` 的页面除外
- 能够使用 HTML5、CSS3 与原生 JavaScript（ES6+）独立完成不少于 8 个前台页面的设计与实现，页面结构完整、风格统一，达到企业基本视觉标准
- 能够按照前后端分离思想设计数据结构与接口，使用 JSON + fetch/AJAX 完成数据驱动渲染，实现列表、详情、搜索等不少于 5 个接口的调用
- 能够实现登录注册、登录态保持与鉴权拦截，完成不少于 3 个实体的后台 CRUD（数据库增删改查）、搜索、分页以及仪表盘图表
