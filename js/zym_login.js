/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* 登录页：调用后端真实接口，保存 token，刷新后自动校验登录态 */

const ZYM_TOKEN_KEY = "zym_token";
const ZYM_USER_KEY = "zym_user";
/* 通过 8219 端口访问时用同源接口；直接双击文件或其它端口打开时回退到本机后端 */
const ZYM_API = (window.location.port === "8219" ? "" : "http://localhost:8219") + "/api/user";

/* 与后端保持一致的正则：用户名、手机号、邮箱 */
const ZYM_USERNAME_REG = /^[a-zA-Z][a-zA-Z0-9_]{3,15}$/;
const ZYM_PHONE_REG = /^1[3-9]\d{9}$/;
const ZYM_EMAIL_REG = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

/* 登录成功后的跳转目标：支持 ?redirect=xxx.html，仅允许本项目页面 */
function zym_redirectTarget() {
  const zym_redirect = new URLSearchParams(window.location.search).get("redirect") || "";
  return /^[a-zA-Z0-9_]+\.html$/.test(zym_redirect) ? zym_redirect : "profile.html";
}

let zym_agreed = false;
let zym_toastTimer = null;

/* ---------- 轻提示 ---------- */
function zym_toast(zym_msg) {
  const zym_box = document.getElementById("zym_login_toast");
  zym_box.textContent = zym_msg;
  zym_box.classList.add("zym_login-toast--on");
  clearTimeout(zym_toastTimer);
  zym_toastTimer = setTimeout(function () {
    zym_box.classList.remove("zym_login-toast--on");
  }, 2200);
}

/* ---------- 面板错误提示 ---------- */
function zym_setError(zym_msg) {
  document.getElementById("zym_login_error").textContent = zym_msg || "";
}

/* ---------- 登录态读写 ---------- */
function zym_saveLogin(zym_token, zym_user) {
  localStorage.setItem(ZYM_TOKEN_KEY, zym_token);
  localStorage.setItem(ZYM_USER_KEY, JSON.stringify({
    userId: zym_user.zym_user_id,
    username: zym_user.zym_username,
    phone: zym_user.zym_phone || "",
    email: zym_user.zym_email || "",
    nickname: zym_user.zym_nickname,
    avatar: zym_user.zym_avatar || "",
    role: zym_user.zym_role,
    type: "password",
    loginTime: Date.now()
  }));
  console.log("[zym] 登录态已保存", zym_user.zym_username, "角色", zym_user.zym_role);
}

function zym_clearLogin() {
  localStorage.removeItem(ZYM_TOKEN_KEY);
  localStorage.removeItem(ZYM_USER_KEY);
  console.log("[zym] 登录态已失效，已清理本地 token");
}

/* ---------- 协议未勾选抖动 ---------- */
function zym_warnAgree() {
  const zym_agree = document.getElementById("zym_login_agree");
  zym_agree.classList.remove("zym_login-agree--shake");
  void zym_agree.offsetWidth;
  zym_agree.classList.add("zym_login-agree--shake");
  zym_toast("请先阅读并勾选用户协议");
}

/* ---------- 登录面板 ---------- */
function zym_openSheet() {
  document.getElementById("zym_login_sheet").classList.add("zym_login-sheet--open");
  document.getElementById("zym_login_mask").classList.add("zym_login-mask--open");
  document.getElementById("zym_login_sheet").setAttribute("aria-hidden", "false");
  zym_setError("");
  setTimeout(function () {
    document.getElementById("zym_login_account_input").focus();
  }, 280);
}

function zym_closeSheet() {
  document.getElementById("zym_login_sheet").classList.remove("zym_login-sheet--open");
  document.getElementById("zym_login_mask").classList.remove("zym_login-mask--open");
  document.getElementById("zym_login_sheet").setAttribute("aria-hidden", "true");
}

/* ---------- 账号格式校验：用户名 / 手机号 / 邮箱 ---------- */
function zym_checkAccount(zym_account) {
  if (/^\d+$/.test(zym_account)) {
    return ZYM_PHONE_REG.test(zym_account) ? "" : "手机号格式不正确，请输入 11 位手机号";
  }
  if (zym_account.indexOf("@") >= 0) {
    return ZYM_EMAIL_REG.test(zym_account) ? "" : "邮箱格式不正确";
  }
  return ZYM_USERNAME_REG.test(zym_account) ? "" : "用户名需 4-16 位，以字母开头，只含字母、数字和下划线";
}

/* ---------- 提交登录 ---------- */
async function zym_submitLogin(zym_event) {
  zym_event.preventDefault();

  const zym_account = document.getElementById("zym_login_account_input").value.trim();
  const zym_pwd = document.getElementById("zym_login_pwd_input").value;
  const zym_submit = document.getElementById("zym_login_submit");

  if (!zym_account) {
    zym_setError("请输入用户名、手机号或邮箱");
    return;
  }
  const zym_formatError = zym_checkAccount(zym_account);
  if (zym_formatError) {
    zym_setError(zym_formatError);
    return;
  }
  if (zym_pwd.length < 6 || zym_pwd.length > 20) {
    zym_setError("密码长度需为 6-20 位");
    return;
  }
  if (!zym_agreed) {
    zym_warnAgree();
    return;
  }

  zym_submit.disabled = true;
  zym_submit.textContent = "登录中…";
  zym_setError("");
  console.log("[zym] 提交登录", zym_account);

  try {
    const zym_resp = await fetch(ZYM_API + "/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: zym_account, password: zym_pwd })
    });
    const zym_data = await zym_resp.json();
    console.log("[zym] 登录接口返回", zym_data);

    if (zym_data.code !== 0) {
      zym_setError(zym_data.message || "登录失败");
      zym_toast(zym_data.message || "登录失败");
      return;
    }

    zym_saveLogin(zym_data.data.token, zym_data.data.user);
    zym_toast("登录成功，正在进入");
    setTimeout(function () {
      window.location.href = zym_redirectTarget();
    }, 800);
  } catch (zym_err) {
    console.error("[zym] 登录请求异常", zym_err);
    zym_setError("无法连接后端，请先启动后端并通过 http://localhost:8219/login.html 访问");
  } finally {
    zym_submit.disabled = false;
    zym_submit.textContent = "登 录";
  }
}

/* ---------- 刷新保持登录：有 token 就向后端校验 ---------- */
async function zym_restoreLogin() {
  const zym_token = localStorage.getItem(ZYM_TOKEN_KEY);
  if (!zym_token) return;

  try {
    const zym_resp = await fetch(ZYM_API + "/me", {
      headers: { Authorization: "Bearer " + zym_token }
    });
    const zym_data = await zym_resp.json();
    console.log("[zym] 校验本地登录态", zym_data);

    if (zym_data.code === 0 && zym_data.data) {
      zym_saveLogin(zym_token, zym_data.data);
      zym_toast("已登录（" + zym_data.data.zym_nickname + "），正在进入");
      setTimeout(function () {
        window.location.href = zym_redirectTarget();
      }, 800);
      return;
    }
  } catch (zym_err) {
    console.error("[zym] 校验登录态异常", zym_err);
  }

  zym_clearLogin();
}

/* ---------- 密码显示 / 隐藏 ---------- */
function zym_toggleEye() {
  const zym_input = document.getElementById("zym_login_pwd_input");
  const zym_eye = document.getElementById("zym_login_eye");
  const zym_show = zym_input.type === "password";
  zym_input.type = zym_show ? "text" : "password";
  zym_eye.classList.toggle("zym_login-eye--on", zym_show);
  zym_eye.setAttribute("aria-label", zym_show ? "隐藏密码" : "显示密码");
}

/* ---------- 事件绑定 ---------- */
function zym_bindLoginEvents() {
  /* 返回 */
  document.getElementById("zym_login_back").addEventListener("click", function (zym_event) {
    zym_event.preventDefault();
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = "index.html";
    }
  });

  /* 协议勾选 */
  const zym_check = document.getElementById("zym_login_check");
  zym_check.addEventListener("click", function () {
    zym_agreed = !zym_agreed;
    zym_check.classList.toggle("zym_login-check--on", zym_agreed);
    zym_check.setAttribute("aria-checked", String(zym_agreed));
    console.log("[zym] 用户协议勾选", zym_agreed);
  });
  zym_check.addEventListener("keydown", function (zym_event) {
    if (zym_event.key === "Enter" || zym_event.key === " ") {
      zym_event.preventDefault();
      zym_check.click();
    }
  });

  /* 协议链接 */
  document.querySelectorAll(".zym_login-policy").forEach(function (zym_link) {
    zym_link.addEventListener("click", function (zym_event) {
      zym_event.preventDefault();
      zym_toast("课程演示页面，协议内容暂未接入");
    });
  });

  /* 打开账号密码登录面板 */
  document.getElementById("zym_login_pwd").addEventListener("click", zym_openSheet);
  document.getElementById("zym_login_close").addEventListener("click", zym_closeSheet);
  document.getElementById("zym_login_mask").addEventListener("click", zym_closeSheet);
  document.getElementById("zym_login_eye").addEventListener("click", zym_toggleEye);

  /* 输入时清掉错误提示 */
  document.getElementById("zym_login_account_input").addEventListener("input", function () {
    zym_setError("");
  });
  document.getElementById("zym_login_pwd_input").addEventListener("input", function () {
    zym_setError("");
  });

  /* 表单提交 */
  document.getElementById("zym_login_form").addEventListener("submit", zym_submitLogin);

  /* 第三方登录：课程演示，不生成假登录态 */
  document.getElementById("zym_login_wechat").addEventListener("click", function () {
    zym_toast("第三方登录为课程演示入口，请使用账号密码登录");
  });
  document.getElementById("zym_login_qq").addEventListener("click", function () {
    zym_toast("第三方登录为课程演示入口，请使用账号密码登录");
  });

  /* 帮助 */
  document.getElementById("zym_login_help").addEventListener("click", function () {
    zym_toast("登录遇到问题？请使用测试账号 admin / 123456");
  });
}

/* 画布等比缩放：任何屏幕都完整展示 480×979 版式 */
function zym_fitStage() {
  const zym_stage = document.querySelector(".zym_login-stage");
  const zym_page = document.querySelector(".zym_login-page");
  if (!zym_stage || !zym_page) return;

  const zym_scale = Math.min(zym_stage.clientWidth / 480, zym_stage.clientHeight / 979);
  zym_page.style.transform = "scale(" + zym_scale + ")";
}

window.addEventListener("resize", zym_fitStage);

zym_fitStage();
zym_bindLoginEvents();
zym_restoreLogin();
console.log("[zym] 登录页初始化完成");
