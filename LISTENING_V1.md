# Listening-first V1
- Independent evidence by mode (read/listen/spell/dictation/context); context remains untested until a dedicated test is added.
- Wrong answers due after 10 minutes; due successful retrievals extend to 1, 3, 7, 14, 30, 60, 120 days. Early success does not inflate intervals. Mastery index is a heuristic, not a calibrated probability or CET score.
- Hearing quiz requires completed audio. Network errors can use device speech or skip without grading. The session queue itself is temporary; each submitted answer is persisted. Reading/visual spelling remain the legacy quiz modes, where audio may be available.
- Existing data retained. New event IDs merge by last update; undo tombstones preserve deduplication. Backup and snapshot include events.
- Home prioritizes current quiz, due hearing, due wrong words, then new learning. True-exam mode uses existing exam metadata or existing frequency field, not invented frequencies.
- Private import accepts word lines, TSV with Chinese or English headings and schema 1/2 exam JSON as additive manual vocabulary. Existing mastered/too-easy entries remain protected; preview and undo via existing sync logic. No private data leaves device or enters repo.
- Not included: real exam audio catalog, sentence time alignment, contextual tests, browser/device audio verification, cross-device automatic sync. Verify using a test browser before publishing.

## Smoke checks
Run node --check app.js; node tests/listening-core.test.js. In a browser test: home on old save; listening audio failure does not count; correct and wrong answers; refresh and re-import backup; undo reading answer; private TSV preview; private re-import dedup; old quiz preserved while listening. Check phone and desktop.
