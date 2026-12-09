/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');

const { zym_checkDb } = require('./db');

const zym_app = express();
const zym_port = Number(process.env.PORT) || 8219;

zym_app.use(cors());
zym_app.use(express.json({ limit: '1mb' }));

/* 托管前端静态资源（项目根目录），并禁止直接访问后端源码与 .env */
zym_app.use('/backend', (zym_req, zym_res) => zym_res.status(404).send('Not Found'));
zym_app.use(express.static(path.join(__dirname, '..')));

/* ---------- 业务接口：统一 /api 前缀 ---------- */
zym_app.use('/api/user', require('./routes/zym_user'));
zym_app.use('/api/category', require('./routes/zym_category'));
zym_app.use('/api/song', require('./routes/zym_song'));
zym_app.use('/api/comment', require('./routes/zym_comment'));
zym_app.use('/api/stats', require('./routes/zym_stats'));

/* ---------- AI 聊天接口：代理硅基流动 Chat Completions ---------- */
zym_app.post('/api/chat', async (req, res) => {
  const zym_messages = Array.isArray(req.body && req.body.messages) ? req.body.messages : [];

  if (!zym_messages.length) {
    return res.json({ code: 1, message: 'messages 不能为空', data: null });
  }

  if (!process.env.SILICONFLOW_API_KEY) {
    return res.json({ code: 2, message: '未配置 SILICONFLOW_API_KEY', data: null });
  }

  try {
    const zym_resp = await fetch('https://api.siliconflow.cn/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + process.env.SILICONFLOW_API_KEY
      },
      body: JSON.stringify({
        model: process.env.SILICONFLOW_MODEL || 'Qwen/Qwen2.5-7B-Instruct',
        messages: zym_messages,
        temperature: 0.7,
        max_tokens: 512,
        stream: false
      })
    });

    const zym_data = await zym_resp.json();

    if (!zym_resp.ok) {
      console.error('[zym] 硅基流动返回错误', zym_resp.status, zym_data);
      return res.json({
        code: zym_resp.status,
        message: (zym_data.error && zym_data.error.message) || 'AI 服务调用失败',
        data: null
      });
    }

    const zym_choice = zym_data.choices && zym_data.choices[0];
    const zym_reply = zym_choice && zym_choice.message ? zym_choice.message.content : '';

    console.log('[zym] AI 回复成功，字符数', zym_reply.length);
    res.json({ code: 0, message: 'success', data: { reply: zym_reply } });
  } catch (zym_err) {
    console.error('[zym] 请求硅基流动异常', zym_err);
    res.json({ code: 500, message: 'AI 服务请求异常：' + zym_err.message, data: null });
  }
});

/* ---------- 未匹配的 /api 请求 ---------- */
zym_app.use('/api', function (zym_req, zym_res) {
  zym_res.json({ code: 404, message: '接口不存在：' + zym_req.method + ' ' + zym_req.originalUrl, data: null });
});

/* ---------- 统一异常处理：任何路由里 throw 的错都在这里兜住 ---------- */
zym_app.use(function (zym_err, zym_req, zym_res, zym_next) {
  console.error('[zym] 接口异常', zym_req.method, zym_req.originalUrl, zym_err);
  if (zym_res.headersSent) return zym_next(zym_err);
  zym_res.status(200).json({ code: 500, message: '服务器异常：' + zym_err.message, data: null });
});

zym_app.listen(zym_port, async function () {
  console.log('[zym] 后端已启动 http://localhost:' + zym_port);
  try {
    await zym_checkDb();
  } catch (zym_err) {
    console.error('[zym] 数据库连接失败，请检查 backend/.env 配置：', zym_err.message);
  }
});
