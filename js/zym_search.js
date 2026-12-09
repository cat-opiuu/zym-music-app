/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-05 | 大模型：DeepSeek-V4.1-Flash */

/* 榜单数据（模拟接口返回） */
const zym_searchData = {
  zym_hot: [
    { zym_name: '慌啥子嘛', zym_desc: '土味嗓一开口紧绷感全散了', zym_sing: true },
    { zym_name: '白日梦醒', zym_desc: '外国人翻唱粤语副歌，短视频带火' },
    { zym_name: '再唱梅花谣', zym_desc: '短视频戏腔热传，勾起怀旧共鸣' },
    { zym_name: '金铲铲之战', zym_desc: '参与活动领小小英雄', zym_arrow: true },
    { zym_name: '爱有奇迹', zym_desc: '抖音怀旧情感视频带火，刷到后搜原唱' },
    { zym_name: '北京没有你', zym_desc: '低沉嗓音满是离别怅然' },
    { zym_name: '不是我不珍惜', zym_desc: '坐车发呆的时候听' },
    { zym_name: '雨中雨', zym_desc: '', zym_up: true }
  ],
  zym_dj: [
    { zym_name: '恋火的飞蛾 dj', zym_desc: '痴心恋爱情绪神曲' },
    { zym_name: '八千里路明月照', zym_desc: '豪迈节奏听完浑身来劲' },
    { zym_name: '琵琶曲 dj', zym_desc: '《琵琶曲》DJ混音成热门' },
    { zym_name: '玫瑰也曾温柔过', zym_desc: '热门车载DJ情歌' },
    { zym_name: 'call your name', zym_desc: '抓耳旋律越晃越上头' },
    { zym_name: '海阔天空 dj', zym_desc: '运动/健身循环不拖沓' },
    { zym_name: '我心岂能不慌呢', zym_desc: '养家压力唱进DJ版，越听越上头' },
    { zym_name: '朋友的酒 dj', zym_desc: '聚会热场必备' }
  ],
  zym_historyMore: ['晴天', '七里香', '夜曲'],
  zym_blueMore: ['东风破', '菊花台']
};

/* 渲染榜单 */
function zym_renderChart(zym_id, zym_list) {
  const zym_box = document.getElementById(zym_id);
  if (!zym_box) return;

  zym_box.innerHTML = zym_list.map(function (zym_item, zym_index) {
    const zym_badge = zym_item.zym_sing ? '<span class="zym_search-tag-sing">抖</span>' : '';
    const zym_arrow = zym_item.zym_arrow ? '<span class="zym_search-arrow">›</span>' : '';
    const zym_up = zym_item.zym_up ? '<span class="zym_search-up">↑</span>' : '';
    const zym_desc = zym_item.zym_desc
      ? '<div class="zym_search-desc">' + zym_item.zym_desc + '</div>'
      : '';

    return '<li class="zym_search-row" data-name="' + zym_item.zym_name + '">' +
      '<span class="zym_search-rank">' + (zym_index + 1) + '</span>' +
      '<div class="zym_search-info">' +
        '<div class="zym_search-name">' +
          '<span class="zym_search-name-text">' + zym_item.zym_name + '</span>' +
          zym_badge + zym_arrow + zym_up +
        '</div>' + zym_desc +
      '</div>' +
    '</li>';
  }).join('');
}

/* 搜索框回填 */
function zym_fillSearch(zym_text) {
  const zym_input = document.getElementById('zym_search_input');
  zym_input.value = zym_text;
  zym_input.focus();
  console.log('[zym] 搜索关键词', zym_text);
}

/* 绑定事件 */
function zym_bindSearchEvents() {
  /* 取消 */
  document.getElementById('zym_search_cancel').addEventListener('click', function () {
    console.log('[zym] 取消搜索');
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = 'index.html';
    }
  });

  /* 搜索框回车 */
  document.getElementById('zym_search_input').addEventListener('keydown', function (zym_event) {
    if (zym_event.key === 'Enter') {
      zym_fillSearch(zym_event.target.value.trim());
    }
  });

  /* 快捷入口 */
  document.querySelectorAll('.zym_search-quick-item').forEach(function (zym_btn) {
    zym_btn.addEventListener('click', function () {
      console.log('[zym] 点击快捷入口', zym_btn.textContent.trim());
    });
  });

  /* 历史搜索标签 */
  document.querySelectorAll('.zym_search-tag').forEach(function (zym_tag) {
    zym_tag.addEventListener('click', function () {
      zym_fillSearch(zym_tag.textContent.trim());
    });
  });

  /* 清空历史搜索 */
  document.getElementById('zym_search_trash').addEventListener('click', function () {
    const zym_history = document.getElementById('zym_search_history');
    zym_history.innerHTML = '<span class="zym_search-empty">暂无历史搜索</span>';
    console.log('[zym] 已清空历史搜索');
  });

  /* 展开更多历史 / 相关搜索 */
  document.querySelectorAll('.zym_search-tag-more').forEach(function (zym_btn) {
    zym_btn.addEventListener('click', function () {
      const zym_target = zym_btn.dataset.target;
      const zym_isHistory = Boolean(zym_target);
      const zym_more = zym_isHistory ? zym_searchData.zym_historyMore : zym_searchData.zym_blueMore;
      const zym_wrap = zym_isHistory
        ? document.getElementById('zym_search_history')
        : zym_btn.parentElement;

      if (zym_btn.classList.contains('zym_search-tag-more--open')) {
        zym_wrap.querySelectorAll('.zym_search-extra').forEach(function (zym_el) {
          zym_el.remove();
        });
        zym_btn.classList.remove('zym_search-tag-more--open');
        return;
      }

      zym_more.forEach(function (zym_text) {
        const zym_new = document.createElement('button');
        zym_new.type = 'button';
        zym_new.className = 'zym_search-tag zym_search-extra' + (zym_isHistory ? '' : ' zym_search-tag--blue');
        zym_new.textContent = zym_text;
        zym_new.addEventListener('click', function () {
          zym_fillSearch(zym_text);
        });
        zym_wrap.insertBefore(zym_new, zym_btn);
      });
      zym_btn.classList.add('zym_search-tag-more--open');
    });
  });

  /* 榜单行点击 */
  document.querySelectorAll('.zym_search-list').forEach(function (zym_list) {
    zym_list.addEventListener('click', function (zym_event) {
      const zym_row = zym_event.target.closest('.zym_search-row');
      if (zym_row) {
        console.log('[zym] 点击榜单歌曲', zym_row.dataset.name);
      }
    });
  });

  document.querySelectorAll('.zym_search-card-play').forEach(function (zym_btn) {
    zym_btn.addEventListener('click', function () {
      console.log('[zym] 播放榜单', zym_btn.closest('.zym_search-card').querySelector('.zym_search-card-title').textContent);
    });
  });

  /* 播放条 */
  document.getElementById('zym_search_like').addEventListener('click', function () {
    this.classList.toggle('zym_search-player-btn--liked');
    console.log('[zym] 收藏状态', this.classList.contains('zym_search-player-btn--liked'));
  });

  document.getElementById('zym_search_play').addEventListener('click', function () {
    console.log('[zym] 播放《发如雪》');
  });

  document.getElementById('zym_search_list').addEventListener('click', function () {
    console.log('[zym] 打开播放列表');
  });
}

console.log('[zym] 搜索页数据', zym_searchData);
zym_renderChart('zym_search_hot', zym_searchData.zym_hot);
zym_renderChart('zym_search_dj', zym_searchData.zym_dj);
zym_bindSearchEvents();
