/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* 注册页：用户名 / 手机号 / 邮箱正则校验，调用后端注册接口并保存 token */

const ZYM_TOKEN_KEY = "zym_token";
const ZYM_USER_KEY = "zym_user";
/* 通过 8219 端口访问时用同源接口；直接双击文件或其它端口打开时回退到本机后端 */
const ZYM_API = (window.location.port === "8219" ? "" : "http://localhost:8219") + "/api/user";

const ZYM_USERNAME_REG = /^[a-zA-Z][a-zA-Z0-9_]{3,15}$/;
const ZYM_PHONE_REG = /^1[3-9]\d{9}$/;
const ZYM_EMAIL_REG = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

/* 注册成功后的跳转目标：支持 ?redirect=xxx.html，仅允许本项目页面 */
function zym_redirectTarget() {
  const zym_redirect = new URLSearchParams(window.location.search).get("redirect") || "";
  return /^[a-zA-Z0-9_]+\.html$/.test(zym_redirect) ? zym_redirect : "profile.html";
}

let zym_agreed = false;
let zym_toastTimer = null;

/* ---------- 轻提示 ---------- */
function zym_toast(zym_msg) {
  const zym_box = document.getElementById("zym_register_toast");
  zym_box.textContent = zym_msg;
  zym_box.classList.add("zym_register-toast--on");
  clearTimeout(zym_toastTimer);
  zym_toastTimer = setTimeout(function () {
    zym_box.classList.remove("zym_register-toast--on");
  }, 2200);
}

function zym_setError(zym_msg) {
  document.getElementById("zym_register_error").textContent = zym_msg || "";
}

function zym_warnAgree() {
  const zym_agree = document.querySelector(".zym_register-agree");
  zym_agree.classList.remove("zym_register-agree--shake");
  void zym_agree.offsetWidth;
  zym_agree.classList.add("zym_register-agree--shake");
  zym_toast("请先阅读并勾选用户协议");
}

/* ---------- 保存登录态 ---------- */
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
  console.log("[zym] 注册成功，登录态已保存", zym_user.zym_username);
}

/* ---------- 提交注册 ---------- */
async function zym_submitRegister(zym_event) {
  zym_event.preventDefault();

  const zym_username = document.getElementById("zym_register_username").value.trim();
  const zym_phone = document.getElementById("zym_register_phone").value.trim();
  const zym_email = document.getElementById("zym_register_email").value.trim();
  const zym_pwd = document.getElementById("zym_register_pwd").value;
  const zym_confirm = document.getElementById("zym_register_confirm").value;
  const zym_submit = document.getElementById("zym_register_submit");

  if (!ZYM_USERNAME_REG.test(zym_username)) {
    zym_setError("用户名需 4-16 位，以字母开头，只含字母、数字和下划线");
    return;
  }
  if (!ZYM_PHONE_REG.test(zym_phone)) {
    zym_setError("请输入正确的 11 位手机号");
    return;
  }
  if (zym_email && !ZYM_EMAIL_REG.test(zym_email)) {
    zym_setError("邮箱格式不正确");
    return;
  }
  if (zym_pwd.length < 6 || zym_pwd.length > 20) {
    zym_setError("密码长度需为 6-20 位");
    return;
  }
  if (zym_pwd !== zym_confirm) {
    zym_setError("两次输入的密码不一致");
    return;
  }
  if (!zym_agreed) {
    zym_warnAgree();
    return;
  }

  zym_submit.disabled = true;
  zym_submit.textContent = "注册中…";
  zym_setError("");
  console.log("[zym] 提交注册", zym_username, zym_phone);

  try {
    const zym_resp = await fetch(ZYM_API + "/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: zym_username,
        phone: zym_phone,
        email: zym_email,
        password: zym_pwd
      })
    });
    const zym_data = await zym_resp.json();
    console.log("[zym] 注册接口返回", zym_data);

    if (zym_data.code !== 0) {
      zym_setError(zym_data.message || "注册失败");
      zym_toast(zym_data.message || "注册失败");
      return;
    }

    zym_saveLogin(zym_data.data.token, zym_data.data.user);
    zym_toast("注册成功，正在进入");
    setTimeout(function () {
      window.location.href = zym_redirectTarget();
    }, 900);
  } catch (zym_err) {
    console.error("[zym] 注册请求异常", zym_err);
    zym_setError("无法连接后端，请先启动后端并通过 http://localhost:8219/register.html 访问");
  } finally {
    zym_submit.disabled = false;
    zym_submit.textContent = "注册并登录";
  }
}

/* ---------- 事件绑定 ---------- */
function zym_bindRegisterEvents() {
  /* 协议勾选 */
  const zym_check = document.getElementById("zym_register_check");
  zym_check.addEventListener("click", function () {
    zym_agreed = !zym_agreed;
    zym_check.classList.toggle("zym_register-check--on", zym_agreed);
    zym_check.setAttribute("aria-checked", String(zym_agreed));
    console.log("[zym] 注册协议勾选", zym_agreed);
  });
  zym_check.addEventListener("keydown", function (zym_event) {
    if (zym_event.key === "Enter" || zym_event.key === " ") {
      zym_event.preventDefault();
      zym_check.click();
    }
  });

  /* 协议链接 */
  document.querySelectorAll(".zym_register-policy").forEach(function (zym_link) {
    zym_link.addEventListener("click", function (zym_event) {
      zym_event.preventDefault();
      zym_toast("课程演示页面，协议内容暂未接入");
    });
  });

  /* 手机号只允许数字 */
  document.getElementById("zym_register_phone").addEventListener("input", function (zym_event) {
    zym_event.target.value = zym_event.target.value.replace(/\D/g, "").slice(0, 11);
    zym_setError("");
  });

  /* 其它输入框：输入时清掉错误提示 */
  ["zym_register_username", "zym_register_email", "zym_register_pwd", "zym_register_confirm"].forEach(function (zym_id) {
    document.getElementById(zym_id).addEventListener("input", function () {
      zym_setError("");
    });
  });

  document.getElementById("zym_register_form").addEventListener("submit", zym_submitRegister);
}

zym_bindRegisterEvents();
console.log("[zym] 注册页初始化完成");
