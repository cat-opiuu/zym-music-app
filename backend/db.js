/* 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-07 | 大模型：DeepSeek-V4.1-Flash */

/* 数据库连接池：所有接口共用，凭据只从 .env 读取，不写死在代码里 */
require('dotenv').config();

const zym_mysql = require('mysql2/promise');

const zym_pool = zym_mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'zym_music',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true,   // MySQL 8 本地非 TLS 连接需要，否则 caching_sha2_password 鉴权失败
  dateStrings: true,          // DATETIME 直接给字符串，前端不用再处理时区
  multipleStatements: false
});

/* 统一的查询入口：用 query 而不是 execute，避免 LIMIT ? / OFFSET ? 的预处理坑 */
async function zym_query(zym_sql, zym_params) {
  const [zym_rows] = await zym_pool.query(zym_sql, zym_params || []);
  return zym_rows;
}

/* 启动时探一下库通不通，连不上直接把原因打出来，别等接口报错才查 */
async function zym_checkDb() {
  const zym_rows = await zym_query('SELECT 1 AS zym_ok');
  console.log('[zym] 数据库连接正常，库名 =', process.env.DB_NAME || 'zym_music', '，探测结果 =', zym_rows[0].zym_ok);
}

module.exports = { zym_pool, zym_query, zym_checkDb };
