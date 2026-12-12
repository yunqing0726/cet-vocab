# 词频通 GitHub 算法优化调研与实施边界（V75.1）

核验日期：2026-12-12。只记录公开项目技术事实和本软件的实施建议，不引入个人学习记录。

## 1. 可复用的开源方案

### ts-fsrs
- 仓库：https://github.com/open-spaced-repetition/ts-fsrs
- 当前检查到的包版本：6.0.1；MIT License。
- 提供 FSRS scheduler，支持 FSRS-3/4/4.5/5/6/7；v6 默认 FSRS-7，支持 TypeScript、ESM、CommonJS、UMD。
- @open-spaced-repetition/binding 提供复习日志参数优化和 CSV 转换；支持 WASI/browser Worker 路线，但 optimizer 目前标注为 public beta；文档要求 Node.js >=24 的构建/工具环境。
- 适用方向：以成熟调度器替换或对照当前自研的间隔调度，不应直接覆盖旧学习记录。

### fsrs.js
- 仓库：https://github.com/open-spaced-repetition/fsrs.js
- MIT License，但其 README 明确建议迁移至更积极维护、功能更多的 ts-fsrs；不建议作为新集成目标。

### fsrs-browser
- 仓库：https://github.com/open-spaced-repetition/fsrs-browser
- 提供浏览器内 FSRS 及参数训练的 Rust/WASM 参考实现。
- 适合作为浏览器 Worker 优化器调研对象；正式采用前必须在目标手机和真实样本量上测量耗时、内存和离线兼容性。

### No BS FSRS
- 仓库：https://github.com/anton-bregolas/nobs-fsrs-cards
- 开源语言闪卡应用，使用 ts-fsrs；公开介绍强调本地数据、离线 PWA、导入/导出和多种练习方式。
- 其应用仓库为 GPL-3.0。只参考功能设计，不复制其代码或组件，避免将 GPL 代码混入本项目。

### LUTE
- 仓库：https://github.com/jzohrab/lute
- 项目已标记 DEPRECATED/archived；不作为新系统依赖。

## 2. 当前词频通算法基线（以 V75.0 源码为准）

- memory_eval.js：采用 FSRS-6 记忆状态方程作为 shadow evaluator；文件注释明确它不是完整上游 scheduler。
- v68_model.js：本地 HLR 风格比较器、FSRS-6 二元调度及 IRT 候选模型；不是从 Duolingo 原始训练数据或官方权重直接复制。
- v68_model.js 的数据分割采用时间顺序 train/validation/test，样本不足时不启动校准；测试文件覆盖部分隔离测试。
- v75_core.js：考试日期规划、易混词关联弱项及描述性长期保持率统计。
- 现有系统不是经过大规模真实考生数据校准的正式考试预测模型，不得宣称已验证实际提分或精准预测分数。

## 3. 建议的安全升级路径

1. 保持现有 FSRS-6 为默认生产基线，先新增 ts-fsrs 适配层作为 shadow scheduler；同一复习日志并行计算到期时间，不影响用户现有 localStorage。
2. 适配层必须显式保存模型版本、卡片状态、最后复习时间、到期时间及原始 review log；旧数据可回滚，不丢失旧计划。
3. 用固定历史日志比较旧调度器与 ts-fsrs FSRS-6：按时间顺序分割训练/验证/最终测试；报告 log loss、Brier score、校准曲线、复习负担和实际延迟复习结果。
4. 只有在手机性能、离线缓存、时区/夏令时、重复提交、撤销、数据迁移和测试集指标通过后，才开放 FSRS-6/7 切换；不能因算法版本更新就自动替换个人模型。
5. 参数优化必须依赖足够且来源可靠的真实复习日志。小样本或单个用户数据不足时，保留上游默认参数；optimizer 处于 public beta，先在 Worker 做性能验证。
6. IRT 难度参数需要稳定题目 ID 和足够多的真实作答样本。单个用户、少量词汇题不能证明已完成项目级 IRT 校准；样本不足时继续使用保守启发式。
7. HLR/IRT/FSRS 评估均须防止数据泄漏；最终测试集不得用于调参。报告每个模型的有效样本量和不确定性。
8. 题库按题目 ID 记录来源分类、考试、年月、套次、题型、题号、原始 URL、答案来源、核验状态。真题、官方样题、原创练习和主题迁移分开统计。
9. 保留本地优先、离线可用、手动备份/恢复；不将个人复习记录或教材原文上传公开 GitHub。
10. 先做增量适配和可回滚实验，不因追求算法新版本重写已稳定的 UI 或整个应用。

## 4. 本次执行范围

本次完成 GitHub 方案核验、算法实施路线登记及题库来源分类/入口集成；没有把尚未经过 A/B 与最终测试验证的算法标记为已上线，也没有将教材内容或个人数据上传公开仓库。
