# V75 首批集成检查点
{
  "samples": 3,
  "positions": 29,
  "conflict": 1,
  "lex": 17,
  "questions": 261,
  "groups": 15,
  "tests": "pass"
}
详见 V75_CET_IELTS_PLAN.md。原始整卷未独立核验，新增词位仅公开答案双源一致，Q30冲突未入库。四个遗漏词义已与剑桥词典对照。仍需雅思填空/匹配、写作/口语工作区、真实设备与长期效果验收；不能称为最终核验完成。

## V75.0 可用集成版（非最终验收）
{
  "objective": 136,
  "prompts": 20,
  "addedFill": 20,
  "addedHeading": 8,
  "addedPrompts": 8,
  "track": {
    "academic": {
      "vocab": {
        "available": 64,
        "n": 0,
        "ok": 0,
        "due": 0
      },
      "reading": {
        "available": 16,
        "n": 0,
        "ok": 0,
        "due": 0
      },
      "listening": {
        "available": 24,
        "n": 0,
        "ok": 0,
        "due": 0
      }
    },
    "general": {
      "vocab": {
        "available": 64,
        "n": 0,
        "ok": 0,
        "due": 0
      },
      "reading": {
        "available": 16,
        "n": 0,
        "ok": 0,
        "due": 0
      },
      "listening": {
        "available": 24,
        "n": 0,
        "ok": 0,
        "due": 0
      }
    }
  }
}
本次完成雅思填空、标题选择、写作/口语计时及本机草稿历史。填空不展示备选答案，实际输入经大小写/空白/全半角规范化，显式答案和词数限制判分；听力需播放完毕。草稿与IELTS独立备份一起合并；保留历史，不自动上传。最终测试集不以标签分布决定门控。未完成全量真题、义项考频、全词库交叉核验、5500题目标、完整雅思模考、口语录音、官方评分、跨端同步、Worker及真机性能、长期实际学习效果。

## V75.1 — WeHUSTER 来源标签与算法调研（2026-12-12）
- 新增 WeHUSTER CET-4/CET-6 历年真题目录及 Cambridge IELTS Academic 16—21（仅阅读/听力）外链。
- 题库机器可读来源分类；应用明确标注历年真题目录、官方样题、原创练习题（非真题）和待核验真题词汇线索。
- 原卷仅保留外部链接，不镜像；未逐份核验的原卷不标为入库。
- 新增 GitHub 算法优化调研，建议 ts-fsrs shadow scheduler 先行，保持现有 FSRS-6 默认行为直至对照测试通过。
