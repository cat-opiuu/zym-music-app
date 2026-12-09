/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-09 | 大模型：DeepSeek-V4.1-Flash */

/* 后台管理：管理员鉴权、用户/歌曲/分类 CRUD、搜索分页、原生 Canvas 仪表盘 */

/* 通过 8219 端口访问时用同源接口；直接双击文件或其它端口打开时回退到本机后端 */
const ZYM_API_BASE = window.location.port === "8219" ? "" : "http://localhost:8219";

const zym_state = {
  user: null,
  users: { page: 1, size: 10, total: 0, keyword: "", list: [] },
  songs: { page: 1, size: 10, total: 0, keyword: "", categoryId: "", list: [] },
  categories: [],
  categoryKeyword: "",
  chartTrend: null,
  chartCategory: null
};

let zym_modalSubmit = null;
let zym_toastTimer = null;
let zym_resizeTimer = null;

/* ============ 基础工具 ============ */
function zym_qs(zym_id) {
  return document.getElementById(zym_id);
}

function zym_esc(zym_value) {
  return String(zym_value === null || zym_value === undefined ? "" : zym_value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function zym_fmtDate(zym_value) {
  if (!zym_value) return "-";
  const zym_date = new Date(zym_value);
  if (isNaN(zym_date.getTime())) return String(zym_value).slice(0, 16);
  const zym_pad = function (zym_num) { return String(zym_num).padStart(2, "0"); };
  return zym_date.getFullYear() + "-" + zym_pad(zym_date.getMonth() + 1) + "-" + zym_pad(zym_date.getDate()) +
    " " + zym_pad(zym_date.getHours()) + ":" + zym_pad(zym_date.getMinutes());
}

function zym_num(zym_value) {
  return Number(zym_value || 0).toLocaleString("zh-CN");
}

/* 轻提示 */
function zym_toast(zym_msg) {
  const zym_box = zym_qs("zym_admin_toast");
  if (!zym_box) return;
  zym_box.textContent = zym_msg;
  zym_box.classList.add("zym_admin-toast--on");
  clearTimeout(zym_toastTimer);
  zym_toastTimer = setTimeout(function () {
    zym_box.classList.remove("zym_admin-toast--on");
  }, 2200);
}

/* 统一请求：自动带 token，401 自动退出 */
async function zym_api(zym_path, zym_options) {
  const zym_options2 = zym_options || {};
  const zym_headers = Object.assign({}, zym_options2.headers || {});
  const zym_token = localStorage.getItem("zym_token");

  if (zym_token) zym_headers.Authorization = "Bearer " + zym_token;
  if (zym_options2.body && !zym_headers["Content-Type"]) zym_headers["Content-Type"] = "application/json";

  const zym_resp = await fetch(ZYM_API_BASE + zym_path, Object.assign({}, zym_options2, { headers: zym_headers }));

  if (zym_resp.status === 401) {
    zym_logout("登录已失效，请重新登录");
    throw new Error("unauthorized");
  }

  let zym_data;
  try {
    zym_data = await zym_resp.json();
  } catch (zym_err) {
    throw new Error("服务响应异常，请确认后端已启动");
  }

  if (zym_data.code === 401) {
    zym_logout("登录已失效，请重新登录");
    throw new Error("unauthorized");
  }
  return zym_data;
}

function zym_logout(zym_msg) {
  localStorage.removeItem("zym_token");
  localStorage.removeItem("zym_user");
  if (zym_msg) zym_toast(zym_msg);
  setTimeout(function () {
    window.location.href = "login.html?redirect=admin.html";
  }, zym_msg ? 700 : 0);
}

/* ============ 管理员鉴权 ============ */
async function zym_guard() {
  const zym_token = localStorage.getItem("zym_token");
  if (!zym_token) {
    zym_logout("请先登录管理员账号");
    return false;
  }

  try {
    const zym_data = await zym_api("/api/user/me");
    if (zym_data.code !== 0 || !zym_data.data) {
      zym_logout(zym_data.message || "登录已失效");
      return false;
    }
    if (Number(zym_data.data.zym_role) !== 1) {
      zym_toast("当前账号不是管理员，无权访问后台");
      setTimeout(function () { window.location.href = "profile.html"; }, 1200);
      return false;
    }
    zym_state.user = zym_data.data;
    zym_qs("zym_admin_user").textContent = zym_data.data.zym_nickname + " · 管理员";
    console.log("[zym] 管理员已登录", zym_data.data);
    return true;
  } catch (zym_err) {
    if (zym_err.message !== "unauthorized") {
      console.error("[zym] 鉴权异常", zym_err);
      zym_toast("无法连接后端，请先启动后端服务");
    }
    return false;
  }
}

/* ============ 视图切换 ============ */
const ZYM_VIEW_META = {
  dashboard: { title: "数据概览", sub: "仪表盘 · 平台运营数据一览" },
  users: { title: "用户管理", sub: "用户列表 · 搜索 / 分页 / 编辑 / 删除" },
  songs: { title: "歌曲管理", sub: "曲库维护 · 搜索 / 分页 / 新增 / 编辑 / 删除" },
  categories: { title: "分类管理", sub: "分类维护 · 搜索 / 新增 / 编辑 / 删除" }
};

function zym_switchView(zym_view) {
  console.log("[zym] 切换后台视图", zym_view);

  document.querySelectorAll(".zym_admin-nav-item").forEach(function (zym_item) {
    zym_item.classList.toggle("zym_admin-nav-item--on", zym_item.dataset.zymView === zym_view);
  });

  document.querySelectorAll(".zym_admin-view").forEach(function (zym_section) {
    zym_section.hidden = zym_section.dataset.zymView !== zym_view;
  });

  const zym_meta = ZYM_VIEW_META[zym_view];
  zym_qs("zym_admin_title").textContent = zym_meta.title;
  zym_qs("zym_admin_subtitle").textContent = zym_meta.sub;

  if (zym_view === "dashboard") zym_loadDashboard();
  if (zym_view === "users") zym_loadUsers(1);
  if (zym_view === "songs") zym_loadSongs(1);
  if (zym_view === "categories") zym_loadCategories();
}

/* ============ 仪表盘 ============ */
async function zym_loadDashboard() {
  try {
    const zym_data = await zym_api("/api/stats/overview");
    if (zym_data.code !== 0) return zym_toast(zym_data.message || "统计数据加载失败");

    const zym_total = zym_data.data.zym_total || {};
    zym_qs("zym_admin_stat_user").textContent = zym_num(zym_total.zym_user);
    zym_qs("zym_admin_stat_song").textContent = zym_num(zym_total.zym_song);
    zym_qs("zym_admin_stat_category").textContent = zym_num(zym_total.zym_category);
    zym_qs("zym_admin_stat_comment").textContent = zym_num(zym_total.zym_comment);
    zym_qs("zym_admin_stat_play").textContent = zym_num(zym_total.zym_play);

    const zym_top = zym_data.data.zym_topSongs || [];
    zym_qs("zym_admin_top_rows").innerHTML = zym_top.length ? zym_top.map(function (zym_song, zym_index) {
      return "<tr>" +
        "<td><b>" + (zym_index + 1) + "</b></td>" +
        "<td>" + zym_esc(zym_song.zym_title) + "</td>" +
        "<td>" + zym_esc(zym_song.zym_artist || "-") + "</td>" +
        "<td>" + zym_num(zym_song.zym_play_count) + "</td>" +
        "</tr>";
    }).join("") : '<tr><td colspan="4" class="zym_admin-empty">暂无数据</td></tr>';

    const zym_userTrend = zym_data.data.zym_userTrend || [];
    const zym_commentTrend = zym_data.data.zym_commentTrend || [];

    zym_state.chartTrend = {
      labels: zym_userTrend.map(function (zym_row) { return String(zym_row.zym_day).slice(5); }),
      series: [
        { name: "新增用户", color: "#2f7bf6", data: zym_userTrend.map(function (zym_row) { return Number(zym_row.zym_count); }) },
        { name: "新增评论", color: "#f2a33c", data: zym_commentTrend.map(function (zym_row) { return Number(zym_row.zym_count); }) }
      ]
    };

    const zym_dist = zym_data.data.zym_categoryDist || [];
    zym_state.chartCategory = {
      labels: zym_dist.map(function (zym_row) { return zym_row.zym_name; }),
      values: zym_dist.map(function (zym_row) { return Number(zym_row.zym_song_count); })
    };

    zym_drawTrend();
    zym_drawCategoryChart();
  } catch (zym_err) {
    console.error("[zym] 仪表盘加载失败", zym_err);
    if (zym_err.message !== "unauthorized") zym_toast(zym_err.message || "仪表盘加载失败");
  }
}

/* 初始化画布，处理高分屏 */
function zym_canvasCtx(zym_canvas) {
  const zym_dpr = window.devicePixelRatio || 1;
  const zym_width = zym_canvas.clientWidth || 600;
  const zym_height = zym_canvas.clientHeight || 250;
  zym_canvas.width = Math.round(zym_width * zym_dpr);
  zym_canvas.height = Math.round(zym_height * zym_dpr);
  const zym_ctx = zym_canvas.getContext("2d");
  zym_ctx.setTransform(zym_dpr, 0, 0, zym_dpr, 0, 0);
  zym_ctx.clearRect(0, 0, zym_width, zym_height);
  return { ctx: zym_ctx, width: zym_width, height: zym_height };
}

/* 折线图：近 7 日新增用户 / 评论 */
function zym_drawTrend() {
  const zym_canvas = zym_qs("zym_admin_trend_canvas");
  const zym_chart = zym_state.chartTrend;
  if (!zym_canvas || !zym_chart || !zym_canvas.clientWidth) return;

  const zym_axis = zym_canvasCtx(zym_canvas);
  const zym_ctx = zym_axis.ctx;
  const zym_pad = { left: 38, right: 16, top: 18, bottom: 28 };
  const zym_cw = zym_axis.width - zym_pad.left - zym_pad.right;
  const zym_ch = zym_axis.height - zym_pad.top - zym_pad.bottom;

  let zym_max = 1;
  zym_chart.series.forEach(function (zym_series) {
    zym_series.data.forEach(function (zym_value) { zym_max = Math.max(zym_max, zym_value); });
  });
  zym_max = Math.ceil(zym_max / 4) * 4;

  zym_ctx.font = '11px "PingFang SC", "Microsoft YaHei", sans-serif';
  zym_ctx.textBaseline = "middle";

  /* 横向网格 + Y 轴刻度 */
  for (let zym_i = 0; zym_i <= 4; zym_i += 1) {
    const zym_y = zym_pad.top + zym_ch * (1 - zym_i / 4);
    zym_ctx.beginPath();
    zym_ctx.strokeStyle = "#eef2f8";
    zym_ctx.lineWidth = 1;
    zym_ctx.moveTo(zym_pad.left, zym_y + 0.5);
    zym_ctx.lineTo(zym_pad.left + zym_cw, zym_y + 0.5);
    zym_ctx.stroke();

    zym_ctx.fillStyle = "#98a3b8";
    zym_ctx.textAlign = "right";
    zym_ctx.fillText(String(Math.round(zym_max * zym_i / 4)), zym_pad.left - 8, zym_y);
  }

  const zym_count = zym_chart.labels.length;
  const zym_x = function (zym_index) {
    return zym_pad.left + (zym_count <= 1 ? zym_cw / 2 : zym_cw * zym_index / (zym_count - 1));
  };
  const zym_y = function (zym_value) {
    return zym_pad.top + zym_ch * (1 - zym_value / zym_max);
  };

  /* X 轴标签 */
  zym_ctx.fillStyle = "#98a3b8";
  zym_ctx.textAlign = "center";
  zym_chart.labels.forEach(function (zym_label, zym_index) {
    zym_ctx.fillText(zym_label, zym_x(zym_index), zym_pad.top + zym_ch + 16);
  });

  /* 折线 + 数据点 */
  zym_chart.series.forEach(function (zym_series) {
    zym_ctx.beginPath();
    zym_series.data.forEach(function (zym_value, zym_index) {
      const zym_px = zym_x(zym_index);
      const zym_py = zym_y(zym_value);
      if (zym_index === 0) zym_ctx.moveTo(zym_px, zym_py);
      else zym_ctx.lineTo(zym_px, zym_py);
    });
    zym_ctx.strokeStyle = zym_series.color;
    zym_ctx.lineWidth = 2.2;
    zym_ctx.lineJoin = "round";
    zym_ctx.lineCap = "round";
    zym_ctx.stroke();

    zym_series.data.forEach(function (zym_value, zym_index) {
      const zym_px = zym_x(zym_index);
      const zym_py = zym_y(zym_value);
      zym_ctx.beginPath();
      zym_ctx.arc(zym_px, zym_py, 3.2, 0, Math.PI * 2);
      zym_ctx.fillStyle = "#ffffff";
      zym_ctx.fill();
      zym_ctx.lineWidth = 2;
      zym_ctx.strokeStyle = zym_series.color;
      zym_ctx.stroke();
    });
  });
}

/* 分类分布横向条形图 */
function zym_drawCategoryChart() {
  const zym_canvas = zym_qs("zym_admin_category_canvas");
  const zym_chart = zym_state.chartCategory;
  if (!zym_canvas || !zym_chart || !zym_canvas.clientWidth) return;

  const zym_axis = zym_canvasCtx(zym_canvas);
  const zym_ctx = zym_axis.ctx;
  const zym_pad = { left: 74, right: 40, top: 8, bottom: 8 };
  const zym_cw = zym_axis.width - zym_pad.left - zym_pad.right;
  const zym_ch = zym_axis.height - zym_pad.top - zym_pad.bottom;
  const zym_rows = zym_chart.labels.length;

  if (!zym_rows) {
    zym_ctx.fillStyle = "#a3adc0";
    zym_ctx.textAlign = "center";
    zym_ctx.font = '13px "PingFang SC", "Microsoft YaHei", sans-serif';
    zym_ctx.fillText("暂无分类数据", zym_axis.width / 2, zym_axis.height / 2);
    return;
  }

  const zym_colors = ["#2f7bf6", "#7c5cff", "#f2a33c", "#3fc08a", "#f26b8a", "#38b6d9", "#8a9bbd", "#d98cf2"];
  const zym_rowH = zym_ch / zym_rows;
  const zym_barH = Math.min(15, zym_rowH * 0.48);
  const zym_max = Math.max(1, Math.max.apply(null, zym_chart.values));

  zym_ctx.font = '12px "PingFang SC", "Microsoft YaHei", sans-serif';
  zym_ctx.textBaseline = "middle";

  zym_chart.labels.forEach(function (zym_label, zym_index) {
    const zym_y = zym_pad.top + zym_rowH * zym_index + zym_rowH / 2;
    const zym_value = zym_chart.values[zym_index];

    zym_ctx.fillStyle = "#6b768c";
    zym_ctx.textAlign = "right";
    const zym_short = zym_label.length > 6 ? zym_label.slice(0, 6) + "…" : zym_label;
    zym_ctx.fillText(zym_short, zym_pad.left - 10, zym_y);

    /* 背景槽 */
    zym_ctx.beginPath();
    zym_ctx.fillStyle = "#f1f4fa";
    zym_ctx.arc(zym_pad.left + zym_barH / 2, zym_y, zym_barH / 2, Math.PI / 2, Math.PI * 1.5);
    zym_ctx.arc(zym_pad.left + zym_cw - zym_barH / 2, zym_y, zym_barH / 2, Math.PI * 1.5, Math.PI / 2);
    zym_ctx.closePath();
    zym_ctx.fill();

    /* 数据条 */
    const zym_bw = Math.max(zym_barH, zym_cw * zym_value / zym_max);
    zym_ctx.beginPath();
    zym_ctx.fillStyle = zym_colors[zym_index % zym_colors.length];
    zym_ctx.arc(zym_pad.left + zym_barH / 2, zym_y, zym_barH / 2, Math.PI / 2, Math.PI * 1.5);
    zym_ctx.arc(zym_pad.left + zym_bw - zym_barH / 2, zym_y, zym_barH / 2, Math.PI * 1.5, Math.PI / 2);
    zym_ctx.closePath();
    zym_ctx.fill();

    zym_ctx.fillStyle = "#47536b";
    zym_ctx.textAlign = "left";
    zym_ctx.fillText(String(zym_value), zym_pad.left + zym_bw + 8, zym_y);
  });
}

/* ============ 用户管理 ============ */
async function zym_loadUsers(zym_page) {
  zym_state.users.page = zym_page || zym_state.users.page;
  try {
    const zym_query = "?page=" + zym_state.users.page + "&size=" + zym_state.users.size +
      "&keyword=" + encodeURIComponent(zym_state.users.keyword);
    const zym_data = await zym_api("/api/user/list" + zym_query);
    if (zym_data.code !== 0) {
      zym_qs("zym_admin_user_rows").innerHTML = '<tr><td colspan="8" class="zym_admin-empty">' + zym_esc(zym_data.message) + "</td></tr>";
      return zym_toast(zym_data.message || "用户列表加载失败");
    }

    zym_state.users.list = zym_data.data.list || [];
    zym_state.users.total = zym_data.data.total || 0;

    zym_qs("zym_admin_user_rows").innerHTML = zym_state.users.list.length ? zym_state.users.list.map(function (zym_user) {
      const zym_isAdmin = Number(zym_user.zym_role) === 1;
      return "<tr>" +
        "<td>" + zym_user.zym_user_id + "</td>" +
        "<td>" + zym_esc(zym_user.zym_username) + "</td>" +
        "<td>" + zym_esc(zym_user.zym_nickname || "-") + "</td>" +
        "<td>" + zym_esc(zym_user.zym_phone || "-") + "</td>" +
        "<td>" + zym_esc(zym_user.zym_email || "-") + "</td>" +
        '<td><span class="zym_admin-role ' + (zym_isAdmin ? "zym_admin-role--admin" : "zym_admin-role--user") + '">' +
        (zym_isAdmin ? "管理员" : "普通用户") + "</span></td>" +
        "<td>" + zym_fmtDate(zym_user.zym_created_at) + "</td>" +
        "<td>" +
        '<button type="button" class="zym_admin-btn zym_admin-btn--text" data-zym-act="edit" data-zym-id="' + zym_user.zym_user_id + '">编辑</button>' +
        '<button type="button" class="zym_admin-btn zym_admin-btn--text zym_admin-btn--del" data-zym-act="del" data-zym-id="' + zym_user.zym_user_id + '">删除</button>' +
        "</td>" +
        "</tr>";
    }).join("") : '<tr><td colspan="8" class="zym_admin-empty">暂无用户数据</td></tr>';

    zym_updatePager("user", zym_state.users.page, zym_state.users.size, zym_state.users.total);
  } catch (zym_err) {
    console.error("[zym] 用户列表加载失败", zym_err);
    if (zym_err.message !== "unauthorized") zym_toast(zym_err.message || "用户列表加载失败");
  }
}

function zym_openUserAdd() {
  const zym_fields =
    zym_inputField("用户名", "username", "", { required: true, maxlength: 16, placeholder: "4-16 位，字母开头" }) +
    zym_inputField("手机号", "phone", "", { required: true, type: "tel", maxlength: 11, placeholder: "11 位手机号" }) +
    zym_inputField("邮箱", "email", "", { type: "email", maxlength: 100, placeholder: "选填" }) +
    zym_inputField("密码", "password", "", { required: true, type: "password", maxlength: 20, placeholder: "6-20 位" }) +
    zym_inputField("昵称", "nickname", "", { maxlength: 50, placeholder: "选填" }) +
    zym_roleSelect(0);

  zym_openModal("新增用户", zym_fields, async function (zym_form) {
    const zym_username = zym_formValue(zym_form, "username");
    const zym_phone = zym_formValue(zym_form, "phone");
    const zym_email = zym_formValue(zym_form, "email");
    const zym_password = zym_formValue(zym_form, "password");

    if (!/^[a-zA-Z][a-zA-Z0-9_]{3,15}$/.test(zym_username)) throw new Error("用户名需 4-16 位，以字母开头");
    if (!/^1[3-9]\d{9}$/.test(zym_phone)) throw new Error("请输入正确的 11 位手机号");
    if (zym_email && !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(zym_email)) throw new Error("邮箱格式不正确");
    if (zym_password.length < 6 || zym_password.length > 20) throw new Error("密码长度需为 6-20 位");

    const zym_data = await zym_api("/api/user/register", {
      method: "POST",
      body: JSON.stringify({
        username: zym_username,
        phone: zym_phone,
        email: zym_email,
        password: zym_password,
        nickname: zym_formValue(zym_form, "nickname")
      })
    });
    if (zym_data.code !== 0) throw new Error(zym_data.message || "新增失败");

    if (Number(zym_formValue(zym_form, "role")) === 1) {
      await zym_api("/api/user/" + zym_data.data.user.zym_user_id, {
        method: "PUT",
        body: JSON.stringify({ role: 1 })
      });
    }

    zym_closeModal();
    zym_toast("用户新增成功");
    zym_loadUsers(1);
  });
}

function zym_openUserEdit(zym_user) {
  const zym_fields =
    '<label class="zym_admin-field"><span>用户名</span><input class="zym_admin-input" value="' + zym_esc(zym_user.zym_username) + '" disabled></label>' +
    '<label class="zym_admin-field"><span>手机号</span><input class="zym_admin-input" value="' + zym_esc(zym_user.zym_phone || "-") + '" disabled></label>' +
    zym_inputField("昵称", "nickname", zym_user.zym_nickname || "", { maxlength: 50 }) +
    zym_inputField("邮箱", "email", zym_user.zym_email || "", { type: "email", maxlength: 100, placeholder: "选填" }) +
    zym_roleSelect(zym_user.zym_role);

  zym_openModal("编辑用户", zym_fields, async function (zym_form) {
    const zym_email = zym_formValue(zym_form, "email");
    if (zym_email && !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(zym_email)) throw new Error("邮箱格式不正确");

    const zym_data = await zym_api("/api/user/" + zym_user.zym_user_id, {
      method: "PUT",
      body: JSON.stringify({
        nickname: zym_formValue(zym_form, "nickname"),
        email: zym_email,
        role: Number(zym_formValue(zym_form, "role"))
      })
    });
    if (zym_data.code !== 0) throw new Error(zym_data.message || "修改失败");

    zym_closeModal();
    zym_toast("用户信息已更新");
    zym_loadUsers(zym_state.users.page);
  });
}

async function zym_deleteUser(zym_user) {
  if (!window.confirm('确定删除用户「' + zym_user.zym_username + '」吗？该用户的评论会一并删除。')) return;
  try {
    const zym_data = await zym_api("/api/user/" + zym_user.zym_user_id, { method: "DELETE" });
    if (zym_data.code !== 0) return zym_toast(zym_data.message || "删除失败");
    zym_toast("删除成功");
    zym_loadUsers(zym_state.users.page);
  } catch (zym_err) {
    if (zym_err.message !== "unauthorized") zym_toast(zym_err.message || "删除失败");
  }
}

/* ============ 歌曲管理 ============ */
async function zym_loadSongs(zym_page) {
  zym_state.songs.page = zym_page || zym_state.songs.page;
  try {
    await zym_ensureCategories();
    const zym_query = "?page=" + zym_state.songs.page + "&size=" + zym_state.songs.size +
      "&keyword=" + encodeURIComponent(zym_state.songs.keyword) +
      "&categoryId=" + encodeURIComponent(zym_state.songs.categoryId);
    const zym_data = await zym_api("/api/song/list" + zym_query);
    if (zym_data.code !== 0) {
      zym_qs("zym_admin_song_rows").innerHTML = '<tr><td colspan="8" class="zym_admin-empty">' + zym_esc(zym_data.message) + "</td></tr>";
      return zym_toast(zym_data.message || "歌曲列表加载失败");
    }

    zym_state.songs.list = zym_data.data.list || [];
    zym_state.songs.total = zym_data.data.total || 0;

    zym_qs("zym_admin_song_rows").innerHTML = zym_state.songs.list.length ? zym_state.songs.list.map(function (zym_song) {
      return "<tr>" +
        "<td>" + zym_song.zym_song_id + "</td>" +
        '<td class="zym_admin-td-title" title="' + zym_esc(zym_song.zym_title) + '">' + zym_esc(zym_song.zym_title) + "</td>" +
        "<td>" + zym_esc(zym_song.zym_artist || "-") + "</td>" +
        "<td>" + zym_esc(zym_song.zym_album || "-") + "</td>" +
        "<td>" + zym_esc(zym_song.zym_category_name || "未分类") + "</td>" +
        "<td>" + zym_num(zym_song.zym_play_count) + "</td>" +
        "<td>" + zym_fmtDate(zym_song.zym_created_at) + "</td>" +
        "<td>" +
        '<button type="button" class="zym_admin-btn zym_admin-btn--text" data-zym-act="edit" data-zym-id="' + zym_song.zym_song_id + '">编辑</button>' +
        '<button type="button" class="zym_admin-btn zym_admin-btn--text zym_admin-btn--del" data-zym-act="del" data-zym-id="' + zym_song.zym_song_id + '">删除</button>' +
        "</td>" +
        "</tr>";
    }).join("") : '<tr><td colspan="8" class="zym_admin-empty">暂无歌曲数据</td></tr>';

    zym_updatePager("song", zym_state.songs.page, zym_state.songs.size, zym_state.songs.total);
  } catch (zym_err) {
    console.error("[zym] 歌曲列表加载失败", zym_err);
    if (zym_err.message !== "unauthorized") zym_toast(zym_err.message || "歌曲列表加载失败");
  }
}

function zym_songFields(zym_song) {
  const zym_s = zym_song || {};
  return zym_inputField("歌名", "title", zym_s.zym_title || "", { required: true, maxlength: 100 }) +
    zym_inputField("歌手", "artist", zym_s.zym_artist || "", { maxlength: 100 }) +
    zym_inputField("专辑", "album", zym_s.zym_album || "", { maxlength: 100 }) +
    zym_inputField("标签", "tag", zym_s.zym_tag || "", { maxlength: 50, placeholder: "如：华语 / 流行" }) +
    zym_categorySelect(zym_s.zym_category_id) +
    zym_inputField("时长（秒）", "duration", zym_s.zym_duration || 0, { type: "number", placeholder: "如：245" }) +
    zym_inputField("封面路径", "cover", zym_s.zym_cover || "", { full: true, maxlength: 255, placeholder: "如：images/zym_cover_1.jpg" }) +
    zym_inputField("音频路径", "audioUrl", zym_s.zym_audio_url || "", { full: true, maxlength: 255, placeholder: "如：audio/zym_song_1.mp3" });
}

function zym_openSongAdd() {
  zym_openModal("新增歌曲", zym_songFields(null), async function (zym_form) {
    const zym_title = zym_formValue(zym_form, "title");
    if (!zym_title) throw new Error("歌名不能为空");

    const zym_data = await zym_api("/api/song", {
      method: "POST",
      body: JSON.stringify(zym_readSongForm(zym_form))
    });
    if (zym_data.code !== 0) throw new Error(zym_data.message || "新增失败");

    zym_closeModal();
    zym_toast("歌曲新增成功");
    zym_loadSongs(1);
  });
}

function zym_openSongEdit(zym_song) {
  zym_openModal("编辑歌曲", zym_songFields(zym_song), async function (zym_form) {
    const zym_title = zym_formValue(zym_form, "title");
    if (!zym_title) throw new Error("歌名不能为空");

    const zym_data = await zym_api("/api/song/" + zym_song.zym_song_id, {
      method: "PUT",
      body: JSON.stringify(zym_readSongForm(zym_form))
    });
    if (zym_data.code !== 0) throw new Error(zym_data.message || "修改失败");

    zym_closeModal();
    zym_toast("歌曲信息已更新");
    zym_loadSongs(zym_state.songs.page);
  });
}

function zym_readSongForm(zym_form) {
  return {
    title: zym_formValue(zym_form, "title"),
    artist: zym_formValue(zym_form, "artist"),
    album: zym_formValue(zym_form, "album"),
    tag: zym_formValue(zym_form, "tag"),
    cover: zym_formValue(zym_form, "cover"),
    audioUrl: zym_formValue(zym_form, "audioUrl"),
    duration: Number(zym_formValue(zym_form, "duration")) || 0,
    categoryId: Number(zym_formValue(zym_form, "categoryId")) || 0
  };
}

async function zym_deleteSong(zym_song) {
  if (!window.confirm('确定删除歌曲「' + zym_song.zym_title + '」吗？歌曲下的评论会一并删除。')) return;
  try {
    const zym_data = await zym_api("/api/song/" + zym_song.zym_song_id, { method: "DELETE" });
    if (zym_data.code !== 0) return zym_toast(zym_data.message || "删除失败");
    zym_toast("删除成功");
    zym_loadSongs(zym_state.songs.page);
  } catch (zym_err) {
    if (zym_err.message !== "unauthorized") zym_toast(zym_err.message || "删除失败");
  }
}

/* ============ 分类管理 ============ */
async function zym_ensureCategories(zym_force) {
  if (zym_state.categories.length && !zym_force) return zym_state.categories;

  const zym_data = await zym_api("/api/category/list");
  if (zym_data.code === 0) {
    zym_state.categories = zym_data.data.list || [];
    zym_fillCategoryFilter();
  }
  return zym_state.categories;
}

function zym_fillCategoryFilter() {
  const zym_select = zym_qs("zym_admin_song_category");
  if (!zym_select) return;

  const zym_current = zym_state.songs.categoryId;
  zym_select.innerHTML = '<option value="">全部分类</option>' + zym_state.categories.map(function (zym_category) {
    return '<option value="' + zym_category.zym_category_id + '">' + zym_esc(zym_category.zym_name) + "</option>";
  }).join("");
  zym_select.value = zym_current;
}

async function zym_loadCategories() {
  try {
    const zym_data = await zym_api("/api/category/list");
    if (zym_data.code !== 0) return zym_toast(zym_data.message || "分类列表加载失败");

    zym_state.categories = zym_data.data.list || [];
    zym_fillCategoryFilter();
    zym_renderCategories();
  } catch (zym_err) {
    console.error("[zym] 分类列表加载失败", zym_err);
    if (zym_err.message !== "unauthorized") zym_toast(zym_err.message || "分类列表加载失败");
  }
}

function zym_renderCategories() {
  const zym_keyword = zym_state.categoryKeyword.toLowerCase();
  const zym_list = zym_state.categories.filter(function (zym_category) {
    return !zym_keyword || String(zym_category.zym_name).toLowerCase().indexOf(zym_keyword) >= 0;
  });

  zym_qs("zym_admin_category_total").textContent = "共 " + zym_list.length + " 条";

  zym_qs("zym_admin_category_rows").innerHTML = zym_list.length ? zym_list.map(function (zym_category) {
    return "<tr>" +
      "<td>" + zym_category.zym_category_id + "</td>" +
      "<td>" + zym_esc(zym_category.zym_name) + "</td>" +
      "<td>" + zym_category.zym_sort + "</td>" +
      "<td>" + zym_category.zym_song_count + "</td>" +
      "<td>" + zym_fmtDate(zym_category.zym_created_at) + "</td>" +
      "<td>" +
      '<button type="button" class="zym_admin-btn zym_admin-btn--text" data-zym-act="edit" data-zym-id="' + zym_category.zym_category_id + '">编辑</button>' +
      '<button type="button" class="zym_admin-btn zym_admin-btn--text zym_admin-btn--del" data-zym-act="del" data-zym-id="' + zym_category.zym_category_id + '">删除</button>' +
      "</td>" +
      "</tr>";
  }).join("") : '<tr><td colspan="6" class="zym_admin-empty">暂无分类数据</td></tr>';
}

function zym_categoryFields(zym_category) {
  const zym_c = zym_category || {};
  return zym_inputField("分类名称", "name", zym_c.zym_name || "", { required: true, maxlength: 50 }) +
    zym_inputField("排序值", "sort", zym_c.zym_sort === undefined ? 0 : zym_c.zym_sort, { type: "number", placeholder: "数字越小越靠前" });
}

function zym_openCategoryAdd() {
  zym_openModal("新增分类", zym_categoryFields(null), async function (zym_form) {
    const zym_name = zym_formValue(zym_form, "name");
    if (!zym_name) throw new Error("分类名称不能为空");

    const zym_data = await zym_api("/api/category", {
      method: "POST",
      body: JSON.stringify({ name: zym_name, sort: Number(zym_formValue(zym_form, "sort")) || 0 })
    });
    if (zym_data.code !== 0) throw new Error(zym_data.message || "新增失败");

    zym_closeModal();
    zym_toast("分类新增成功");
    zym_loadCategories();
  });
}

function zym_openCategoryEdit(zym_category) {
  zym_openModal("编辑分类", zym_categoryFields(zym_category), async function (zym_form) {
    const zym_name = zym_formValue(zym_form, "name");
    if (!zym_name) throw new Error("分类名称不能为空");

    const zym_data = await zym_api("/api/category/" + zym_category.zym_category_id, {
      method: "PUT",
      body: JSON.stringify({ name: zym_name, sort: Number(zym_formValue(zym_form, "sort")) || 0 })
    });
    if (zym_data.code !== 0) throw new Error(zym_data.message || "修改失败");

    zym_closeModal();
    zym_toast("分类信息已更新");
    zym_loadCategories();
  });
}

async function zym_deleteCategory(zym_category) {
  if (!window.confirm('确定删除分类「' + zym_category.zym_name + '」吗？该分类下的歌曲会变为未分类。')) return;
  try {
    const zym_data = await zym_api("/api/category/" + zym_category.zym_category_id, { method: "DELETE" });
    if (zym_data.code !== 0) return zym_toast(zym_data.message || "删除失败");
    zym_toast("删除成功");
    zym_loadCategories();
  } catch (zym_err) {
    if (zym_err.message !== "unauthorized") zym_toast(zym_err.message || "删除失败");
  }
}

/* ============ 弹窗 ============ */
function zym_openModal(zym_title, zym_fieldsHtml, zym_submit) {
  zym_qs("zym_admin_modal_title").textContent = zym_title;
  zym_qs("zym_admin_fields").innerHTML = zym_fieldsHtml;
  zym_qs("zym_admin_form_error").textContent = "";
  zym_qs("zym_admin_modal").classList.add("zym_admin-modal--on");
  zym_qs("zym_admin_modal").setAttribute("aria-hidden", "false");
  zym_modalSubmit = zym_submit;
}

function zym_closeModal() {
  zym_qs("zym_admin_modal").classList.remove("zym_admin-modal--on");
  zym_qs("zym_admin_modal").setAttribute("aria-hidden", "true");
  zym_modalSubmit = null;
}

function zym_formValue(zym_form, zym_name) {
  const zym_value = zym_form.get(zym_name);
  return zym_value === null || zym_value === undefined ? "" : String(zym_value).trim();
}

function zym_inputField(zym_label, zym_name, zym_value, zym_opts) {
  const zym_o = zym_opts || {};
  return '<label class="zym_admin-field' + (zym_o.full ? " zym_admin-field--full" : "") + '">' +
    "<span>" + zym_label + (zym_o.required ? " <em>*</em>" : "") + "</span>" +
    '<input class="zym_admin-input" name="' + zym_name + '" type="' + (zym_o.type || "text") + '"' +
    ' value="' + zym_esc(zym_value) + '"' +
    (zym_o.maxlength ? ' maxlength="' + zym_o.maxlength + '"' : "") +
    (zym_o.required ? " required" : "") +
    ' placeholder="' + zym_esc(zym_o.placeholder || "") + '">' +
    "</label>";
}

function zym_roleSelect(zym_value) {
  return '<label class="zym_admin-field"><span>角色</span>' +
    '<select class="zym_admin-select" name="role">' +
    '<option value="0"' + (Number(zym_value) === 0 ? " selected" : "") + ">普通用户</option>" +
    '<option value="1"' + (Number(zym_value) === 1 ? " selected" : "") + ">管理员</option>" +
    "</select></label>";
}

function zym_categorySelect(zym_value) {
  const zym_opts = zym_state.categories.map(function (zym_category) {
    return '<option value="' + zym_category.zym_category_id + '"' +
      (Number(zym_value) === Number(zym_category.zym_category_id) ? " selected" : "") + ">" +
      zym_esc(zym_category.zym_name) + "</option>";
  }).join("");

  return '<label class="zym_admin-field"><span>分类</span>' +
    '<select class="zym_admin-select" name="categoryId">' +
    '<option value="0"' + (!zym_value ? " selected" : "") + ">未分类</option>" +
    zym_opts + "</select></label>";
}

/* ============ 分页 ============ */
function zym_updatePager(zym_prefix, zym_page, zym_size, zym_total) {
  const zym_pages = Math.max(1, Math.ceil(zym_total / zym_size));
  zym_qs("zym_admin_" + zym_prefix + "_total").textContent = "共 " + zym_total + " 条";
  zym_qs("zym_admin_" + zym_prefix + "_page").textContent = zym_page + " / " + zym_pages;
  zym_qs("zym_admin_" + zym_prefix + "_prev").disabled = zym_page <= 1;
  zym_qs("zym_admin_" + zym_prefix + "_next").disabled = zym_page >= zym_pages;
}

/* ============ 事件绑定 ============ */
function zym_bindEvents() {
  /* 侧边栏 */
  zym_qs("zym_admin_nav").addEventListener("click", function (zym_event) {
    const zym_item = zym_event.target.closest(".zym_admin-nav-item");
    if (zym_item) zym_switchView(zym_item.dataset.zymView);
  });

  /* 退出登录 */
  zym_qs("zym_admin_logout").addEventListener("click", function () {
    if (window.confirm("确定退出登录吗？")) zym_logout("");
  });

  /* 用户管理 */
  zym_qs("zym_admin_user_search").addEventListener("click", function () {
    zym_state.users.keyword = zym_qs("zym_admin_user_keyword").value.trim();
    zym_loadUsers(1);
  });
  zym_qs("zym_admin_user_reset").addEventListener("click", function () {
    zym_qs("zym_admin_user_keyword").value = "";
    zym_state.users.keyword = "";
    zym_loadUsers(1);
  });
  zym_qs("zym_admin_user_keyword").addEventListener("keydown", function (zym_event) {
    if (zym_event.key === "Enter") zym_qs("zym_admin_user_search").click();
  });
  zym_qs("zym_admin_user_add").addEventListener("click", zym_openUserAdd);
  zym_qs("zym_admin_user_prev").addEventListener("click", function () {
    if (zym_state.users.page > 1) zym_loadUsers(zym_state.users.page - 1);
  });
  zym_qs("zym_admin_user_next").addEventListener("click", function () {
    zym_loadUsers(zym_state.users.page + 1);
  });
  zym_qs("zym_admin_user_rows").addEventListener("click", function (zym_event) {
    const zym_btn = zym_event.target.closest("button[data-zym-act]");
    if (!zym_btn) return;
    const zym_user = zym_state.users.list.find(function (zym_item) {
      return Number(zym_item.zym_user_id) === Number(zym_btn.dataset.zymId);
    });
    if (!zym_user) return;
    if (zym_btn.dataset.zymAct === "edit") zym_openUserEdit(zym_user);
    if (zym_btn.dataset.zymAct === "del") zym_deleteUser(zym_user);
  });

  /* 歌曲管理 */
  zym_qs("zym_admin_song_search").addEventListener("click", function () {
    zym_state.songs.keyword = zym_qs("zym_admin_song_keyword").value.trim();
    zym_state.songs.categoryId = zym_qs("zym_admin_song_category").value;
    zym_loadSongs(1);
  });
  zym_qs("zym_admin_song_reset").addEventListener("click", function () {
    zym_qs("zym_admin_song_keyword").value = "";
    zym_qs("zym_admin_song_category").value = "";
    zym_state.songs.keyword = "";
    zym_state.songs.categoryId = "";
    zym_loadSongs(1);
  });
  zym_qs("zym_admin_song_keyword").addEventListener("keydown", function (zym_event) {
    if (zym_event.key === "Enter") zym_qs("zym_admin_song_search").click();
  });
  zym_qs("zym_admin_song_category").addEventListener("change", function () {
    zym_qs("zym_admin_song_search").click();
  });
  zym_qs("zym_admin_song_add").addEventListener("click", zym_openSongAdd);
  zym_qs("zym_admin_song_prev").addEventListener("click", function () {
    if (zym_state.songs.page > 1) zym_loadSongs(zym_state.songs.page - 1);
  });
  zym_qs("zym_admin_song_next").addEventListener("click", function () {
    zym_loadSongs(zym_state.songs.page + 1);
  });
  zym_qs("zym_admin_song_rows").addEventListener("click", function (zym_event) {
    const zym_btn = zym_event.target.closest("button[data-zym-act]");
    if (!zym_btn) return;
    const zym_song = zym_state.songs.list.find(function (zym_item) {
      return Number(zym_item.zym_song_id) === Number(zym_btn.dataset.zymId);
    });
    if (!zym_song) return;
    if (zym_btn.dataset.zymAct === "edit") zym_openSongEdit(zym_song);
    if (zym_btn.dataset.zymAct === "del") zym_deleteSong(zym_song);
  });

  /* 分类管理 */
  zym_qs("zym_admin_category_search").addEventListener("click", function () {
    zym_state.categoryKeyword = zym_qs("zym_admin_category_keyword").value.trim();
    zym_renderCategories();
  });
  zym_qs("zym_admin_category_reset").addEventListener("click", function () {
    zym_qs("zym_admin_category_keyword").value = "";
    zym_state.categoryKeyword = "";
    zym_renderCategories();
  });
  zym_qs("zym_admin_category_keyword").addEventListener("keydown", function (zym_event) {
    if (zym_event.key === "Enter") zym_qs("zym_admin_category_search").click();
  });
  zym_qs("zym_admin_category_keyword").addEventListener("input", function () {
    zym_state.categoryKeyword = zym_qs("zym_admin_category_keyword").value.trim();
    zym_renderCategories();
  });
  zym_qs("zym_admin_category_add").addEventListener("click", zym_openCategoryAdd);
  zym_qs("zym_admin_category_rows").addEventListener("click", function (zym_event) {
    const zym_btn = zym_event.target.closest("button[data-zym-act]");
    if (!zym_btn) return;
    const zym_category = zym_state.categories.find(function (zym_item) {
      return Number(zym_item.zym_category_id) === Number(zym_btn.dataset.zymId);
    });
    if (!zym_category) return;
    if (zym_btn.dataset.zymAct === "edit") zym_openCategoryEdit(zym_category);
    if (zym_btn.dataset.zymAct === "del") zym_deleteCategory(zym_category);
  });

  /* 弹窗 */
  zym_qs("zym_admin_modal_close").addEventListener("click", zym_closeModal);
  zym_qs("zym_admin_cancel").addEventListener("click", zym_closeModal);
  zym_qs("zym_admin_modal").addEventListener("click", function (zym_event) {
    if (zym_event.target === zym_qs("zym_admin_modal")) zym_closeModal();
  });
  document.addEventListener("keydown", function (zym_event) {
    if (zym_event.key === "Escape" && zym_qs("zym_admin_modal").classList.contains("zym_admin-modal--on")) {
      zym_closeModal();
    }
  });

  zym_qs("zym_admin_form").addEventListener("submit", async function (zym_event) {
    zym_event.preventDefault();
    if (!zym_modalSubmit) return;

    const zym_save = zym_qs("zym_admin_save");
    zym_qs("zym_admin_form_error").textContent = "";
    zym_save.disabled = true;

    try {
      await zym_modalSubmit(new FormData(zym_event.target));
    } catch (zym_err) {
      if (zym_err.message !== "unauthorized") {
        zym_qs("zym_admin_form_error").textContent = zym_err.message || "操作失败";
      }
    } finally {
      zym_save.disabled = false;
    }
  });

  /* 窗口尺寸变化时重绘图表 */
  window.addEventListener("resize", function () {
    clearTimeout(zym_resizeTimer);
    zym_resizeTimer = setTimeout(function () {
      if (!document.querySelector('[data-zym-view="dashboard"]').hidden) {
        zym_drawTrend();
        zym_drawCategoryChart();
      }
    }, 180);
  });
}

/* ============ 启动 ============ */
async function zym_init() {
  zym_bindEvents();

  const zym_ok = await zym_guard();
  if (!zym_ok) return;

  await zym_ensureCategories();
  zym_switchView("dashboard");
  console.log("[zym] 后台管理初始化完成");
}

zym_init();
