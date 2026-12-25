# 《信息系统分析与设计》数字教材 · ClassFlow 优化版

与原教材站保持一致的青蓝视觉与九章内容，在门户页直接集成 ClassFlow 课堂互动系统（名单体检、考勤、弹幕、随堂题、统计、课堂码、随机点名、签到、审计、一键归档与一键重置）。

## 运行方式

- **本地**：双击 `index.html`（自动跳转 `html教材/index.html`），用 Chrome / Edge 打开；右下角 `CF ClassFlow ›` 胶囊为课堂工具入口。
- **在线**：将本目录所有文件上传到 GitHub 仓库根目录，Settings → Pages → `Deploy from a branch` → `main` / `/(root)`。
- 若未看到悬浮条，按 `Ctrl + F5` 强制刷新缓存。

## 目录说明

| 路径 | 内容 |
| --- | --- |
| `index.html` | 首页跳转入口 |
| `html教材/index.html`、`ch01.html`–`ch09.html` | 教材门户与九章正文（已注入增强 `app.js` 与 ClassFlow 悬浮条） |
| `html教材/lab-redesign.html`、`project-packs.html`、`课程实验环境.html`、`新手搭建智能体方案.md` | 教材配套页与方案文档 |
| `pages/appendix.html`、`pages/智能体创新实践汇编_思维导图.html`、`pages/legacy/` | 课程附录、思维导图、旧网址跳转页 |
| `style.css`、`app.js` | 全站样式与阅读进度 / 搜索 / 图谱列表 / 打印 |
| `classflow.js`、`classflow-cloud.js` | 课堂互动主逻辑与本地 Mock 云端 8 方法 |
| `vendor/xlsx.full.min.js` | 本地内置 Excel 解析库，支持直接导入 `.xls / .xlsx` |
| `选课名单.json`、`html教材/选课名单.json` | ClassFlow 名单模板（初始为空，导入后由浏览器生成） |
| `学生记分册639320056861959366.xls` | 原仓库提供的选课名单测试数据（75 行，含真实学号姓名） |
| `data/attendance`、`data/danmaku`、`data/questions`、`data/answers` | 教师端归档生成的四类过程数据样例（学号已脱敏） |
| `tests/run-tests.js` | Node 自动化测试脚本（`node tests/run-tests.js`，65 项断言）；`tests/运行输出.txt` 为已跑记录 |
| `问题清单与优化前后对比.md` | 独立说明文档，不在网站页面呈现 |

> 章节页中的配图、案例截图与媒体文件仍引用原教材站 `https://dsdh-ar.github.io/ISAD/` 的绝对地址，故 `images/`（86 MB）、`media/`（64 MB）与学生作业目录未复制到本仓库；在线打开时自动加载，离线浏览需联网。

## 课堂演示与数据边界

1. 右下角悬浮条 →「名单」→ 粘贴测试数据，或选择 `学生记分册639320056861959366.xls` 直接导入，查看逐行体检（重复 / 非法学号 / 空专业）与「成功 N 行 / 跳过 M 行」汇总。
2. 「课堂」→ 查看课堂码、试一次种子化随机点名、查看签到参与率与异常发言预警。
3. 同一浏览器开两个标签页（学生 / 教师）→ 发弹幕、发题、作答、查看统计与 CSV 导出。
4. 教师端「归档课堂数据」→ 四类 JSON 写入 `data/` 对应子目录（考勤学号已脱敏为 `2503****01`）。
5. 演示结束点「重置」→ 清空本浏览器的名单、弹幕、题目、答卷、审计与学习进度，恢复初始状态。

**考试红线**：云端仅为本地 Mock（`classflow-cloud.js`），不得填写真实 GitHub PAT，不得写入或删除课程生产仓库 `DSDH-Python/ISAD` 的线上数据。`学生记分册*.xls` 含真实学号与姓名，仅作课堂导入演示，归档导出时须使用脱敏 JSON，不得回传原始名单到线上生产数据。

**安全边界**：教师口令采用前端 SHA-256 摘要校验，仅满足教学演示；生产环境须改为服务端会话鉴权。
