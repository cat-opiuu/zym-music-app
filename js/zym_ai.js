/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* 接口地址：由 backend（端口 8219）代理硅基流动 API */
const zym_aiApiBase = window.location.protocol === 'file:' ? 'http://localhost:8219' : '';
const zym_aiSystemPrompt = '你是酷小狗，酷狗音乐的AI智能助手。请用简洁友好的中文回答，回答控制在120字以内，可以适当推荐歌曲。';

let zym_aiHistory = [];
let zym_aiSending = false;

/* 滚动到底部 */
function zym_aiScrollBottom() {
  const zym_scroll = document.getElementById('zym_ai_scroll');
  zym_scroll.scrollTop = zym_scroll.scrollHeight;
}

/* 生成酷小狗头像（复用欢迎区 SVG） */
function zym_aiCreateAvatar() {
  const zym_src = document.querySelector('.zym_ai-avatar');
  const zym_av = document.createElement('span');
  zym_av.className = 'zym_ai-msg-avatar';
  zym_av.setAttribute('aria-hidden', 'true');
  if (zym_src) {
    zym_av.innerHTML = zym_src.innerHTML;
  }
  return zym_av;
}

/* 追加一条消息气泡 */
function zym_aiAppendMsg(zym_role, zym_text) {
  const zym_list = document.getElementById('zym_ai_msgs');
  const zym_row = document.createElement('div');
  zym_row.className = 'zym_ai-msg ' + (zym_role === 'user' ? 'zym_ai-msg--user' : 'zym_ai-msg--ai');

  const zym_bubble = document.createElement('div');
  zym_bubble.className = 'zym_ai-msg-bubble';

  const zym_p = document.createElement('p');
  zym_p.className = 'zym_ai-msg-text';
  zym_p.textContent = zym_text;

  zym_bubble.appendChild(zym_p);
  if (zym_role !== 'user') {
    zym_row.appendChild(zym_aiCreateAvatar());
  }
  zym_row.appendChild(zym_bubble);
  zym_list.appendChild(zym_row);
  zym_aiScrollBottom();
  return zym_row;
}

/* 追加“正在思考”气泡 */
function zym_aiAppendTyping() {
  const zym_list = document.getElementById('zym_ai_msgs');
  const zym_row = document.createElement('div');
  zym_row.className = 'zym_ai-msg zym_ai-msg--ai';
  zym_row.appendChild(zym_aiCreateAvatar());
  const zym_bubble = document.createElement('div');
  zym_bubble.className = 'zym_ai-msg-bubble';
  zym_bubble.innerHTML = '<span class="zym_ai-typing"><i></i><i></i><i></i></span>';
  zym_row.appendChild(zym_bubble);
  zym_list.appendChild(zym_row);
  zym_aiScrollBottom();
  return zym_row;
}

/* 发送消息并调用 AI 接口 */
async function zym_aiSend(zym_text) {
  const zym_content = String(zym_text || '').trim();
  if (!zym_content || zym_aiSending) return;

  zym_aiSending = true;
  zym_aiAppendMsg('user', zym_content);
  const zym_typing = zym_aiAppendTyping();

  try {
    const zym_res = await fetch(zym_aiApiBase + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'system', content: zym_aiSystemPrompt }]
          .concat(zym_aiHistory)
          .concat([{ role: 'user', content: zym_content }])
      })
    });
    const zym_json = await zym_res.json();
    console.log('[zym] AI 接口返回', zym_json);
    zym_typing.remove();

    if (zym_json.code === 0 && zym_json.data && zym_json.data.reply) {
      zym_aiAppendMsg('assistant', zym_json.data.reply);
      zym_aiHistory.push({ role: 'user', content: zym_content });
      zym_aiHistory.push({ role: 'assistant', content: zym_json.data.reply });
      /* 仅保留最近 10 条上下文 */
      if (zym_aiHistory.length > 10) {
        zym_aiHistory = zym_aiHistory.slice(-10);
      }
    } else {
      zym_aiAppendMsg('assistant', '抱歉，我刚刚走神了：' + (zym_json.message || '未知错误'));
    }
  } catch (zym_err) {
    console.error('[zym] AI 接口调用失败', zym_err);
    zym_typing.remove();
    zym_aiAppendMsg('assistant', '网络开小差了，请确认后端服务（端口 8219）已启动后重试～');
  } finally {
    zym_aiSending = false;
  }
}

/* 绑定交互事件 */
function zym_aiBindEvents() {
  const zym_input = document.getElementById('zym_ai_input');

  /* 回车发送 */
  zym_input.addEventListener('keydown', function (zym_event) {
    if (zym_event.key === 'Enter') {
      zym_event.preventDefault();
      zym_aiSend(zym_input.value);
      zym_input.value = '';
    }
  });

  /* 快捷提问 */
  document.getElementById('zym_ai_chips').addEventListener('click', function (zym_event) {
    const zym_chip = zym_event.target.closest('.zym_ai-chip');
    if (zym_chip) {
      console.log('[zym] 点击快捷提问', zym_chip.textContent.trim());
      zym_aiSend(zym_chip.dataset.zymPrompt);
    }
  });

  /* 海报按钮 */
  document.getElementById('zym_ai_poster_btn').addEventListener('click', function () {
    console.log('[zym] 点击海报按钮：查收22周年时光档案');
    zym_aiSend('帮我查收我的酷狗22周年时光档案');
  });

  /* 收起推荐内容，直接进入聊天区 */
  document.getElementById('zym_ai_collapse').addEventListener('click', function () {
    console.log('[zym] 点击收起，滚动到聊天区');
    zym_aiScrollBottom();
  });

  /* 返回首页（带滑出过渡） */
  document.getElementById('zym_ai_back').addEventListener('click', function () {
    console.log('[zym] AI 聊天页返回首页');
    const zym_page = document.querySelector('.zym_ai-page');
    if (zym_page) zym_page.classList.add('zym_ai-page--out');
    window.setTimeout(function () {
      window.location.href = 'index.html';
    }, 200);
  });

  /* 其余按钮仅记录日志 */
  document.getElementById('zym_ai_robot').addEventListener('click', function () {
    console.log('[zym] 点击机器人');
  });
  document.getElementById('zym_ai_voice').addEventListener('click', function () {
    console.log('[zym] 点击语音输入');
  });
  document.getElementById('zym_ai_imgbtn').addEventListener('click', function () {
    console.log('[zym] 点击图片');
  });
}

console.log('[zym] AI 聊天页已加载，接口地址', zym_aiApiBase || '/api');
zym_aiBindEvents();

/* 从浏览器缓存恢复时清除滑出状态，保证动画正常 */
window.addEventListener('pageshow', function () {
  const zym_page = document.querySelector('.zym_ai-page');
  if (zym_page) zym_page.classList.remove('zym_ai-page--out');
});
