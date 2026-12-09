/**
 * 姓名：赵予萌 | 学号：24002120219 |
 * 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 */

/* 首页推荐入口卡片数据（模拟接口返回） */
const zym_tileList = [
  { zym_id: 1, zym_name: '猜你喜欢', zym_sub: '走马 - 陈粒', zym_type: 'guess' },
  { zym_id: 2, zym_name: '每日推荐', zym_sub: '爱情转移 - 陈奕迅', zym_type: 'daily' },
  { zym_id: 3, zym_name: '排行榜', zym_sub: '', zym_type: 'rank' },
  { zym_id: 4, zym_name: '私人FM', zym_sub: '为你私人定制', zym_type: 'fm' },
  { zym_id: 5, zym_name: '歌单广场', zym_sub: '发现精选好歌单', zym_type: 'plaza' },
  { zym_id: 6, zym_name: '分类', zym_sub: '', zym_type: 'cate' }
];

/* 精选好歌列表数据（模拟接口返回） */
const zym_songList = [
  { zym_id: 1, zym_title: '你走', zym_tag: '纵使悲凉也是情', zym_artist: '松紧先生 李宗锦' },
  { zym_id: 2, zym_title: '多情种', zym_tag: '肖战助力好歌', zym_artist: '胡杨林' },
  { zym_id: 3, zym_title: 'BINGBIAN病变（女声版）', zym_tag: '', zym_artist: '鞠文娴' }
];

/* 各卡片右侧装饰图形 */
const zym_tileArtMap = {
  guess: '<img class="zym_tile-art zym_tile-art--guess" src="images/zym_guess.svg" alt="">',
  daily: '<img class="zym_tile-art zym_tile-art--daily" src="images/zym_tile_daily.svg" alt="">',
  rank: '<img class="zym_tile-art zym_tile-art--rank" src="images/zym_tile_rank.svg" alt="">',
  fm: '<img class="zym_tile-art zym_tile-art--fm" src="images/zym_tile_fm.svg" alt="">',
  plaza: '<img class="zym_tile-art zym_tile-art--plaza" src="images/zym_tile_plaza.svg" alt="">',
  cate: '<img class="zym_tile-art zym_tile-art--cate" src="images/zym_tile_cate.svg" alt="">'
};

/**
 * 渲染推荐入口卡片
 */
function zym_renderTiles() {
  const zym_tilesBox = document.getElementById('zym_tiles');
  if (!zym_tilesBox) return;

  zym_tilesBox.innerHTML = zym_tileList
    .map((zym_item) => `
      <div class="zym_tile zym_tile--${zym_item.zym_type}" data-zym-id="${zym_item.zym_id}">
        <div class="zym_tile-title">${zym_item.zym_name}</div>
        ${zym_item.zym_sub ? `<div class="zym_tile-sub">${zym_item.zym_sub}</div>` : ''}
        ${zym_tileArtMap[zym_item.zym_type] || ''}
      </div>`)
    .join('');

  console.log('[zym] 推荐入口卡片数据', zym_tileList);
}

/**
 * 渲染精选好歌列表
 */
function zym_renderSongs() {
  const zym_songBox = document.getElementById('zym_song_list');
  if (!zym_songBox) return;

  zym_songBox.innerHTML = zym_songList
    .map((zym_item, zym_index) => `
      <li class="zym_song" data-zym-id="${zym_item.zym_id}">
        <img class="zym_song-cover" src="images/zym_cover_${(zym_index % 3) + 1}.svg" alt="">
        <div class="zym_song-main">
          <div class="zym_song-title">
            <span>${zym_item.zym_title}</span>
            ${zym_item.zym_tag ? `<span class="zym_song-tag">${zym_item.zym_tag}</span>` : ''}
          </div>
          <div class="zym_song-artist">${zym_item.zym_artist}</div>
        </div>
        <button type="button" class="zym_song-like" aria-label="收藏">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M12 20s-7-4.4-7-9.3C5 7.8 6.8 6 9.2 6c1.4 0 2.4.7 2.8 1.5C12.4 6.7 13.4 6 14.8 6 17.2 6 19 7.8 19 10.7 19 15.6 12 20 12 20z"/>
          </svg>
        </button>
      </li>`)
    .join('');

  console.log('[zym] 精选好歌列表数据', zym_songList);
}

/**
 * 绑定交互事件
 */
function zym_bindEvents() {
  /* 收藏按钮切换 */
  document.querySelectorAll('.zym_song-like, .zym_custom-like').forEach((zym_btn) => {
    zym_btn.addEventListener('click', (zym_event) => {
      zym_event.stopPropagation();
      zym_btn.classList.toggle('zym_song-like--active');
      console.log('[zym] 收藏状态切换', zym_btn.classList.contains('zym_song-like--active') ? '已收藏' : '已取消');
    });
  });

  /* 推荐卡片点击 */
  document.querySelectorAll('.zym_tile').forEach((zym_card) => {
    zym_card.addEventListener('click', () => {
      console.log('[zym] 点击推荐卡片', zym_card.dataset.zymId, zym_card.querySelector('.zym_tile-title').textContent);
    });
  });

  /* 歌曲行点击进入播放页 */
  document.querySelectorAll('.zym_song').forEach((zym_row) => {
    zym_row.style.cursor = 'pointer';
    zym_row.addEventListener('click', () => {
      console.log('[zym] 打开播放页', zym_row.querySelector('.zym_song-title span').textContent);
      window.location.href = 'detail.html';
    });
  });

  /* 登录提示点击 */
  const zym_loginBtn = document.querySelector('.zym_login');
  if (zym_loginBtn) {
    zym_loginBtn.addEventListener('click', () => {
      console.log('[zym] 点击立即登录');
    });
  }
}

/* 与「AI 聊天」「关于酷狗音乐」页面的往返交互 */
const zym_indexScrollKey = 'zym_index_scroll';
const zym_indexEntryKey = 'zym_index_last_entry';

function zym_indexBindPageLinks() {
  /* 离开首页前记录滚动位置与入口，便于返回后恢复 */
  document.querySelectorAll('.zym_about-entry a').forEach((zym_link) => {
    zym_link.addEventListener('click', () => {
      sessionStorage.setItem(zym_indexScrollKey, String(window.scrollY || 0));
      sessionStorage.setItem(zym_indexEntryKey, zym_link.getAttribute('href'));
      console.log('[zym] 从首页进入', zym_link.getAttribute('href'));
    });
  });

  const zym_lastEntry = sessionStorage.getItem(zym_indexEntryKey);
  if (zym_lastEntry) {
    /* 返回首页：淡入并高亮刚访问过的入口 */
    const zym_page = document.querySelector('.zym_page');
    if (zym_page) zym_page.classList.add('zym_page--back-in');
    window.setTimeout(() => {
      if (zym_page) zym_page.classList.remove('zym_page--back-in');
    }, 320);

    const zym_backLink = document.querySelector('.zym_about-entry a[href="' + zym_lastEntry + '"]');
    if (zym_backLink) {
      zym_backLink.classList.add('zym_about-entry-link--back');
      /* 高亮保留到用户下一次点击页面 */
      document.addEventListener('click', function () {
        zym_backLink.classList.remove('zym_about-entry-link--back');
      }, { once: true });
    }
    console.log('[zym] 从子页面返回首页', zym_lastEntry);
    sessionStorage.removeItem(zym_indexEntryKey);
  }

  /* 恢复离开时的滚动位置 */
  const zym_savedScroll = parseInt(sessionStorage.getItem(zym_indexScrollKey), 10);
  if (!isNaN(zym_savedScroll)) {
    window.requestAnimationFrame(() => window.scrollTo(0, zym_savedScroll));
  }
}

zym_renderTiles();
zym_renderSongs();
zym_bindEvents();
zym_indexBindPageLinks();
