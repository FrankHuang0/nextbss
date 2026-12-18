/* AI 業務助理課程入口：多風格下拉切換（含原有網頁＋雙視覺＋report-styles 1～8）、角色篩選、搜尋與學習進度 */
(function () {
  const STYLE_KEY = 'nextbss-portal-style';
  const DONE_KEY = 'nextbss-done-lessons';
  const STYLE_ITEMS = [
    { id: 'classic', label: '原有風格' },
    { id: 'magazine', label: '溫潤雜誌風' },
    { id: 'tech', label: '深色科技風' },
    { id: 'rs-01-editorial', label: '① 財經報紙風' },
    { id: 'rs-02-swiss', label: '② 瑞士網格風' },
    { id: 'rs-03-bento', label: '③ 便當盒儀表板' },
    { id: 'rs-04-command', label: '④ 深色戰情室' },
    { id: 'rs-05-sticker', label: '⑤ 活潑貼紙風' },
    { id: 'rs-06-corporate', label: '⑥ 企業藍白' },
    { id: 'rs-07-notebook', label: '⑦ 筆記本速查表' },
    { id: 'rs-08-sketch', label: '⑧ 手繪架構圖' }
  ];
  const VALID_STYLES = STYLE_ITEMS.map(function (it) { return it.id; });
  const IS_CLASSIC_PAGE = /index-classic\.html$/i.test(location.pathname);

  const ROLE_META = {
    all: { label: '全部課程', desc: '依第 1～4 級與結業循序瀏覽，或點上方角色快速篩選。' },
    sales: { label: '業務同仁路線', desc: '1 入門（課前自學約 1 小時）→ 2 應用 → 結業（現場課約 2 小時）。' },
    slides: { label: '做簡報與報告路線', desc: '1 入門 → 2 應用（含 AI 簡報工作流）→ 工作報告風格包與人偶導讀。' },
    tools: { label: 'AI 工具與團隊協作', desc: 'Copilot 桌面版、Customize 工具箱、平行分身、多 Agent 與 Scrum 看板。' },
    dev: { label: '開發／系統分析路線', desc: '1 入門 → Copilot 桌面版入門 → 4 專題（知識庫、規格逆向、大型重構，約 6 小時自學）。' },
    duo: { label: '人偶導讀課程', desc: '點進去按 ▶，小貓問、機器人答，用聽的就能跟著學完。' }
  };

  function getSavedStyle() {
    if (IS_CLASSIC_PAGE) return 'classic';
    try {
      const qs = new URLSearchParams(location.search).get('style');
      if (VALID_STYLES.includes(qs)) return qs;
      const s = localStorage.getItem(STYLE_KEY);
      if (VALID_STYLES.includes(s)) return s;
    } catch (_) {}
    return 'magazine';
  }

  function applyStyle(style, clearQuery) {
    if (!VALID_STYLES.includes(style)) style = 'magazine';
    try { localStorage.setItem(STYLE_KEY, style); } catch (_) {}

    if (style === 'classic' && !IS_CLASSIC_PAGE) {
      location.href = 'index-classic.html';
      return;
    }
    if (style !== 'classic' && IS_CLASSIC_PAGE) {
      location.href = 'index.html';
      return;
    }

    if (!IS_CLASSIC_PAGE) {
      document.documentElement.dataset.portalStyle = style;
    }
    const sel = document.getElementById('portal-style-select');
    if (sel && sel.value !== style) sel.value = style;
    if (clearQuery) {
      try {
        const url = new URL(location.href);
        if (url.searchParams.has('style')) {
          url.searchParams.delete('style');
          history.replaceState(null, '', url.pathname + url.search + url.hash);
        }
      } catch (_) {}
    }
  }

  function loadDone() {
    try {
      const raw = JSON.parse(localStorage.getItem(DONE_KEY) || '[]');
      return new Set(Array.isArray(raw) ? raw : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveDone(set) {
    try { localStorage.setItem(DONE_KEY, JSON.stringify(Array.from(set))); } catch (_) {}
  }

  function mountNavSwitcher() {
    const nav = document.querySelector('nav.top');
    if (!nav || nav.querySelector('.style-picker')) return;
    const wrap = document.createElement('div');
    wrap.className = 'style-picker';
    const select = document.createElement('select');
    select.id = 'portal-style-select';
    select.setAttribute('aria-label', '切換入口網頁視覺風格');

    STYLE_ITEMS.forEach(function (item) {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = item.label;
      select.appendChild(opt);
    });

    select.addEventListener('change', function () {
      applyStyle(select.value, true);
    });

    wrap.appendChild(select);
    const cta = nav.querySelector('.cta');
    if (cta) cta.before(wrap);
    else nav.appendChild(wrap);
  }

  function init() {
    mountNavSwitcher();
    applyStyle(getSavedStyle(), false);
    if (IS_CLASSIC_PAGE) return;

    // 學習進度（已讀打勾）
    const doneSet = loadDone();
    const cards = Array.from(document.querySelectorAll('.course-card[data-lesson]'));
    const totalLessons = cards.length;
    const progressNum = document.getElementById('progress-num');
    const progressFill = document.getElementById('progress-fill');

    function syncProgress() {
      const count = cards.filter(function (c) { return doneSet.has(c.dataset.lesson); }).length;
      if (progressNum) progressNum.textContent = count + ' / ' + totalLessons + ' 堂';
      if (progressFill) progressFill.style.transform = 'scaleX(' + (totalLessons ? (count / totalLessons).toFixed(4) : 0) + ')';
      cards.forEach(function (card) {
        const isDone = doneSet.has(card.dataset.lesson);
        card.classList.toggle('is-done', isDone);
        const btn = card.querySelector('.done-btn');
        if (btn) {
          btn.setAttribute('aria-pressed', String(isDone));
          btn.textContent = isDone ? '✓ 已完成' : '標記完成';
        }
      });
    }

    cards.forEach(function (card) {
      const btn = card.querySelector('.done-btn');
      if (!btn) return;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        const id = card.dataset.lesson;
        if (doneSet.has(id)) doneSet.delete(id);
        else doneSet.add(id);
        saveDone(doneSet);
        syncProgress();
      });
    });
    syncProgress();

    // 角色篩選 + 關鍵字搜尋
    let activeRole = 'all';
    const roleBtns = Array.from(document.querySelectorAll('[data-role-filter]'));
    const searchInput = document.getElementById('course-search');
    const roleSummaryText = document.getElementById('role-summary-text');
    const roleCount = document.getElementById('role-count');
    const emptyState = document.getElementById('empty-state');
    const resetBtn = document.getElementById('reset-filters');
    const stages = Array.from(document.querySelectorAll('section.stage[data-filterable]'));

    function applyFilters() {
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      let visibleTotal = 0;

      stages.forEach(function (sec) {
        const secCards = Array.from(sec.querySelectorAll('.course-card'));
        let secVisible = 0;
        secCards.forEach(function (card) {
          const roles = (card.dataset.roles || '').split(/\s+/).filter(Boolean);
          const roleOk = activeRole === 'all' || roles.includes(activeRole);
          const textOk = !q || card.textContent.toLowerCase().includes(q);
          const show = roleOk && textOk;
          card.hidden = !show;
          if (show) secVisible += 1;
        });
        sec.hidden = secVisible === 0;
        visibleTotal += secVisible;
      });

      const meta = ROLE_META[activeRole] || ROLE_META.all;
      if (roleSummaryText) {
        roleSummaryText.innerHTML = '<b>' + meta.label + '</b>：' + meta.desc;
      }
      if (roleCount) {
        roleCount.textContent = '顯示 ' + visibleTotal + ' / ' + totalLessons + ' 堂課程';
      }
      if (emptyState) {
        emptyState.hidden = visibleTotal > 0;
      }
    }

    roleBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeRole = btn.dataset.roleFilter;
        roleBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        applyFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', applyFilters);
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        activeRole = 'all';
        if (searchInput) searchInput.value = '';
        roleBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.dataset.roleFilter === 'all'));
        });
        applyFilters();
      });
    }

    applyFilters();
  }

  // 在 DOM 載入前先套用儲存的風格，避免閃爍
  applyStyle(getSavedStyle());
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
