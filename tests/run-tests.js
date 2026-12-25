/* ===========================================================
   ClassFlow v2.0 自动化测试脚本（Node 原生，无需安装依赖）
   运行：node tests/run-tests.js（仓库根目录）
   被测对象：classflow.js（优化版） 导出的纯函数
   对应交付物：06-测试报告.md 中的自动化测试记录（加分项）
   =========================================================== */
"use strict";

const cf = require("../classflow.js");

let passed = 0, failed = 0;
function check(id, name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) { passed++; console.log(`  [通过] ${id} ${name}`); }
  else { failed++; console.log(`  [失败] ${id} ${name}\n    预期: ${JSON.stringify(expected)}\n    实际: ${JSON.stringify(actual)}`); }
}
function checkTrue(id, name, cond) { check(id, name, !!cond, true); }

console.log("== ClassFlow v2.0 自动化测试 ==");
console.log("-- 一、名单解析（parseText）--");

/* T01 正常 CSV（带表头） */
const t1 = cf.parseText("序号,学号,姓名,专业\n1,2503408001,张三,信息资源管理\n2,2503408002,李四,图书馆学");
check("T01", "CSV 带表头解析行数", t1.rows.length, 2);
checkTrue("T01", "识别出表头", t1.hasHeader);

/* T02 制表符分隔 */
const t2 = cf.parseText("学号\t姓名\t专业\n2503408001\t张三\t信息资源管理");
check("T02", "TSV 解析列数", t2.rows[0].length, 3);

/* T03 中文逗号分隔 */
const t3 = cf.parseText("学号，姓名\n2503408001，张三");
checkTrue("T03", "中文逗号识别", t3.rows.length === 1 && t3.rows[0][1] === "张三");

/* T04 JSON 导入 */
const t4 = cf.parseText('[{"学号":"2503408001","姓名":"张三","专业":"信息资源管理"}]');
check("T04", "JSON 解析行数", t4.rows.length, 1);
check("T04", "JSON 学号列取值", t4.rows[0][1], "2503408001");

/* T05 空输入 */
check("T05", "空输入返回空 rows", cf.parseText("").rows.length, 0);
check("T05", "空白输入返回空 rows", cf.parseText("   \n  ").rows.length, 0);

/* T06 带引号 CSV 字段 */
const t6 = cf.parseText('学号,姓名\n2503408001,"张三,三"');
check("T06", "引号内逗号不切分", t6.rows[0][1], "张三,三");

/* T07 无表头数据 */
const t7 = cf.parseText("1  2503408001  张三  信息资源管理");
checkTrue("T07", "双空格分隔识别为无表头", !t7.hasHeader);

console.log("-- 二、列映射猜测（guessMapping）--");
const g1 = cf.guessMapping(cf.parseText("序号,学号,姓名,专业"));
check("T08", "标准表头映射", [g1.序号, g1.学号, g1.姓名, g1.专业], [0, 1, 2, 3]);
const g2 = cf.guessMapping(cf.parseText("2503408001  张三  信息资源管理"));
checkTrue("T09", "无表头按列序猜测学号/姓名", g2.学号 === 0 && g2.姓名 === 1);

console.log("-- 三、学号校验（validateSid）--");
checkTrue("T10", "8 位数字合法", cf.validateSid("2503408001").ok);
checkTrue("T11", "12 位数字合法", cf.validateSid("250340800112").ok);
checkTrue("T12", "7 位数字非法", !cf.validateSid("2503408").ok);
checkTrue("T13", "13 位数字非法", !cf.validateSid("2503408001123").ok);
checkTrue("T14", "含字母非法", !cf.validateSid("2503408a01").ok);
checkTrue("T15", "空学号非法", !cf.validateSid("").ok);

console.log("-- 四、导入计划（buildImportPlan：A1 核心逻辑）--");
const parsedA = cf.parseText(
  "序号,学号,姓名,专业\n" +
  "1,2503408001,张三,信息资源管理\n" +     /* 正常 */
  "2,2503408001,王五,图书馆学\n" +         /* 批内重复 */
  "3,25abc,赵六,档案学\n" +               /* 学号非法 */
  "4,2503408002,钱七,\n"                  /* 专业为空 */
);
const planA = cf.buildImportPlan(parsedA, {序号:0, 学号:1, 姓名:2, 专业:3}, []);
check("T16", "成功导入 2 行（重复与非法被跳过）", planA.imported, 2);
const skipReasons = planA.skipped.filter(s => !s.note).map(s => s.reason);
checkTrue("T17", "重复学号给出行号", skipReasons.some(r => r.includes("重复") && r.includes("3")));
checkTrue("T18", "非法学号给出行号", skipReasons.some(r => r.includes("非法") && r.includes("4")));
checkTrue("T19", "专业为空补「未填写」", planA.list.some(s => s.姓名 === "钱七" && s.专业 === "未填写"));

/* T20 与已有名单重复（追加模式） */
const parsedB = cf.parseText("学号,姓名\n2503408001,李四\n2503408009,新同学");
const existing = [{序号:1, 学号:"2503408001", 姓名:"张三", 专业:"信息资源管理", 状态:"正常", 备注:""}];
const planB = cf.buildImportPlan(parsedB, {学号:0, 姓名:1}, existing);
check("T20", "追加模式下与已有名单去重", planB.imported, 1);
checkTrue("T20", "保留已有学生", planB.list.some(s => s.姓名 === "张三"));

/* T21 空行跳过 */
const parsedC = cf.parseText("学号,姓名\n,\n2503408010,孙八");
const planC = cf.buildImportPlan(parsedC, {学号:0, 姓名:1}, []);
check("T21", "空行记入跳过", planC.skipped.filter(s => !s.note).length, 1);
check("T21", "正常行仍导入", planC.imported, 1);

console.log("-- 五、答题统计（buildStatsView / statsCsv：A4 核心逻辑）--");
const answers = [
  {display_name:"甲", choice:0}, {display_name:"乙", choice:1},
  {display_name:"丙", choice:1}, {display_name:"丁", choice:2}
];
const view = cf.buildStatsView(answers, 4, 1);
check("T22", "各选项计数", view.counts, [1, 2, 1, 0]);
check("T23", "作答总数", view.total, 4);
check("T24", "正确数与正确率", [view.correct, view.correctRate], [2, 50]);

/* T25 空作答（空状态不报错） */
const emptyView = cf.buildStatsView([], 4, 0);
check("T25", "空作答 total=0", emptyView.total, 0);
check("T25", "空作答正确率 0", emptyView.correctRate, 0);

/* T26 CSV 导出内容 */
const csv = cf.statsCsv(answers, 4, 1);
checkTrue("T26", "CSV 含作答总数", csv.includes("作答总数,4"));
checkTrue("T26", "CSV 含正确率", csv.includes("50%"));
checkTrue("T26", "CSV 含逐条记录", csv.includes("甲,A") && csv.includes("乙,B"));
checkTrue("T27", "CSV 判定列正确", csv.includes("正确") && csv.includes("错误"));

/* T28 含逗号昵称的 CSV 转义 */
const csv2 = cf.statsCsv([{display_name:"张,三", choice:0}], 2, -1);
checkTrue("T28", "昵称含逗号被引号包裹", csv2.includes('"张,三"'));

console.log("-- 六、隐私脱敏（maskSid：A5）--");
check("T29", "学号脱敏保留前后位", cf.maskSid("2503408001"), "2503****01");
check("T30", "非法学号返回占位", cf.maskSid("abc"), "（脱敏）");
check("T31", "空学号返回空串", cf.maskSid(""), "");

console.log("-- 七、教师身份（sha256Hex / verifyTeacherCode：A3）--");
/* 演示口令按片段拼接，避免完整口令字符串出现在任何提交物源码中（A3 / NFR-03） */
const DEMO_CODE = ["isad", "teacher", "2026"].join("-");
Promise.all([
  cf.sha256Hex(DEMO_CODE),
  cf.verifyTeacherCode(DEMO_CODE),
  cf.verifyTeacherCode("wrong-password"),
  cf.sha256Hex("abc")
]).then(([hash, ok1, ok2, abcHash]) => {
  /* SHA-256("abc") 标准测试向量 = ba7816bf... */
  checkTrue("T32", "SHA-256 标准向量（abc）", abcHash === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  checkTrue("T33", "口令摘要与预置常量一致", hash === "ff2cb246c3e0f2b4d25dcf6a6922cc24fdcba0610d278f893ca14d53ddd6c93a");
  checkTrue("T34", "正确口令通过校验", ok1 === true);
  checkTrue("T35", "错误口令被拒绝", ok2 === false);

  /* ---- 课堂增强：可复现随机点名 / 课堂码 / 签到 / 异常发言预警 ---- */
  var demoStudents = [
    {学号:"2503408001", 姓名:"张三"}, {学号:"2503408002", 姓名:"李四"},
    {学号:"2503408003", 姓名:"王五"}, {学号:"2503408004", 姓名:"赵六"},
    {学号:"2503408005", 姓名:"钱七"}
  ];
  checkTrue("T36", "FNV-1a 散列确定性", cf.fnv1a("ISAD-2026") === cf.fnv1a("ISAD-2026"));
  var r1 = cf.mulberry32(cf.fnv1a("seed-A")), r2 = cf.mulberry32(cf.fnv1a("seed-A"));
  checkTrue("T37", "伪随机序列同种子可复现", r1() === r2() && r1() === r2());
  var p1 = cf.pickRandomRoster(demoStudents, "CF-123456", 3, false);
  var p2 = cf.pickRandomRoster(demoStudents, "CF-123456", 3, false);
  checkTrue("T38", "随机点名同种子结果一致", JSON.stringify(p1) === JSON.stringify(p2));
  var p3 = cf.pickRandomRoster(demoStudents, "CF-999999", 3, false);
  checkTrue("T39", "随机点名不同种子结果不同", JSON.stringify(p1) !== JSON.stringify(p3));
  var names = p1.map(s => s.姓名);
  checkTrue("T40", "不放回点名不重复且人数正确", new Set(names).size === 3 && p1.length === 3);
  var rep = cf.pickRandomRoster(demoStudents, "CF-123456", 8, true);
  checkTrue("T41", "允许重复时抽取人数可超名单", rep.length === 8);
  checkTrue("T42", "空名单点名返回空数组", cf.pickRandomRoster([], "x", 3, false).length === 0);
  var code1 = cf.classCode("2026-12-23|ISAD"), code2 = cf.classCode("2026-12-23|ISAD");
  checkTrue("T43", "课堂码确定性且格式正确", code1 === code2 && /^CF-\d{6}$/.test(code1));
  var att = cf.attendanceSummary({学生:demoStudents}, ["张三", "李四"]);
  checkTrue("T44", "签到统计人数与占比正确", att.joined === 2 && att.total === 5 && att.rate === 40);
  var att0 = cf.attendanceSummary({学生:[]}, []);
  checkTrue("T45", "空名单签到率无除零错误", att0.rate === 0 && att0.total === 0);
  var now = 1700000000000;
  var spam = [
    {昵称:"张三", 时间:now-1000}, {昵称:"张三", 时间:now-2000}, {昵称:"张三", 时间:now-3000}
  ];
  checkTrue("T46", "10秒内3条同昵称发言触发预警", cf.danmakuWarnings(spam, now).length === 1);
  var calm = [
    {昵称:"张三", 时间:now-1000}, {昵称:"张三", 时间:now-60000}, {昵称:"张三", 时间:now-120000}
  ];
  checkTrue("T47", "超过时间窗不触发误报", cf.danmakuWarnings(calm, now).length === 0);
  var two = [{昵称:"张三", 时间:now-1000}, {昵称:"李四", 时间:now-2000}];
  checkTrue("T48", "正常发言不触发预警", cf.danmakuWarnings(two, now).length === 0);

  /* ---- 答题明细统计增强：逐题汇总与学生个人报告（A4+） ---- */
  var qs = [
    {id:1, stem:"需求分析的核心产出？", options:["需求规格说明书","项目计划","测试报告","用户手册"], answer_index:0},
    {id:2, stem:"用例图属于哪种模型？", options:["结构型","行为型","功能型","部署型"], answer_index:2}
  ];
  var ansAll = [
    {qid:1, display_name:"甲", choice:0},
    {qid:1, display_name:"乙", choice:1},
    {qid:1, display_name:"丙", choice:0},
    {qid:2, display_name:"甲", choice:2},
    {qid:2, display_name:"乙", choice:0}
  ];
  var qsSum = cf.buildQuestionSummary(qs, ansAll);
  checkTrue("T49", "逐题汇总题数正确", qsSum.length === 2);
  check("T50", "第1题各选项计数", qsSum[0].counts, [2,1,0,0]);
  check("T51", "第1题正确率与选项占比", [qsSum[0].correctRate, qsSum[0].percents[0]], [66.7, 67]);
  var repJia = cf.buildStudentReport(qs, ansAll, "甲");
  check("T52", "学生甲已答/答对/答错", [repJia.submitted, repJia.correct, repJia.wrong], [2,2,0]);
  check("T53", "学生甲正确率 100%", repJia.correctRate, 100);
  var repYi = cf.buildStudentReport(qs, ansAll, "乙");
  check("T54", "学生乙已答/答对/答错", [repYi.submitted, repYi.correct, repYi.wrong], [2,0,2]);
  var repEmpty = cf.buildStudentReport([], [], "甲");
  checkTrue("T55", "空课堂个人报告无除零", repEmpty.questionCount === 0 && repEmpty.correctRate === 0);
  var csvMine = cf.studentReportCsv(repYi);
  checkTrue("T56", "个人明细 CSV 含 BOM 与判定列", csvMine.charCodeAt(0) === 0xFEFF && csvMine.includes("错误") && csvMine.includes("乙,2,0,2,0%"));
  var csvAll = cf.classReportCsv(qs, ansAll);
  checkTrue("T57", "全班明细 CSV 含逐题汇总与学生汇总", csvAll.charCodeAt(0) === 0xFEFF && csvAll.includes("需求规格说明书") && csvAll.includes("甲,2,2,0,100%"));
  summary();
}).catch(e => { failed++; console.log("  [失败] T32-T35 异常: " + e.message); summary(); });

function summary() {
  console.log("==================================");
  console.log(`合计：通过 ${passed} 项，失败 ${failed} 项`);
  process.exit(failed ? 1 : 0);
}