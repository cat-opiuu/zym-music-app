/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* 关于页功能列表数据（模拟接口返回） */
const zym_aboutList = [
  { zym_id: 1, zym_name: '去商店评分' },
  { zym_id: 2, zym_name: '联系我们' },
  { zym_id: 3, zym_name: '酷狗小诊所' },
  { zym_id: 4, zym_name: '上传错误文件' },
  { zym_id: 5, zym_name: '举报中心' },
  { zym_id: 6, zym_name: '资质证照' }
];

/* 渲染功能列表 */
function zym_renderAboutList() {
  const zym_box = document.getElementById('zym_about_list');
  if (!zym_box) return;

  zym_box.innerHTML = zym_aboutList.map(function (zym_item) {
    return '<li class="zym_about-item" data-zym-id="' + zym_item.zym_id + '">' +
      '<span class="zym_about-item-name">' + zym_item.zym_name + '</span>' +
      '<span class="zym_about-item-arrow">' +
        '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M5 2.6L10.4 7 5 11.4"/>' +
        '</svg>' +
      '</span>' +
    '</li>';
  }).join('');

  console.log('[zym] 关于页列表数据', zym_aboutList);
}

/* 绑定交互事件 */
function zym_bindAboutEvents() {
  /* 返回首页（带滑出过渡） */
  document.getElementById('zym_about_back').addEventListener('click', function () {
    console.log('[zym] 关于页返回首页');
    const zym_page = document.querySelector('.zym_about-page');
    if (zym_page) zym_page.classList.add('zym_about-page--out');
    window.setTimeout(function () {
      window.location.href = 'index.html';
    }, 200);
  });

  /* 列表行点击 */
  document.getElementById('zym_about_list').addEventListener('click', function (zym_event) {
    const zym_row = zym_event.target.closest('.zym_about-item');
    if (zym_row) {
      console.log('[zym] 点击关于页列表', zym_row.querySelector('.zym_about-item-name').textContent);
    }
  });

  /* 页脚链接点击 */
  document.getElementById('zym_about_links').addEventListener('click', function (zym_event) {
    const zym_link = zym_event.target.closest('.zym_about-link');
    if (zym_link) {
      console.log('[zym] 点击页脚链接', zym_link.textContent.trim());
    }
  });
}

console.log('[zym] 关于页数据', zym_aboutList);
zym_renderAboutList();
zym_bindAboutEvents();

/* 从浏览器缓存恢复时清除滑出状态，保证动画正常 */
window.addEventListener('pageshow', function () {
  const zym_page = document.querySelector('.zym_about-page');
  if (zym_page) zym_page.classList.remove('zym_about-page--out');
});
