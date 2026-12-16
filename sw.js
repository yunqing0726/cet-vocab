/* 词频通 Service Worker — 离线缓存
   缓存版本升级：改 CACHE 名称即可触发旧缓存清理
   注意：预缓存必须用 cache:'reload' 绕过浏览器 HTTP 缓存，
   否则 GitHub Pages 的 max-age 会让新版本装进旧文件。 */
var CACHE = 'cet-vocab-v751-prep-v35-scroll';
var CORE = [
  './',
  './index.html',
  './study.html',
  './listening.html',
  './listening_mock_data.js',
  './listening_mock_data.js?v=20261212a',
  './style.css',
  './style.css?v=20261216scroll1',
  './app.js',
  './prep_core.js',
  './prep_core.js?v=20261213prep31',
  './vocab_upgrade.js',
  './frequency_data.js',
  './memory_eval.js',
  './reference_frequency.js',
  './v68_questions.js',
  './v68_lex.js',
  './v68_model.js',
  './v75_core.js',
  './ielts_items.js',
  './ielts_core.js',
  './data.js',
  './exam_vocab.json',
  './exam_audit.js',
  './exam_expansion.js',
  './book_data.js',
  './trans_data.js',
  './essay_data.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
].concat(["./data.js?v=20261208c","./book_data.js?v=20261210quizlog","./trans_data.js?v=20261210a","./essay_data.js?v=20261208c","./exam_audit.js?v=20261209audit","./exam_expansion.js?v=20261212v751","./vocab_upgrade.js?v=20261211v64b","./frequency_data.js?v=20261212v75a","./memory_eval.js?v=20261211v65","./reference_frequency.js?v=20261211v68","./v68_questions.js?v=20261212v751","./v68_lex.js?v=20261212v75a","./v68_model.js?v=20261212v75b","./ielts_items.js?v=20261212v751","./ielts_core.js?v=20261212v75b","./v75_core.js?v=20261212v75a","./word_family.js?v=20261216a","./app.js?v=20261216scroll1"]);

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(CORE.map(function(u){
        // cache:'reload' 强制走网络，避免命中旧的 HTTP 缓存
        return fetch(new Request(u, { cache:'reload' })).then(function(res){
          if(!res||res.status!==200)throw Error('Core cache install failed: '+u);
          return c.put(u,res);
        });
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k.indexOf('cet-vocab-')===0 && k!==CACHE) return caches.delete(k);
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;
  if(url.pathname.includes('/api/')||req.headers.has('Authorization'))return;   // 外部接口(有道发音)直接放行

  // 新鲜词汇检查只走网络，绝不回退离线缓存。
  if(url.pathname.endsWith('/exam_vocab.json')&&url.searchParams.get('fresh')==='1'){
    e.respondWith(fetch(new Request(req,{cache:'no-store'})).then(function(res){var headers=new Headers(res.headers);headers.set('X-CET-Network','1');return new Response(res.body,{status:res.status,statusText:res.statusText,headers:headers});}));return;
  }
  // 归一化：去掉版本查询参数，让 ?v=... 能命中不带参数的缓存
  var clean = new URL(url.href);
  var hasVersion = url.searchParams.has('v');
  if(!hasVersion)clean.search = '';
  var cleanReq = new Request(clean.href, { method:'GET' });

  function putCache(res){
    if(res && res.status===200){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(cleanReq, copy); });
    }
    return res;
  }

  // 导航 或 带版本参数(?v=)的资源：网络优先，失败回缓存
  // 这样 HTML 里 bump 版本号就能让用户拿到新文件
  if(req.mode === 'navigate' || hasVersion){
    /* 关键：网络优先时必须 cache:'reload' 绕过浏览器 HTTP 缓存，
       否则 GitHub Pages 的 max-age=600 会让 bump 后的 ?v= 依然拿到旧文件 */
    e.respondWith(
      fetch(new Request(req, { cache:'reload' })).then(putCache).catch(function(){
        return caches.open(CACHE).then(function(c){return c.match(cleanReq).then(function(r){return r||(req.mode==='navigate'?c.match('./index.html'):new Response('Offline resource unavailable',{status:503}));});});
      })
    );
    return;
  }

  // 其余静态资源：缓存优先，未命中则网络并写入
  e.respondWith(
    caches.match(cleanReq).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(putCache);
    })
  );
});
