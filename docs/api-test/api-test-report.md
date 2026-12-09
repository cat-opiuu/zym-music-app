# 接口测试报告

> 姓名：赵予萌 | 学号：24002120219 | 时间：2026-12-09 | 大模型：DeepSeek-V4.1-Flash

测试环境：Node.js + Express，`http://localhost:8219`，MySQL `zym_music`。
测试方式：按接口文档逐个发送真实请求并记录状态码与响应体，截图见 `screenshots/`。

| 序号 | 接口 | 方法 | 路径 | 期望 code | 实际 code | 结果 | 截图 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 歌曲列表（分页） | GET | `/api/song/list?page=1&size=2` | 0 | 0 | 通过 | [查看](screenshots/01-get.png) |
| 2 | 歌曲详情 | GET | `/api/song/detail/2` | 0 | 0 | 通过 | [查看](screenshots/02-get.png) |
| 3 | 歌曲搜索 | GET | `/api/song/search?kw=周杰伦&page=1&size=2` | 0 | 0 | 通过 | [查看](screenshots/03-get.png) |
| 4 | 用户登录 | POST | `/api/user/login` | 0 | 0 | 通过 | [查看](screenshots/04-post.png) |
| 5 | 用户注册 | POST | `/api/user/register` | 0 | 0 | 通过 | [查看](screenshots/05-post.png) |
| 6 | 分类列表 | GET | `/api/category/list` | 0 | 0 | 通过 | [查看](screenshots/06-get.png) |
| 7 | 评论列表 | GET | `/api/comment/list?songId=4&page=1&size=2` | 0 | 0 | 通过 | [查看](screenshots/07-get.png) |
| 8 | 新增歌曲（后台） | POST | `/api/song` | 0 | 0 | 通过 | [查看](screenshots/08-post.png) |
| 9 | 修改歌曲（后台） | PUT | `/api/song/15` | 0 | 0 | 通过 | [查看](screenshots/09-put.png) |
| 10 | 删除歌曲（后台） | DELETE | `/api/song/15` | 0 | 0 | 通过 | [查看](screenshots/10-delete.png) |
| 11 | 仪表盘统计 | GET | `/api/stats/overview` | 0 | 0 | 通过 | [查看](screenshots/11-get.png) |
| 12 | 未登录拦截 | POST | `/api/song` | 401 | 401 | 通过 | [查看](screenshots/12-post.png) |
| 13 | 删除用户（清理测试账号） | DELETE | `/api/user/17` | 0 | 0 | 通过 | [查看](screenshots/13-delete.png) |

共 13 个用例，通过 13 个。