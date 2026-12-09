# V1.3 私人服务（开发稿）
Node.js 22+，设置 CET_ACCESS_TOKEN（随机至少24字符）、CET_PRIVATE_DIR（独立的仓库外绝对目录），可选 OPENAI_API_KEY 和 CET_REVIEW_MODEL（账户可用模型）。运行 node server/companion.cjs，默认仅127.0.0.1:8787。设置页输入服务根地址和访问令牌。远端必须由管理员配置 HTTPS 反向代理和 CET_PUBLIC_ORIGIN/必要的 CET_ALLOWED_ORIGINS，禁止直接暴露明文端口。单用户服务，不能用于多人 SaaS。不同站点 origin 的浏览器数据不自动迁移，先导出旧站记录再导入。密钥不进入仓库或浏览器；连接令牌仅当前会话内存。每次AI请求经确认，可能产生费用，store:false不代表零留存。
音频：IndexedDB 原文件+SHA-256+字幕+原文+听写+位置，事务完成后显示保存成功；可申请持久化、导出录音和SRT，浏览器清理站点数据仍可能丢失。每次手动保存，不跨设备传输录音。
转录：官方 whisper-1 verbose_json word/segment timestamps。按原文逐行顺序LCS匹配，80%覆盖且首尾词匹配及合理跨度，低覆盖句不分配时间。非声学强制对齐，重复句仍可能错配，需听校。24MB上限。
作文：Responses API 逐句反馈及参考改写；可保存到订正笔记。翻译后端支持kind=translation，前端待补。
同步：认证、原子修订、CAS防止并发覆盖，每设备快照；新事件及草稿按ID合并；旧汇总仍采用兼容算法，无法保证完全无损或删除同步，未完成测验和音频不传。自动同步仅当本次会话授权且安全页面时尝试。私有API绕开SW缓存。服务器历史不自动删除，需管理员定期备份管理。
真题：仍仅有55考次目录，原题/答案/录音逐份核验未完成。未复制未获授权真题。
检查：node --check app.js; node --check server/companion.cjs; node tests/companion-core.test.js。仅纯逻辑模拟及语法检查，本轮没有真实API调用、实际浏览器存储/两机同步/部署验收，不可标为正式发布。官方API参考： https://developers.openai.com/api/docs/guides/speech-to-text 和 https://developers.openai.com/api/reference/resources/responses/methods/create 。
