/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-05 | 大模型：DeepSeek-V4.1-Flash */

/* 本地账户与登录态（后端接口未接入前使用 localStorage 模拟） */
const ZYM_USER_KEY = "zym_user";
const ZYM_ACCOUNT_KEY = "zym_accounts";

let zym_mode = "code";        // code | password | register
let zym_agreed = false;       // 是否勾选协议
let zym_code = "";            // 当前验证码
let zym_codePhone = "";       // 验证码对应的手机号
let zym_codeExpire = 0;       // 验证码过期时间
let zym_timer = null;         // 倒计时定时器
let zym_toastTimer = null;    // 提示定时器

/* 读取本地账户列表 */
function zym_getAccounts() {
  try {
    return JSON.parse(localStorage.getItem(ZYM_ACCOUNT_KEY) || "[]");
  } catch (zym_err) {
    console.error("[zym] 账户数据解析失败", zym_err);
    return [];
  }
}

/* 保存本地账户列表 */
function zym_saveAccounts(zym_list) {
  localStorage.setItem(ZYM_ACCOUNT_KEY, JSON.stringify(zym_list));
}

/* 保存登录态 */
function zym_saveUser(zym_user) {
  localStorage.setItem(ZYM_USER_KEY, JSON.stringify(zym_user));
  console.log("[zym] 登录成功，登录态已保存", zym_user);
}

/* 轻提示 */
function zym_toast(zym_msg) {
  const zym_box = document.getElementById("zym_login_toast");
  zym_box.textContent = zym_msg;
  zym_box.classList.add("zym_login-toast--on");
  clearTimeout(zym_toastTimer);
  zym_toastTimer = setTimeout(function () {
    zym_box.classList.remove("zym_login-toast--on");
  }, 2000);
}

/* 面板内错误提示 */
function zym_setError(zym_msg) {
  document.getElementById("zym_login_error").textContent = zym_msg || "";
}

/* 手机号格式校验 */
function zym_isPhone(zym_phone) {
  return /^1[3-9]\d{9}$/.test(zym_phone);
}

/* 协议未勾选时抖动提示 */
function zym_warnAgree() {
  const zym_agree = document.getElementById("zym_login_agree");
  zym_agree.classList.remove("zym_login-agree--shake");
  void zym_agree.offsetWidth;
  zym_agree.classList.add("zym_login-agree--shake");
  zym_toast("请先阅读并勾选用户协议");
}

/* 手机号脱敏 */
function zym_maskPhone(zym_phone) {
  return zym_phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2");
}

/* ============ 面板开关 ============ */
function zym_openSheet() {
  document.getElementById("zym_login_sheet").classList.add("zym_login-sheet--open");
  document.getElementById("zym_login_mask").classList.add("zym_login-mask--open");
  document.getElementById("zym_login_sheet").setAttribute("aria-hidden", "false");
  zym_setError("");
}

function zym_closeSheet() {
  document.getElementById("zym_login_sheet").classList.remove("zym_login-sheet--open");
  document.getElementById("zym_login_mask").classList.remove("zym_login-mask--open");
  document.getElementById("zym_login_sheet").setAttribute("aria-hidden", "true");
}

/* ============ 登录方式切换 ============ */
function zym_setMode(zym_next) {
  zym_mode = zym_next;
  zym_setError("");

  const zym_tabs = document.getElementById("zym_login_tabs");
  const zym_codeField = document.getElementById("zym_login_code_field");
  const zym_pwdField = document.getElementById("zym_login_pwd_field");
  const zym_confirmField = document.getElementById("zym_login_confirm_field");
  const zym_title = document.getElementById("zym_sheet_title");
  const zym_submit = document.getElementById("zym_login_submit");
  const zym_switchText = document.getElementById("zym_login_switch_text");
  const zym_switchBtn = document.getElementById("zym_login_switch");

  zym_tabs.style.display = zym_next === "register" ? "none" : "flex";

  document.querySelectorAll(".zym_login-tab").forEach(function (zym_tab) {
    zym_tab.classList.toggle("zym_login-tab--on", zym_tab.dataset.mode === zym_next);
  });

  const zym_isRegister = zym_next === "register";

  zym_codeField.hidden = zym_next === "password";
  zym_pwdField.hidden = zym_next === "code";
  zym_confirmField.hidden = !zym_isRegister;

  zym_title.textContent = zym_isRegister ? "手机号注册" : "手机号登录";
  zym_submit.textContent = zym_isRegister ? "注册并登录" : "登录";
  zym_switchText.textContent = zym_isRegister ? "已有账号？" : "还没有账号？";
  zym_switchBtn.textContent = zym_isRegister ? "去登录" : "立即注册";

  console.log("[zym] 切换登录方式", zym_mode);
}

/* ============ 获取验证码 ============ */
function zym_startCountdown() {
  const zym_btn = document.getElementById("zym_login_code_btn");
  let zym_left = 60;

  zym_btn.disabled = true;
  zym_btn.textContent = zym_left + "s后重发";

  clearInterval(zym_timer);
  zym_timer = setInterval(function () {
    zym_left -= 1;
    if (zym_left <= 0) {
      clearInterval(zym_timer);
      zym_btn.disabled = false;
      zym_btn.textContent = "获取验证码";
      return;
    }
    zym_btn.textContent = zym_left + "s后重发";
  }, 1000);
}

function zym_sendCode() {
  const zym_phone = document.getElementById("zym_login_phone_input").value.trim();

  if (!zym_isPhone(zym_phone)) {
    zym_setError("请输入正确的 11 位手机号");
    zym_toast("手机号格式不正确");
    return;
  }

  zym_code = String(Math.floor(100000 + Math.random() * 900000));
  zym_codePhone = zym_phone;
  zym_codeExpire = Date.now() + 5 * 60 * 1000;

  console.log("[zym] 模拟发送验证码", zym_phone, zym_code);
  zym_setError("");
  zym_toast("验证码已发送（演示）：" + zym_code);
  zym_startCountdown();
}

/* ============ 校验验证码 ============ */
function zym_checkCode(zym_phone) {
  const zym_input = document.getElementById("zym_login_code_input").value.trim();

  if (!/^\d{6}$/.test(zym_input)) {
    zym_setError("请输入 6 位数字验证码");
    return false;
  }
  if (!zym_code || zym_codePhone !== zym_phone || Date.now() > zym_codeExpire) {
    zym_setError("验证码已失效，请重新获取");
    return false;
  }
  if (zym_input !== zym_code) {
    zym_setError("验证码不正确");
    return false;
  }
  return true;
}

/* ============ 提交 ============ */
function zym_submitForm(zym_event) {
  zym_event.preventDefault();

  const zym_phone = document.getElementById("zym_login_phone_input").value.trim();
  const zym_pwd = document.getElementById("zym_login_pwd_input").value;
  const zym_confirm = document.getElementById("zym_login_confirm_input").value;
  const zym_accounts = zym_getAccounts();

  if (!zym_isPhone(zym_phone)) {
    zym_setError("请输入正确的 11 位手机号");
    return;
  }
  if (!zym_agreed) {
    zym_warnAgree();
    return;
  }

  if (zym_mode === "register") {
    if (!zym_checkCode(zym_phone)) return;
    if (zym_pwd.length < 6 || zym_pwd.length > 20) {
      zym_setError("密码长度需为 6-20 位");
      return;
    }
    if (zym_pwd !== zym_confirm) {
      zym_setError("两次输入的密码不一致");
      return;
    }
    if (zym_accounts.some(function (zym_item) { return zym_item.phone === zym_phone; })) {
      zym_setError("该手机号已注册，请直接登录");
      return;
    }

    const zym_user = {
      phone: zym_phone,
      password: zym_pwd,
      nickname: "酷狗用户" + zym_phone.slice(-4)
    };
    zym_accounts.push(zym_user);
    zym_saveAccounts(zym_accounts);
    zym_finishLogin(zym_user, "注册成功，正在进入");
    return;
  }

  if (zym_mode === "password") {
    const zym_account = zym_accounts.find(function (zym_item) { return zym_item.phone === zym_phone; });
    if (!zym_account) {
      zym_setError("账号不存在，请先注册");
      return;
    }
    if (!zym_pwd) {
      zym_setError("请输入登录密码");
      return;
    }
    if (zym_account.password !== zym_pwd) {
      zym_setError("密码错误，请重新输入");
      return;
    }
    zym_finishLogin(zym_account, "登录成功，正在进入");
    return;
  }

  /* 验证码登录：未注册手机号自动创建账号 */
  if (!zym_checkCode(zym_phone)) return;

  let zym_account = zym_accounts.find(function (zym_item) { return zym_item.phone === zym_phone; });
  if (!zym_account) {
    zym_account = { phone: zym_phone, password: "", nickname: "酷狗用户" + zym_phone.slice(-4) };
    zym_accounts.push(zym_account);
    zym_saveAccounts(zym_accounts);
  }
  zym_finishLogin(zym_account, "登录成功，正在进入");
}

/* 登录成功收尾 */
function zym_finishLogin(zym_account, zym_tip) {
  zym_saveUser({
    phone: zym_account.phone,
    nickname: zym_account.nickname,
    type: "phone",
    loginTime: Date.now()
  });
  zym_setError("");
  zym_toast(zym_tip + "（" + zym_maskPhone(zym_account.phone) + "）");
  setTimeout(function () {
    window.location.href = "zym_mine.html";
  }, 900);
}

/* 第三方登录（模拟授权） */
function zym_thirdLogin(zym_type) {
  if (!zym_agreed) {
    zym_warnAgree();
    return;
  }
  const zym_label = zym_type === "wechat" ? "微信" : "QQ";
  zym_toast("正在唤起" + zym_label + "授权…");
  setTimeout(function () {
    zym_saveUser({
      phone: "",
      nickname: zym_label + "用户",
      type: zym_type,
      loginTime: Date.now()
    });
    zym_toast(zym_label + "授权成功，正在进入");
    setTimeout(function () {
      window.location.href = "zym_mine.html";
    }, 800);
  }, 900);
}

/* ============ 事件绑定 ============ */
function zym_bindLoginEvents() {
  /* 返回上一页 */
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

  /* 协议文本链接 */
  document.querySelectorAll(".zym_login-policy").forEach(function (zym_link) {
    zym_link.addEventListener("click", function (zym_event) {
      zym_event.preventDefault();
      zym_toast("课程演示页面，协议内容暂未接入");
    });
  });

  /* 手机号登录面板 */
  document.getElementById("zym_login_phone").addEventListener("click", function () {
    zym_setMode("code");
    zym_openSheet();
  });
  document.getElementById("zym_login_more").addEventListener("click", function () {
    zym_toast("暂未开放更多登录方式");
  });
  document.getElementById("zym_login_close").addEventListener("click", zym_closeSheet);
  document.getElementById("zym_login_mask").addEventListener("click", zym_closeSheet);

  /* 登录方式 tab */
  document.querySelectorAll(".zym_login-tab").forEach(function (zym_tab) {
    zym_tab.addEventListener("click", function () {
      zym_setMode(zym_tab.dataset.mode);
    });
  });

  /* 注册 / 登录切换 */
  document.getElementById("zym_login_switch").addEventListener("click", function () {
    zym_setMode(zym_mode === "register" ? "code" : "register");
  });

  /* 验证码 */
  document.getElementById("zym_login_code_btn").addEventListener("click", zym_sendCode);

  /* 输入过滤 */
  document.getElementById("zym_login_phone_input").addEventListener("input", function (zym_event) {
    zym_event.target.value = zym_event.target.value.replace(/\D/g, "").slice(0, 11);
    zym_setError("");
  });
  document.getElementById("zym_login_code_input").addEventListener("input", function (zym_event) {
    zym_event.target.value = zym_event.target.value.replace(/\D/g, "").slice(0, 6);
  });

  /* 表单提交 */
  document.getElementById("zym_login_form").addEventListener("submit", zym_submitForm);

  /* 第三方登录 */
  document.getElementById("zym_login_wechat").addEventListener("click", function () {
    zym_thirdLogin("wechat");
  });
  document.getElementById("zym_login_qq").addEventListener("click", function () {
    zym_thirdLogin("qq");
  });

  /* 帮助 */
  document.getElementById("zym_login_help").addEventListener("click", function () {
    zym_toast("登录遇到问题？请联系在线客服（演示）");
  });
}

/* 画布等比缩放：任何屏幕都完整展示 480×979 版式，不出现滚动 */
function zym_fitStage() {
  const zym_stage = document.querySelector(".zym_login-stage");
  const zym_page = document.querySelector(".zym_login-page");
  if (!zym_stage || !zym_page) return;

  const zym_scale = Math.min(zym_stage.clientWidth / 480, zym_stage.clientHeight / 979);
  zym_page.style.transform = "scale(" + zym_scale + ")";
}

window.addEventListener("resize", zym_fitStage);

console.log("[zym] 登录页初始化，本地账户数", zym_getAccounts().length);
zym_fitStage();
zym_bindLoginEvents();
