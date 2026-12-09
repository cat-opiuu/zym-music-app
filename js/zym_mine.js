/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash */

/* 通过 8219 端口访问时用同源接口；直接双击文件或其它端口打开时回退到本机后端 */
const ZYM_API = (window.location.port === "8219" ? "" : "http://localhost:8219") + "/api/user";

// 最近播放数据
const zym_recentList = [
  { zym_tag: "单曲", zym_text: "陈粒 - 走马", zym_img: "images/zym_player_bg.jpg", zym_caption: "单曲", zym_count: "540" },
  { zym_tag: "频道", zym_text: "猜你喜欢", zym_img: "images/zym_recent_phone.svg", zym_caption: "猜你喜欢", zym_count: "" },
  { zym_tag: "视频", zym_text: "已播放视频 3", zym_img: "images/zym_recent_video.svg", zym_caption: "已播放视频", zym_count: "3" }
];

console.log("[zym] 我的页面数据", zym_recentList);

// 渲染最近播放卡片
function zym_renderRecent() {
  const zym_box = document.getElementById("zym_mine_recent");
  if (!zym_box) return;
  zym_box.innerHTML = zym_recentList.map(function (zym_item) {
    const zym_count = zym_item.zym_count ? `<span>${zym_item.zym_count}</span>` : "";
    return `
      <div class="zym_mine-recent-item">
        <div class="zym_mine-recent-card">
          <img src="${zym_item.zym_img}" alt="${zym_item.zym_text}">
          <span class="zym_mine-recent-tag">${zym_item.zym_tag}</span>
          <span class="zym_mine-recent-text">${zym_item.zym_text}</span>
          <svg class="zym_mine-recent-play" viewBox="0 0 24 24" fill="currentColor">
            <path d="M7 4.8v14.4L19 12z"/>
          </svg>
        </div>
        <div class="zym_mine-recent-cap">${zym_item.zym_caption}${zym_count}</div>
      </div>`;
  }).join("");
}

// 读取本地缓存的登录用户
function zym_readUser() {
  try {
    return JSON.parse(localStorage.getItem("zym_user") || "null");
  } catch (zym_err) {
    console.error("[zym] 登录态解析失败", zym_err);
    return null;
  }
}

// 后端用户对象 -> 前端登录态结构
function zym_mapUser(zym_user) {
  return {
    userId: zym_user.zym_user_id,
    username: zym_user.zym_username,
    phone: zym_user.zym_phone || "",
    email: zym_user.zym_email || "",
    nickname: zym_user.zym_nickname,
    avatar: zym_user.zym_avatar || "",
    role: zym_user.zym_role,
    type: "password",
    loginTime: Date.now()
  };
}

// 同步登录态：有 token 就请求 /api/user/me，刷新页面依然保持登录
async function zym_syncLoginState() {
  const zym_login = document.getElementById("zym_mine_login");
  const zym_tip = document.querySelector(".zym_mine-login-tip");
  if (!zym_login || !zym_tip) return;

  const zym_token = localStorage.getItem("zym_token");
  let zym_user = zym_readUser();

  if (!zym_token) {
    // 旧版模拟登录态没有 token，统一视为未登录
    if (zym_user) localStorage.removeItem("zym_user");
    return;
  }

  try {
    const zym_resp = await fetch(ZYM_API + "/me", {
      headers: { Authorization: "Bearer " + zym_token }
    });
    const zym_data = await zym_resp.json();
    console.log("[zym] 我的页校验登录态", zym_data);

    if (zym_data.code === 0 && zym_data.data) {
      zym_user = zym_mapUser(zym_data.data);
      localStorage.setItem("zym_user", JSON.stringify(zym_user));
    } else {
      localStorage.removeItem("zym_token");
      localStorage.removeItem("zym_user");
      zym_user = null;
    }
  } catch (zym_err) {
    console.error("[zym] 校验登录态异常，先使用本地缓存", zym_err);
  }

  if (!zym_user) return;

  console.log("[zym] 已登录用户", zym_user);
  zym_login.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="3.6"/><path d="M4.8 19.6c1.5-3.5 4.1-5.2 7.2-5.2s5.7 1.7 7.2 5.2z"/></svg>' + zym_user.nickname;
  zym_tip.textContent = (Number(zym_user.role) === 1 ? "管理员 · " : "已登录 · ") + "尊享精准推荐";

  /* 管理员账号显示后台管理入口 */
  const zym_adminLink = document.getElementById("zym_mine_admin");
  if (zym_adminLink) {
    zym_adminLink.hidden = Number(zym_user.role) !== 1;
    console.log("[zym] 后台管理入口", zym_adminLink.hidden ? "已隐藏" : "已显示");
  }
}

// 绑定交互
function zym_bindMineEvents() {
  const zym_login = document.getElementById("zym_mine_login");
  if (zym_login) {
    zym_login.addEventListener("click", function () {
      const zym_user = zym_readUser();
      if (!zym_user) {
        console.log("[zym] 点击立即登录，跳转登录页");
        window.location.href = "login.html";
        return;
      }
      if (window.confirm("确定退出登录吗？")) {
        localStorage.removeItem("zym_token");
        localStorage.removeItem("zym_user");
        console.log("[zym] 已退出登录，token 已清理");
        window.location.reload();
      }
    });
  }

  // 歌单分类切换
  const zym_chips = document.querySelectorAll(".zym_mine-chip");
  zym_chips.forEach(function (zym_chip) {
    zym_chip.addEventListener("click", function () {
      zym_chips.forEach(function (zym_item) { zym_item.classList.remove("zym_mine-chip--on"); });
      zym_chip.classList.add("zym_mine-chip--on");
      console.log("[zym] 切换歌单分类", zym_chip.textContent.trim());
    });
  });

  // 新建歌单
  const zym_create = document.getElementById("zym_mine_create");
  if (zym_create) {
    zym_create.addEventListener("click", function () {
      console.log("[zym] 点击新建歌单");
    });
  }

  // 最近播放卡片点击
  document.querySelectorAll(".zym_mine-recent-card").forEach(function (zym_card, zym_index) {
    zym_card.addEventListener("click", function () {
      console.log("[zym] 打开最近播放", zym_recentList[zym_index]);
    });
  });

  // 快捷入口与播放条按钮
  document.querySelectorAll(".zym_mine-entry, .zym_mine-pl-btn, .zym_mine-vip-btn, .zym_mine-coin").forEach(function (zym_el) {
    zym_el.addEventListener("click", function () {
      console.log("[zym] 我的页面点击", zym_el.className, zym_el.textContent.trim());
    });
  });
}

zym_syncLoginState();
zym_renderRecent();
zym_bindMineEvents();
