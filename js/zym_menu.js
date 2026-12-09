/**
 * 姓名：赵予萌 | 学号：24002120219 |
 * 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 */

/* 侧边菜单数据（模拟接口返回） */
const zym_menuData = {
  zym_actionList: ['听歌识曲', '定时关闭', '扫一扫', '设置'],
  zym_serviceList: [
    { zym_name: '鹅票票-演唱会门票', zym_hint: '' },
    { zym_name: '听歌免流量', zym_hint: '' },
    { zym_name: '音乐推', zym_hint: '助力歌曲上热门' },
    { zym_name: '酷狗商城', zym_hint: '' },
    { zym_name: '扑淘商城', zym_hint: '' }
  ],
  zym_settingList: [
    { zym_name: '创作者平台', zym_hint: '歌曲自助发行' },
    { zym_name: '未成年人模式', zym_hint: '' },
    { zym_name: '隐私中心', zym_hint: '' },
    { zym_name: '个人信息收集清单', zym_hint: '' },
    { zym_name: '第三方信息共享清单', zym_hint: '' },
    { zym_name: '关于酷狗', zym_hint: '' },
    { zym_name: '帮助与反馈', zym_hint: '' }
  ]
};

/**
 * 绑定菜单点击事件
 */
function zym_bindMenuEvents() {
  document.querySelectorAll('.zym_menu-action').forEach((zym_btn) => {
    zym_btn.addEventListener('click', () => {
      console.log('[zym] 点击菜单快捷入口', zym_btn.textContent.trim());
    });
  });

  document.querySelectorAll('.zym_menu-row').forEach((zym_row) => {
    zym_row.addEventListener('click', () => {
      const zym_name = zym_row.querySelector('span').textContent;
      console.log('[zym] 点击菜单项', zym_name);

      /* 配置了跳转地址的菜单项直接跳转 */
      const zym_href = zym_row.dataset.zymHref;
      if (zym_href) {
        console.log('[zym] 跳转页面', zym_href);
        window.location.href = zym_href;
      }
    });
  });

  const zym_loginBtn = document.getElementById('zym_login_btn');
  if (zym_loginBtn) {
    zym_loginBtn.addEventListener('click', () => {
      if (localStorage.getItem('zym_user')) {
        console.log('[zym] 当前已登录');
        if (window.confirm('确定退出登录吗？')) {
          localStorage.removeItem('zym_user');
          window.location.reload();
        }
        return;
      }
      console.log('[zym] 点击立即登录，跳转登录页');
      window.location.href = 'login.html';
    });
  }
}

console.log('[zym] 侧边菜单数据', zym_menuData);
zym_bindMenuEvents();
