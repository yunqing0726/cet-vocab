# 词频通 V75 · CET核心 + 可选IELTS扩展
起点 V68.2。保留 V64.1 卡片/滑动、CET历史数据、原有算法及旧错题本兼容调度。不混合考试专属指标；通用英语知识可在有证据的前提下共享，考试能力不能互相换算。所有升级保留历史版本，不上传私人学习资料。默认CET，IELTS自愿进入；Academic与General Training分别设置，听说共通、读写不同。
## 里程碑
| 阶段 | CET核心 | IELTS扩展 | 验收 |
|---|---|---|---|
| V69 | 性能、缓存、撤销、保存、真机测试 | 独立入口、类别、目标Band/日期、独立本机记录 | 不污染CET状态；题库与备份验证；移动端测试 |
| V70 | 逐卷TF/DF、答案/题干/义项计数、权利清单 | 官方样题入口、独立语料；未授权原卷不复制 | 逐来源计数可复核、三种考试语料分开 |
| V71 | 全词库词性、释义、音标、搭配校验 | 学术及生活场景词汇 | 逐条来源和增量记录；无证据不填考频 |
| V72 | 易混词网络、分项题库（5500题为目标而非承诺） | 同义替换、听力填空、阅读判断/匹配/摘要、写作Task1/2、口语Part1–3 | 独立题号、解析、原创/官方标记、歧义作废 |
| V73 | IRT、FSRS、HLR、分项能力、有效反应时间 | 独立校准，按可验证证据共享基础知识 | 时间隔离训练/验证/最终测试，样本不足保留旧参数 |
| V74 | 考前日期驱动、到期配额与积压保护 | 目标Band与日期驱动训练；不将词汇率换算Band | 模拟与实际效果分开；负担可控 |
| V75 | 真机、离线、迁移/同步、长期学习效果 | 听说读写正式模块与评分标准对齐 | 7/30日保持率、预测误差、学习耗时、实际考试材料迁移验证 |
## 官方依据
- https://ielts.org/take-a-test/test-types/ielts-academic-test
- https://ielts.org/take-a-test/test-types/ielts-general-training-test
- https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test
- https://ielts.org/take-a-test/preparation-resources/sample-test-questions/general-training-test
- https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail
官方材料链接不等于转载授权；无完整真实测试不显示预测Band。原创词汇场景标签不等于听说读写实测。
## V69.0 本次实际交付
可选IELTS独立中心、类别/目标Band/考试日期/轮次配额、32道原创语境词汇题（16通用、8学术、8培训），固定ID、四选一、逐题解释、FSRS-6二值题级复习（失败10分钟，成功90%目标，最长120日），独立本地备份/合并；共享题在两类考试中学习记录也分离。原有IELTS主题入口切换到新中心；既有IELTS阅读资源后续作答不再写入CET passage证据，旧记录保留不追溯清除。原有专项资料库、听读写资料入口保留。CET客观题排序预计算一次分数，分项缓存随词库/调度模式失效。
尚未完成：完整IELTS听说读写模拟、IELTS真实考频、Band预测/正式评分、跨端同步、共享词汇模型、全量CET原卷/词典核验、Web Worker及真机性能测试。雅思独立记录需单独导出，未接入旧备份/同步；个人实际学习效果未验证。V69仅初次增量，不是V75定稿。

## V69.1 雅思题库增量
{"vocab":48,"reading":16,"listening":12,"prompts":12,"objective":108,"added":76}。原创词汇、短篇阅读判断/选择、合成语音听力理解、写作和口语题目；旧题ID、正确选项与本机记录兼容。优先到期、新题分类型交错，词汇与阅读听力成绩分别显示。写作口语只有题目和提示；无正式评分、完整模考或真人原声。CET专项与主卡片不变。