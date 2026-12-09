/**
 * 姓名：赵予萌 | 学号：24002120219 |
 * 时间：2026-12-04 | 大模型：DeepSeek-V4.1-Flash
 */

/* 播放页歌曲数据（模拟接口返回） */
const zym_playerSong = {
  zym_id: 1,
  zym_title: '走马',
  zym_artist: '陈粒',
  zym_album: '走马',
  zym_lyricLines: ['窗外雨都停了', '屋里灯还黑着'],
  zym_tagList: ['标准', '耳机音效', '伴唱', '视频'],
  zym_duration: '03:55',
  zym_currentTime: '00:08',
  zym_commentCount: '13w',
  zym_likeCount: '1065w'
};

const zym_pauseIcon = `
  <rect x="7.4" y="4.6" width="3.6" height="14.8" rx="1.4"></rect>
  <rect x="13" y="4.6" width="3.6" height="14.8" rx="1.4"></rect>`;

const zym_playIcon = '<path d="M8 5.2v13.6L19 12z"></path>';

/**
 * 切换播放 / 暂停
 */
function zym_togglePlay() {
  const zym_playSvg = document.getElementById('zym_play_icon');
  const zym_playBtn = document.getElementById('zym_play');
  if (!zym_playSvg || !zym_playBtn) return;

  const zym_isPlaying = zym_playBtn.dataset.zymState !== 'paused';
  zym_playBtn.dataset.zymState = zym_isPlaying ? 'paused' : 'playing';
  zym_playSvg.innerHTML = zym_isPlaying ? zym_playIcon : zym_pauseIcon;
  zym_playBtn.setAttribute('aria-label', zym_isPlaying ? '播放' : '暂停');
  console.log('[zym] 播放状态切换', zym_isPlaying ? '已暂停' : '播放中');
}

/**
 * 绑定页面交互
 */
function zym_bindPlayerEvents() {
  const zym_playBtn = document.getElementById('zym_play');
  if (zym_playBtn) {
    zym_playBtn.addEventListener('click', zym_togglePlay);
  }

  const zym_heartBtn = document.getElementById('zym_heart');
  if (zym_heartBtn) {
    zym_heartBtn.addEventListener('click', () => {
      zym_heartBtn.classList.toggle('zym_stat--active');
      console.log('[zym] 收藏状态切换', zym_heartBtn.classList.contains('zym_stat--active') ? '已收藏' : '已取消');
    });
  }

  document.querySelectorAll('.zym_ctrl:not(#zym_play)').forEach((zym_btn) => {
    zym_btn.addEventListener('click', () => {
      console.log('[zym] 点击控制按钮', zym_btn.getAttribute('aria-label'));
    });
  });
}

console.log('[zym] 播放页歌曲数据', zym_playerSong);
zym_bindPlayerEvents();
