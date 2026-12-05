/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash */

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

// 同步登录态（登录页会把用户信息写入 localStorage）
function zym_syncLoginState() {
  const zym_login = document.getElementById("zym_mine_login");
  const zym_tip = document.querySelector(".zym_mine-login-tip");
  if (!zym_login || !zym_tip) return;

  let zym_user = null;
  try {
    zym_user = JSON.parse(localStorage.getItem("zym_user") || "null");
  } catch (zym_err) {
    console.error("[zym] 登录态解析失败", zym_err);
  }
  if (!zym_user) return;

  console.log("[zym] 已登录用户", zym_user);
  zym_login.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="3.6"/><path d="M4.8 19.6c1.5-3.5 4.1-5.2 7.2-5.2s5.7 1.7 7.2 5.2z"/></svg>' + zym_user.nickname;
  zym_tip.textContent = "已登录 · 尊享精准推荐";
}

// 绑定交互
function zym_bindMineEvents() {
  const zym_login = document.getElementById("zym_mine_login");
  if (zym_login) {
    zym_login.addEventListener("click", function () {
      let zym_user = null;
      try {
        zym_user = JSON.parse(localStorage.getItem("zym_user") || "null");
      } catch (zym_err) {
        console.error("[zym] 登录态解析失败", zym_err);
      }
      if (!zym_user) {
        console.log("[zym] 点击立即登录，跳转登录页");
        window.location.href = "zym_login.html";
        return;
      }
      if (window.confirm("确定退出登录吗？")) {
        localStorage.removeItem("zym_user");
        console.log("[zym] 已退出登录");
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
