/* AI 業務助理課程入口：共用 22 門課程資料、學習進度與 4 版獨立架構風格切換器 */
(function () {
  var STYLE_KEY = 'nextbss-portal-style';
  var DONE_KEY = 'nextbss-done-lessons';

  var STYLES = [
    { id: 'classic', label: '原有風格', page: 'index-classic.html' },
    { id: 'lcs', label: '匯安特・動能科技風', page: 'index.html' },
    { id: 'gonna', label: 'gonna・雜誌分割風', page: 'portal-gonna.html' },
    { id: 'eelin', label: '伊林・極簡藝廊風', page: 'portal-eelin.html' }
  ];

  var ROLES = [
    { id: 'all', label: '全部課程', desc: '依第 1～4 級與結業循序瀏覽，或依角色快速篩選路線。' },
    { id: 'sales', label: '業務同仁', desc: '1 入門（課前自學約 1 小時）→ 2 應用 → 結業（現場課約 2 小時）。' },
    { id: 'slides', label: '簡報／報告', desc: '1 入門 → 2 應用（含 AI 簡報工作流）→ 工作報告風格包與人偶導讀。' },
    { id: 'tools', label: 'AI 工具協作', desc: 'Copilot 桌面版、Customize 工具箱、平行分身、多 Agent 與 Scrum 看板。' },
    { id: 'dev', label: '開發／系統分析', desc: '1 入門 → Copilot 桌面版入門 → 4 專題（知識庫、規格逆向、大型重構，約 6 小時自學）。' },
    { id: 'duo', label: '▶ 人偶導讀', desc: '點進去按 ▶，小貓問、機器人答，用聽的就能跟著學完。' }
  ];

  var STAGES = [
    { id: 'lv1', code: '01', tag: '第 1 級', name: '入門：先會用工具', meta: '對象：全員 · 課前自學約 65 分；現場課再用 20 分帶一次', lead: '從零建立第一個 NotebookLM 筆記本，掌握提問查證與資料安全原則。' },
    { id: 'lv2', code: '02', tag: '第 2 級', name: '應用：用在業務情境', meta: '對象：業務同仁 · 現場課約 90 分；要做簡報再加自學約 60 分', lead: '圍繞「台鴻精工」完整案例，演練會議紀錄、競品、知識庫、簡報與財報五大情境。' },
    { id: 'lv3', code: '03', tag: '第 3 級', name: '進階：規劃、導讀、平行作業與報告', meta: '對象：需要做規劃、文件與報告者 · 約 509 分（自學）', lead: '進入 Copilot 桌面版、Customize 工具箱、多 Agent 協作、Scrum 看板與顧問級工作報告。' },
    { id: 'lv4', code: '04', tag: '第 4 級', name: '專題：知識庫、功能逆向與大型重構', meta: '對象：開發／系統分析 · 約 240 分（自學）', lead: '用 AI＋知識庫＋MCP 處理萬行源碼查詢、規格書逆向、大型重構與 Context Engineering。' },
    { id: 'lv5', code: '05', tag: '結業', name: '選定我的第一個情境', meta: '對象：全員 · 現場課最後 10 分鐘', lead: '帶走 8 週導入建議、課後資源與現場實作的個人落地行動清單。' }
  ];

  var COURSES = [
    { stage: 'lv1', num: '01', id: 'notebooklm-basics.html', href: 'notebooklm-basics.html', roles: ['sales', 'slides', 'dev'], title: 'NotebookLM 入門｜基礎操作與介面', desc: '手把手 6 段：建筆記本、加來源、提問查證、一鍵產出、資料安全；附練習包下載。', time: '約 60 分（課前自學） · 全員', badge: '必學起點' },
    { stage: 'lv1', num: '02', id: 'card.html', href: 'card.html', roles: ['sales', 'slides', 'dev'], title: '上手步驟卡｜一頁式速查', desc: '5 步驟、提示詞公式與注意事項，可列印存成 PDF。', time: '約 5 分 · 全員', badge: '' },
    { stage: 'lv2', num: '03', id: 'notebooklm-ai-training.html', href: 'notebooklm-ai-training.html', roles: ['sales', 'slides', 'duo'], title: 'NotebookLM 業務助理｜5 大業務情境實戰', desc: '會議紀錄、競品研究、產品知識庫、提案簡報、財報解讀。', time: '約 30 分 · 業務同仁', badge: '▶ 人偶導讀' },
    { stage: 'lv2', num: '04', id: 'practice.html', href: 'practice.html', roles: ['sales'], title: '實作練習包｜範例資料與提示詞', desc: '5 情境虛構範例＋提示詞＋完成標準＋參考輸出，一鍵複製直接練習。', time: '每題 10 分 · 業務同仁', badge: '' },
    { stage: 'lv2', num: '05', id: 'quiz.html', href: 'quiz.html', roles: ['sales'], title: '情境題暖身測驗｜10 題', desc: '找錯、判斷、情境應用，交卷後逐題解析並附複習連結。', time: '約 10 分 · 全員', badge: '' },
    { stage: 'lv2', num: '06', id: 'ai-presentation-workflow.html', href: 'ai-presentation-workflow.html', roles: ['slides'], title: 'AI 簡報工作流｜從資料到決策簡報', desc: '先確認資料安全，再用 AI 整理有出處的大綱、寫成簡報故事（Gemini），最後套公司範本。', time: '約 60 分（自學） · 簡報製作', badge: '' },
    { stage: 'lv3', num: '07', id: 'copilot-desktop-basics.html', href: 'copilot-desktop-basics.html', roles: ['dev', 'tools'], title: 'Copilot 桌面版入門｜會動手的 AI 助理', desc: '專案、工作階段、3 種模式；用五年演進規劃與知識庫建置兩案例，學會先規劃再動工。', time: '約 60 分 · 規劃／文件', badge: '' },
    { stage: 'lv3', num: '08', id: 'copilot-customize.html', href: 'copilot-customize.html', roles: ['dev', 'tools'], title: 'Copilot Customize 工具箱｜幫 Copilot 裝工具', desc: '分清 Instructions、Prompt、Agent、Skill、MCP、Hook、Plugin 7 種工具，並親手做第一個 Skill。', time: '約 50 分 · 全員進階', badge: 'NEW' },
    { stage: 'lv3', num: '09', id: 'duo-narrated-deck.html', href: 'duo-narrated-deck.html', roles: ['slides', 'tools', 'duo'], title: '人偶導讀簡報｜讓教材自己講', desc: '用 duo-narrated-deck Skill 替教材加上小貓問、機器人答語音導讀，3 道審核關卡與完整下載。', time: '約 45 分 · 教材製作', badge: '▶ 人偶導讀' },
    { stage: 'lv3', num: '10', id: 'agent-parallel-workflow.html', href: 'agent-parallel-workflow.html', roles: ['tools'], title: 'AI 分身平行作業｜一次交辦一批工作', desc: '用 /plan 先規劃、/fleet 讓多個 AI 分身同時處理 8 張練習客訴單，附 12 則可複製提示詞。', time: '約 60 分 · 批次處理', badge: '' },
    { stage: 'lv3', num: '11', id: 'report-styles.html', href: 'report-styles.html', roles: ['slides', 'tools', 'duo'], title: '工作報告風格包｜內容像顧問、外觀有設計', desc: '用 report-styles Skill 先寫有結論的故事線，從 8 種設計風格挑一套，跑完 4 道交付檢查。', time: '約 60 分 · 月報／提案', badge: '▶ 人偶導讀' },
    { stage: 'lv3', num: '12', id: 'multi-agent-collab.html', href: 'multi-agent-collab.html', roles: ['dev', 'tools'], title: '多 Agent 協作模式｜工作儀表板的前導課', desc: '三層分工（總管理者、組長、執行 agent）、派工單、3 種回報時機與 Scrum 看板實務管理。', time: '約 54 分 · 多 Agent 導入', badge: '' },
    { stage: 'lv3', num: '13', id: 'ai-team-dashboard.html', href: 'ai-team-dashboard.html', roles: ['dev', 'tools'], title: 'AI 團隊協作與工作儀表板｜架構與技術', desc: '拆解 Scrum 工作看板：CLI 寫 MongoDB、FastAPI SSE 即時推送、燃盡圖計算、部署與安全。', time: '約 70 分 · 資訊人員', badge: '' },
    { stage: 'lv3', num: '14', id: 'ai-secretary.html', href: 'ai-secretary.html', roles: ['tools'], title: 'AI 個人秘書｜幫您接住每一件工作', desc: '自動將信件與 Teams 通知轉成會議、協辦、其它工作卡，可自做或派給 AI，成果每日自動彙整。', time: '約 65 分 · 科長、處長', badge: '' },
    { stage: 'lv3', num: '15', id: 'scrum-basics.html', href: 'scrum-basics.html', roles: ['sales', 'tools'], title: 'Scrum 入門｜一週一個衝刺', desc: '用業務日常看懂 Sprint、三角色、三清單、四會議與燃盡圖，週一定目標、週五看成果。', time: '約 45 分 · 全員', badge: '' },
    { stage: 'lv3', num: '16', id: 'scrum-board-simulator.html', href: 'scrum-board-simulator.html', roles: ['tools'], title: 'Scrum 看板操作模擬｜動手點點看', desc: '照真看板 9 大區塊實際點按與拖曳，全假資料免安裝，不影響正式看板。', time: '互動練習 · 免安裝 · 全員', badge: '互動模擬' },
    { stage: 'lv4', num: '17', id: 'mobile-order-kb.html', href: 'mobile-order-kb.html', roles: ['dev', 'duo'], title: '知識庫分享｜行動訂單業務知識庫', desc: '11,000 行源碼到 30 秒找到答案：AI + MongoDB + MCP 實例。', time: '約 20 分 · 開發／系統分析', badge: '▶ 人偶導讀' },
    { stage: 'lv4', num: '18', id: 'kb-project-analysis.html', href: 'kb-project-analysis.html', roles: ['dev', 'slides'], title: '知識庫應用｜專案分析：以專利分析為例', desc: '文獻進知識庫，AI 寫規劃書與示範報告再交專家審查，含 6 階段分工與 4 則提示詞。', time: '約 40 分 · 規劃／分析', badge: '' },
    { stage: 'lv4', num: '19', id: 'page-spec-reengineering.html', href: 'page-spec-reengineering.html', roles: ['dev'], title: '網頁功能 Reengineering｜知識庫產出規格書', desc: '七大準則、6 步流程、規則盤點與寫作規範，附信用查核完整範例與 7 則提示詞。', time: '約 60 分 · 開發／系統分析', badge: '' },
    { stage: 'lv4', num: '20', id: 'large-refactor.html', href: 'large-refactor.html', roles: ['dev'], title: '大型專案重構｜用 Superpowers 讓 AI 照 SOP 做事', desc: '7 站流水線、先紅後綠、沒證據不說完成；結合 Doxygen 靜態分析舊程式與 9 則提示詞。', time: '約 75 分 · 開發／系統分析', badge: '' },
    { stage: 'lv4', num: '21', id: 'context-engineering.html', href: 'context-engineering.html', roles: ['dev'], title: 'Context Engineering｜給 AI 剛好需要的材料', desc: '9 章學會整理上下文，從 C++ 轉 Java 實例到 LLM Wiki、GraphRAG 的分工比較。', time: '約 45 分 · 開發／系統分析', badge: '' },
    { stage: 'lv5', num: '22', id: 'wrapup.html', href: 'wrapup.html', roles: ['sales', 'slides', 'dev', 'tools'], title: '課後總結｜我的第一個情境', desc: '8 週導入建議、課後資源與滿意度問卷。', time: '約 10 分 · 全員', badge: '結業必看' }
  ];

  function detectCurrentStyle() {
    var p = (location.pathname || '').toLowerCase();
    if (p.endsWith('index-classic.html')) return 'classic';
    if (p.endsWith('portal-gonna.html')) return 'gonna';
    if (p.endsWith('portal-eelin.html')) return 'eelin';
    return 'lcs';
  }

  function styleToPage(id) {
    for (var i = 0; i < STYLES.length; i++) {
      if (STYLES[i].id === id) return STYLES[i].page;
    }
    return 'index.html';
  }

  function loadDone() {
    try {
      var raw = JSON.parse(localStorage.getItem(DONE_KEY) || '[]');
      return new Set(Array.isArray(raw) ? raw : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveDone(set) {
    try { localStorage.setItem(DONE_KEY, JSON.stringify(Array.from(set))); } catch (_) {}
  }

  function buildSelect(currentId) {
    var sel = document.createElement('select');
    sel.id = 'portal-style-select';
    sel.setAttribute('aria-label', '切換入口網頁風格');
    STYLES.forEach(function (st) {
      var opt = document.createElement('option');
      opt.value = st.id;
      opt.textContent = st.label;
      if (st.id === currentId) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', function () {
      var next = sel.value;
      try { localStorage.setItem(STYLE_KEY, next); } catch (_) {}
      var target = styleToPage(next);
      if (next !== currentId) {
        location.href = target;
      }
    });
    return sel;
  }

  function mountSwitcher(container) {
    var currentId = detectCurrentStyle();
    try { localStorage.setItem(STYLE_KEY, currentId); } catch (_) {}
    var sel = buildSelect(currentId);
    if (container) {
      container.innerHTML = '';
      container.appendChild(sel);
      return sel;
    }
    var nav = document.querySelector('nav.top');
    if (nav && !nav.querySelector('.style-picker')) {
      var wrap = document.createElement('div');
      wrap.className = 'style-picker';
      wrap.appendChild(sel);
      var cta = nav.querySelector('.cta');
      if (cta) cta.before(wrap);
      else nav.appendChild(wrap);
    }
    return sel;
  }

  window.PORTAL_DATA = {
    STYLE_KEY: STYLE_KEY,
    STYLES: STYLES,
    ROLES: ROLES,
    STAGES: STAGES,
    COURSES: COURSES,
    loadDone: loadDone,
    saveDone: saveDone,
    detectCurrentStyle: detectCurrentStyle,
    mountSwitcher: mountSwitcher
  };

  if (/index-classic\.html$/i.test(location.pathname)) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { mountSwitcher(); });
    } else {
      mountSwitcher();
    }
  }
})();
