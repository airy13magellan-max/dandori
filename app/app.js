/* dandori v4 — n8n × PPT 風ビジュアルフロー・エディタ */
(function () {
  "use strict";

  const CATALOG = window.DANDORI_CATALOG;
  const EX = window.DandoriExporter;

  const STORAGE_KEY = "dandori_app_state_v4";
  const THEME_KEY = "dandori_theme_v2";
  const LAYOUT_KEY = "dandori_layout_v4";
  const ICON_BASE = window.DANDORI_ICON_BASE || "../assets/icons/";

  const KIND_ICONS = {
    trigger: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg>',
    input: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    ai: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="M2 12h3"/><path d="M19 12h3"/></svg>',
    branch: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>',
    output: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
  };

  /* ブロックをタップした際にワンタップで選べる詳細プリセット */
  const KIND_PRESETS = {
    trigger: [
      { label: "手で始める", name: "手で始める", prompt: "作業を始めたいときに手動で開始する。" },
      { label: "毎朝9時", name: "毎朝始める", prompt: "毎朝、仕事を始める前に始める（決まった時刻に動かすときは本格版の案内に沿って設定する）。" },
      { label: "会議のあと", name: "会議のあとに始める", prompt: "会議が終わったら始める。" },
      { label: "問い合わせ受信", name: "問い合わせが溜まったら", prompt: "問い合わせが溜まったときに始める。" },
    ],
    input: [
      { label: "メールを貼る", name: "メールを貼ってもらう", prompt: "問い合わせメールの本文を1通以上、まとめて貼ってもらう。" },
      { label: "議事録を貼る", name: "議事録を受け取る", prompt: "議事録か会議メモを貼ってもらう。" },
      { label: "ネタメモを貼る", name: "ネタのメモを受け取る", prompt: "自分で体験した話や数字のメモを貼ってもらう。" },
      { label: "文章を貼る", name: "材料を受け取る", prompt: "対象の文章やメモを貼ってもらう。" },
    ],
    ai: [
      { label: "分類＋緊急度", name: "種類と緊急度を付ける", prompt: "各メールを「見積」「不具合」「その他」に分け、緊急度を高・中・低で付ける。理由を1行添える。" },
      { label: "返信の下書き", name: "返信の下書きを作る", prompt: "丁寧な敬語で返信の下書きを作る。約束できない日付や金額は書かない。送信はしない。" },
      { label: "決定と宿題抽出", name: "決定と宿題を抜き出す", prompt: "決まったこと、宿題（担当者・期限）、まだ決まっていないことに分けて抜き出す。期限が無いものは「未定」と書く。" },
      { label: "5行で要約", name: "要点を5行でまとめる", prompt: "参加していない人向けに、要点を5行以内で分かりやすくまとめる。" },
      { label: "SNS 3案作成", name: "X の投稿を3案作る", prompt: "140字以内で3案。1案目は結論から、2案目は数字から、3案目は問いかけから始める。" },
    ],
    branch: [
      { label: "緊急度「高」で分岐", name: "緊急度で分ける", prompt: "緊急度が「高」のものは次の手順で返信の下書きを作る。それ以外は一覧に入れるだけ。" },
      { label: "金額・重要度で分岐", name: "条件で分ける", prompt: "条件に当てはまるものだけ詳しい対応案を作り、それ以外は一覧にまとめる。" },
    ],
    output: [
      { label: "一覧表で出す", name: "一覧の表にする", prompt: "件名・種類・緊急度・理由・対応案の表で出す。" },
      { label: "表＋5行まとめ", name: "表とまとめを出す", prompt: "宿題の表（内容・担当・期限）と、5行のまとめを出す。" },
      { label: "下書きを並べる", name: "案を並べて出す", prompt: "作った下書きを見出しつきで並べる。送信・投稿はしない。" },
    ],
  };

  const TEMPLATE_SHORT_LABELS = {
    "inquiry-triage": "メール仕分け",
    "minutes-to-tasks": "議事録→タスク",
    "one-source-three-posts": "SNS 3本作成",
    "morning-brief": "朝のまとめ（アプリ）",
  };

  const GUIDE_KINDS = [
    { id: "trigger", label: "起動", role: "始める合図", sample: "例：手動 / 毎朝9時" },
    { id: "input", label: "受け取る", role: "材料を読む", sample: "例：メール・メモ・Gmail" },
    { id: "ai", label: "AIで処理", role: "分類・要約・下書き", sample: "例：緊急度判定＋返信案" },
    { id: "branch", label: "分ける", role: "条件で分岐", sample: "例：急ぎだけ手順5へ" },
    { id: "output", label: "出力", role: "表や投稿案を出す", sample: "例：一覧表・Slack確認投稿" },
  ];

  const SLIDES = [
    { id: "flow", kicker: "1 / 4", title: "ブロックを矢印でつなぐだけ。", sub: "左パレットや ＋ から追加" },
    { id: "kinds", kicker: "2 / 4", title: "操作は5アイコン。", sub: "タップして役割を確認" },
    { id: "apps", kicker: "3 / 4", title: `${CATALOG.apps.length}アプリ（SNS 含む）も1タップ追加。`, sub: "ブロックを押すと詳細を選べる" },
    { id: "handover", kicker: "4 / 4", title: "試運転して Claude へ。", sub: "チャット／スキル／試運転", showTryBtn: true },
  ];

  const APP_SEARCH_ALIASES = {
    X: "twitter ツイッター エックス ポスト sns",
    Instagram: "インスタ インスタグラム ig sns",
    Threads: "スレッズ meta sns",
    YouTube: "ユーチューブ 動画 チャンネル sns",
    TikTok: "ティックトック ショート動画 sns",
    Facebook: "フェイスブック fb meta sns",
    note: "ノート 記事 ブログ 下書き sns",
    LINE公式アカウント: "ライン line 公式 sns",
    Gmail: "メール グーグル",
    Slack: "スラック チャット",
    Discord: "ディスコード チャット",
  };

  const PALETTE_CAT_FILTERS = [
    { id: "all", label: "すべて" },
    { id: "SNS", label: "SNS" },
    { id: "Google", label: "Google" },
    { id: "メール・会議・チャット", label: "チャット" },
    { id: "other", label: "ほか" },
  ];

  const BLANK_STEPS = [
    { kind: "trigger", name: "手で始める", app: "", prompt: "作業を始めたいときに開始する。" },
    { kind: "input", name: "材料を受け取る", app: "", prompt: "対象となる文章やメモを貼ってもらう。" },
    { kind: "ai", name: "要点を整理する", app: "", prompt: "内容を分かりやすく整理し、3つのポイントにまとめる。" },
    { kind: "output", name: "結果を出す", app: "", prompt: "箇条書きと見出しで返す。" },
  ];

  let uidCounter = 1;
  function nextId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${uidCounter++}`;
  }
  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function makeWorkflowFromTemplate(tmpl, customName) {
    return {
      id: nextId("wf"),
      templateId: tmpl ? tmpl.id : "blank",
      name: customName || (tmpl ? tmpl.name : "新しいワークフロー"),
      skillName: tmpl ? tmpl.skillName : "my-workflow",
      steps: clone(tmpl ? tmpl.steps : BLANK_STEPS).map((s) => ({
        id: nextId("st"),
        kind: s.kind || "ai",
        name: s.name || "",
        app: s.app || "",
        prompt: s.prompt || "",
      })),
    };
  }

  function createInitialState() {
    const first = makeWorkflowFromTemplate(CATALOG.templates[0]);
    return {
      activeId: first.id,
      workflows: [first],
      activeOutputTab: "chat",
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.workflows) && parsed.workflows.length > 0) {
          return parsed;
        }
      }
    } catch (_) {}
    return createInitialState();
  }

  function loadLayout() {
    if (window.innerWidth <= 960) return "vertical";
    try {
      const saved = localStorage.getItem(LAYOUT_KEY);
      if (saved === "vertical" || saved === "horizontal") return saved;
    } catch (_) {}
    return "horizontal";
  }

  let state = loadState();
  let layoutMode = loadLayout();
  let selectedStepId = null; // 初期は閉じてフロー全体を一望させる
  let exportOpen = false;
  let pickerContext = { mode: "insert", insertIndex: null, stepId: null };
  let paletteCategory = "all";
  let newModalChoice = "blank";
  let slideIndex = 0;
  let guideSelectedKind = "ai";
  let lastModalTrigger = null;
  let undoStack = [];
  let redoStack = [];
  let dragPayload = null;
  let execStates = {}; // stepId -> "running" | "done"
  let execTimers = [];
  let toastTimer = null;

  const els = {
    wfNameInput: document.getElementById("wf-name-input"),
    wfSwitcher: document.getElementById("wf-switcher"),
    btnUndo: document.getElementById("btn-undo"),
    btnRedo: document.getElementById("btn-redo"),
    btnNew: document.getElementById("btn-new"),
    btnOpenExport: document.getElementById("btn-open-export"),
    btnMore: document.getElementById("btn-more"),
    moreMenu: document.getElementById("more-menu"),
    paletteSidebar: document.getElementById("palette-sidebar"),
    ptabOps: document.getElementById("ptab-ops"),
    ptabApps: document.getElementById("ptab-apps"),
    paletteOpsPane: document.getElementById("palette-ops-pane"),
    paletteAppsPane: document.getElementById("palette-apps-pane"),
    paletteOpsGrid: document.getElementById("palette-ops-grid"),
    paletteAppSearch: document.getElementById("palette-app-search"),
    paletteCatChips: document.getElementById("palette-cat-chips"),
    paletteAppsGrid: document.getElementById("palette-apps-grid"),
    btnClosePalette: document.getElementById("btn-close-palette"),
    templateChips: document.getElementById("template-chips"),
    statusPill: document.getElementById("status-pill"),
    btnGuideMini: document.getElementById("btn-guide-mini"),
    issuesBanner: document.getElementById("issues-banner"),
    flowBoard: document.getElementById("flow-board"),
    btnMobileAdd: document.getElementById("btn-mobile-add"),
    btnTestFlow: document.getElementById("btn-test-flow"),
    btnLayoutH: document.getElementById("btn-layout-h"),
    btnLayoutV: document.getElementById("btn-layout-v"),
    inspectorDrawer: document.getElementById("inspector-drawer"),
    inspectorBadge: document.getElementById("inspector-badge"),
    inspectorKicker: document.getElementById("inspector-kicker"),
    inspectorHeading: document.getElementById("inspector-heading"),
    inspectorBody: document.getElementById("inspector-body"),
    inspectorFooter: document.getElementById("inspector-footer"),
    btnCloseInspector: document.getElementById("btn-close-inspector"),
    exportDrawer: document.getElementById("export-drawer"),
    btnCloseExport: document.getElementById("btn-close-export"),
    btnCopyPrimary: document.getElementById("btn-copy-primary"),
    tabChat: document.getElementById("tab-chat"),
    tabSkill: document.getElementById("tab-skill"),
    tabRun: document.getElementById("tab-run"),
    panelChat: document.getElementById("panel-chat"),
    panelSkill: document.getElementById("panel-skill"),
    panelRun: document.getElementById("panel-run"),
    chatOutput: document.getElementById("chat-output"),
    skillOutput: document.getElementById("skill-output"),
    scheduleOutput: document.getElementById("schedule-output"),
    skillNameInput: document.getElementById("skill-name-input"),
    skillPathHint: document.getElementById("skill-path-hint"),
    btnCopyChat: document.getElementById("btn-copy-chat"),
    btnCopySkill: document.getElementById("btn-copy-skill"),
    btnDownloadSkill: document.getElementById("btn-download-skill"),
    btnCopySchedule: document.getElementById("btn-copy-schedule"),
    runEnvNote: document.getElementById("run-env-note"),
    runMaterial: document.getElementById("run-material"),
    btnFillSample: document.getElementById("btn-fill-sample"),
    btnRunNow: document.getElementById("btn-run-now"),
    btnCopyWithMaterial: document.getElementById("btn-copy-with-material"),
    runResult: document.getElementById("run-result"),
    modalPicker: document.getElementById("modal-picker"),
    modalPickerTitle: document.getElementById("modal-picker-title"),
    pickerSearchInput: document.getElementById("picker-search-input"),
    pickerContent: document.getElementById("picker-content"),
    modalNew: document.getElementById("modal-new"),
    newWfName: document.getElementById("new-wf-name"),
    templateGrid: document.getElementById("template-grid"),
    btnConfirmNew: document.getElementById("btn-confirm-new"),
    modalImport: document.getElementById("modal-import"),
    importFileInput: document.getElementById("import-file-input"),
    importTextarea: document.getElementById("import-textarea"),
    importError: document.getElementById("import-error"),
    btnConfirmImport: document.getElementById("btn-confirm-import"),
    modalGuide: document.getElementById("modal-guide"),
    slideStage: document.getElementById("slide-stage"),
    slideDots: document.getElementById("slide-dots"),
    btnSlidePrev: document.getElementById("btn-slide-prev"),
    btnSlideNext: document.getElementById("btn-slide-next"),
    btnSlideTry: document.getElementById("btn-slide-try"),
    toast: document.getElementById("toast"),
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function currentWorkflow() {
    let wf = state.workflows.find((w) => w.id === state.activeId);
    if (!wf) {
      wf = state.workflows[0];
      state.activeId = wf.id;
    }
    return wf;
  }

  function pushUndo() {
    undoStack.push(clone(state));
    if (undoStack.length > 50) undoStack.shift();
    redoStack = [];
    updateHistoryButtons();
  }

  function doUndo() {
    if (undoStack.length === 0) {
      showToast("これ以上戻せる操作はありません");
      return;
    }
    redoStack.push(clone(state));
    state = undoStack.pop();
    selectedStepId = null;
    saveState();
    renderAll();
    showToast("元に戻しました");
  }

  function doRedo() {
    if (redoStack.length === 0) {
      showToast("やり直せる操作はありません");
      return;
    }
    undoStack.push(clone(state));
    state = redoStack.pop();
    selectedStepId = null;
    saveState();
    renderAll();
    showToast("やり直しました");
  }

  function updateHistoryButtons() {
    els.btnUndo.classList.toggle("btn-muted-state", undoStack.length === 0);
    els.btnRedo.classList.toggle("btn-muted-state", redoStack.length === 0);
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("is-visible"), 2200);
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") {
      document.documentElement.setAttribute("data-theme", saved);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.setAttribute("data-theme", "light");
    }
  }

  function toggleTheme() {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (_) {}
    showToast(next === "dark" ? "ダーク表示にしました" : "ライト表示にしました");
  }

  function getAppIconSrc(appName) {
    const info = CATALOG.apps.find((a) => a.name === appName);
    if (!info) return "";
    if (window.DANDORI_INLINE_ICONS && window.DANDORI_INLINE_ICONS[info.icon]) {
      return window.DANDORI_INLINE_ICONS[info.icon];
    }
    return ICON_BASE + info.icon;
  }

  function getAppExample(app, isRead) {
    const raw = (isRead ? app.readExample : app.writeExample || app.readExample).split("\n")[0] || "";
    const idx = raw.indexOf("：");
    return {
      name: idx > 0 ? raw.slice(0, idx) : `${app.name}${isRead ? "を読む" : "へ出力"}`,
      prompt: idx > 0 ? raw.slice(idx + 1) : "",
    };
  }

  /* =========================
     左アイコンパレット描画
     ========================= */
  function renderPaletteOps() {
    const list = Object.values(EX.KIND_INFO);
    els.paletteOpsGrid.innerHTML = list
      .map(
        (k) => `
        <button type="button" class="palette-op-btn" draggable="true" data-palette-kind="${k.id}">
          <span class="palette-op-icon" style="background: var(--kind-${k.id});">${KIND_ICONS[k.id]}</span>
          <span>
            <span class="palette-op-name">${k.label}</span>
            <span class="palette-op-sub">${k.hint}</span>
          </span>
        </button>
      `
      )
      .join("");
  }

  function matchesAppQuery(app, q) {
    if (!q) return true;
    const alias = APP_SEARCH_ALIASES[app.name] || "";
    return (
      app.name.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q) ||
      alias.toLowerCase().includes(q)
    );
  }

  function matchesPaletteCategory(app, catId) {
    if (!catId || catId === "all") return true;
    if (catId === "other") {
      return !["SNS", "Google", "メール・会議・チャット"].includes(app.category);
    }
    return app.category === catId;
  }

  function renderPaletteCatChips() {
    if (!els.paletteCatChips) return;
    els.paletteCatChips.innerHTML = PALETTE_CAT_FILTERS.map(
      (c) => `
      <button type="button" class="palette-cat-chip" data-palette-cat="${escapeHtml(c.id)}" aria-pressed="${
        paletteCategory === c.id ? "true" : "false"
      }">${escapeHtml(c.label)}</button>
    `
    ).join("");
  }

  function renderPaletteApps(query) {
    const q = String(query || "").trim().toLowerCase();
    const list = CATALOG.apps.filter(
      (a) => matchesAppQuery(a, q) && (q ? true : matchesPaletteCategory(a, paletteCategory))
    );
    if (list.length === 0) {
      els.paletteAppsGrid.innerHTML = `<p class="muted-note" style="grid-column: 1 / -1;">該当なし</p>`;
      return;
    }

    const groups = [];
    const seen = new Map();
    for (const app of list) {
      if (!seen.has(app.category)) {
        const g = { category: app.category, items: [] };
        seen.set(app.category, g);
        groups.push(g);
      }
      seen.get(app.category).items.push(app);
    }

    const showHeadings = groups.length > 1;
    els.paletteAppsGrid.innerHTML = groups
      .map(
        (g) =>
          (showHeadings ? `<p class="palette-group-title">${escapeHtml(g.category)}</p>` : "") +
          g.items
            .map(
              (a) => `
            <button type="button" class="palette-app-tile" draggable="true" data-palette-app="${escapeHtml(a.name)}" title="${escapeHtml(
                a.name
              )} を追加">
              <img src="${getAppIconSrc(a.name)}" alt="">
              <span class="palette-app-label">${escapeHtml(a.name)}</span>
            </button>
          `
            )
            .join("")
      )
      .join("");
  }

  /* =========================
     上部ひな形チップ・ステータス
     ========================= */
  function renderTopbar() {
    const wf = currentWorkflow();
    if (document.activeElement !== els.wfNameInput) {
      els.wfNameInput.value = wf.name;
    }
    els.wfSwitcher.innerHTML = state.workflows
      .map(
        (w) =>
          `<option value="${escapeHtml(w.id)}" ${w.id === state.activeId ? "selected" : ""}>${escapeHtml(
            w.name || "無題"
          )}</option>`
      )
      .join("");

    els.templateChips.innerHTML = CATALOG.templates
      .map(
        (t) => `
        <button type="button" class="tmpl-chip" data-quick-tmpl="${escapeHtml(t.id)}" aria-pressed="${
          wf.templateId === t.id ? "true" : "false"
        }">${escapeHtml(TEMPLATE_SHORT_LABELS[t.id] || t.name)}</button>
      `
      )
      .join("");

    const issues = EX.validateWorkflow(wf, CATALOG.apps);
    const errCount = issues.filter((i) => i.level === "error").length;
    const warnCount = issues.filter((i) => i.level === "warn").length;

    els.statusPill.className = "status-pill " + (errCount > 0 ? "is-error" : warnCount > 0 ? "is-warn" : "is-ok");
    els.statusPill.textContent =
      errCount > 0
        ? `要修正 ${errCount}件`
        : warnCount > 0
        ? `確認 ${warnCount}件`
        : `手順 ${wf.steps.length} / OK`;

    if (errCount > 0 || warnCount > 0) {
      els.issuesBanner.hidden = false;
      els.issuesBanner.classList.toggle("has-error", errCount > 0);
      els.issuesBanner.textContent = issues.filter((i) => i.level !== "info").map((i) => i.message).join(" / ");
    } else {
      els.issuesBanner.hidden = true;
    }
  }

  /* =========================
     中央：n8n × PPT フロー図描画
     ========================= */
  function arrowSvgMarkup(isVertical) {
    if (isVertical) {
      return `
        <svg class="arrow-svg" width="24" height="58" viewBox="0 0 24 58" fill="none" aria-hidden="true">
          <path d="M12 2V50" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M6 44L12 53L18 44" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
    }
    return `
      <svg class="arrow-svg" width="72" height="24" viewBox="0 0 72 24" fill="none" aria-hidden="true">
        <path d="M2 12H64" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M58 6L67 12L58 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
  }

  function renderFlowBoard() {
    const wf = currentWorkflow();
    const effectiveLayout = window.innerWidth <= 960 ? "vertical" : layoutMode;
    const isVertical = effectiveLayout === "vertical";
    els.flowBoard.setAttribute("data-layout", effectiveLayout);
    els.btnLayoutH.setAttribute("aria-pressed", String(layoutMode === "horizontal"));
    els.btnLayoutV.setAttribute("aria-pressed", String(layoutMode === "vertical"));

    const parts = [];
    const total = wf.steps.length;

    wf.steps.forEach((step, idx) => {
      const isSelected = selectedStepId === step.id;
      const kindMeta = EX.KIND_INFO[step.kind] || EX.KIND_INFO.ai;
      const appIcon = step.app ? getAppIconSrc(step.app) : "";
      const execState = execStates[step.id] || "";
      const isApp = Boolean(appIcon);

      const glyphHtml = isApp
        ? `<img class="node-app-direct-img" src="${appIcon}" alt="">
           <span class="node-kind-mini" aria-hidden="true">${KIND_ICONS[step.kind] || KIND_ICONS.ai}</span>`
        : KIND_ICONS[step.kind] || KIND_ICONS.ai;

      let branchHtml = "";
      if (step.kind === "branch") {
        const targets = EX.extractBranchTargets(step.prompt, total);
        if (targets.length > 0) {
          branchHtml =
            `<div class="node-branch-tags">` +
            targets
              .map((t) => {
                const targetStep = wf.steps[t.num - 1];
                const label = targetStep ? targetStep.name || EX.KIND_INFO[targetStep.kind].label : "見つかりません";
                return `<span class="branch-tag ${t.valid ? "" : "is-invalid"}">→ ${escapeHtml(label)}</span>`;
              })
              .join("") +
            `</div>`;
        }
      }

      const stateClass =
        (isApp ? " is-app-node" : " is-op-node") +
        (isSelected ? " is-selected" : "") +
        (execState === "running" ? " is-running" : "") +
        (execState === "done" ? " is-executed" : "");

      parts.push(`
        <div class="flow-node-wrap" role="listitem">
          <button
            type="button"
            class="flow-node-tile${stateClass}"
            data-kind="${step.kind}"
            data-step-id="${step.id}"
            data-action="select-node"
            draggable="true"
            aria-pressed="${isSelected ? "true" : "false"}"
            aria-label="${escapeHtml(step.name || kindMeta.label)} の詳細を開く"
          >
            ${execState === "done" ? '<span class="node-exec-check" aria-hidden="true">✓</span>' : ""}
            ${glyphHtml}
          </button>
          <div class="node-caption" data-action="select-node" data-step-id="${step.id}">
            <span class="node-title">${escapeHtml(step.name || kindMeta.defaultName)}</span>
            <span class="node-sub">${step.app ? escapeHtml(step.app) : kindMeta.label}</span>
            ${branchHtml}
          </div>
        </div>
      `);

      // 次のブロックへの矢印 ＋ 途中挿入「＋」
      parts.push(`
        <div class="flow-arrow">
          ${arrowSvgMarkup(isVertical)}
          <button
            type="button"
            class="arrow-plus-btn"
            data-action="open-insert"
            data-index="${idx + 1}"
            title="ここにブロックを挿入"
            aria-label="ここにブロックを挿入"
          >＋</button>
        </div>
      `);
    });

    // 末尾の点線「＋」ブロック
    parts.push(`
      <div class="flow-end-add-wrap">
        <button type="button" class="flow-end-add-btn" data-action="open-insert" data-index="${total}" aria-label="末尾にブロックを追加">
          <span class="flow-end-add-plus" aria-hidden="true">＋</span>
        </button>
        <span class="flow-end-add-label">追加</span>
      </div>
    `);

    els.flowBoard.innerHTML = parts.join("");
  }

  /* =========================
     右スライド：ブロック詳細パネル（タップした時だけ開く）
     ========================= */
  function renderInspector() {
    const wf = currentWorkflow();
    const stepIdx = wf.steps.findIndex((s) => s.id === selectedStepId);
    if (stepIdx < 0 || exportOpen) {
      els.inspectorDrawer.hidden = true;
      return;
    }

    const step = wf.steps[stepIdx];
    const total = wf.steps.length;
    const kindMeta = EX.KIND_INFO[step.kind] || EX.KIND_INFO.ai;
    const appInfo = step.app ? CATALOG.apps.find((a) => a.name === step.app) : null;
    const appIcon = step.app ? getAppIconSrc(step.app) : "";

    els.inspectorDrawer.hidden = false;
    els.inspectorKicker.textContent = step.app ? `${step.app}・${kindMeta.label}` : kindMeta.label;
    els.inspectorHeading.textContent = step.name || kindMeta.defaultName;
    els.inspectorBadge.style.background = appIcon ? "var(--surface-subtle)" : `var(--kind-${step.kind})`;
    els.inspectorBadge.innerHTML = appIcon ? `<img src="${appIcon}" alt="">` : KIND_ICONS[step.kind] || KIND_ICONS.ai;

    // 1. アプリ連携時：読む / 書く 2択スイッチ
    let appBlockHtml = "";
    if (step.app) {
      const isRead = step.kind !== "output";
      appBlockHtml = `
        <div class="field">
          <span class="field-label">連携アプリ</span>
          <div class="app-current-bar">
            <span class="app-current-info">
              ${appIcon ? `<img src="${appIcon}" alt="">` : ""}
              <span>${escapeHtml(step.app)}</span>
            </span>
            <div style="display: flex; gap: 4px;">
              <button type="button" class="mini-chip-btn" data-insp="change-app">変更</button>
              <button type="button" class="mini-chip-btn" data-insp="clear-app">解除</button>
            </div>
          </div>
          ${appInfo ? `<p class="muted-note">${escapeHtml(appInfo.connect)}</p>` : ""}
        </div>

        <div class="field">
          <span class="field-label">アプリでの操作を選ぶ</span>
          <div class="mode-switch-2">
            <button type="button" class="mode-btn" data-insp="app-mode" data-mode="read" aria-pressed="${
              isRead ? "true" : "false"
            }">⬇ 読む（受け取る）</button>
            <button type="button" class="mode-btn ${appInfo && appInfo.readOnly ? "btn-muted-state" : ""}" data-insp="app-mode" data-mode="${
        appInfo && appInfo.readOnly ? "readonly-warn" : "write"
      }" aria-pressed="${!isRead ? "true" : "false"}">${
        appInfo && appInfo.readOnly
          ? "読む専用"
          : appInfo && appInfo.draftOnly
          ? "⬆ 下書き作成（公開なし）"
          : "⬆ 書く（確認あり）"
      }</button>
          </div>
        </div>
      `;
    } else {
      // 操作アイコン5種の切替
      const kindBtns = Object.values(EX.KIND_INFO)
        .map(
          (k) => `
          <button type="button" class="kind-mini-btn" data-insp="set-kind" data-kind="${k.id}" aria-pressed="${
            step.kind === k.id ? "true" : "false"
          }">
            <span class="kind-dot" style="background: var(--kind-${k.id});"></span>
            <span>${k.label}</span>
          </button>
        `
        )
        .join("");
      appBlockHtml = `
        <div class="field">
          <span class="field-label">ブロックの種類</span>
          <div class="kind-grid-compact">${kindBtns}</div>
        </div>
      `;
    }

    // 2. ワンタップ詳細プリセット
    const presets = KIND_PRESETS[step.kind] || [];
    let presetHtml = "";
    if (!step.app && presets.length > 0) {
      presetHtml = `
        <div class="field">
          <span class="field-label">やりたいことを選ぶ（ワンタップ反映）</span>
          <div class="preset-chips">
            ${presets
              .map(
                (p, i) => `
              <button type="button" class="preset-chip ${step.name === p.name ? "is-active" : ""}" data-insp="apply-preset" data-preset-idx="${i}">
                ${escapeHtml(p.label)}
              </button>
            `
              )
              .join("")}
          </div>
        </div>
      `;
    }

    // 3. 「分ける」なら行き先ブロックを名前チップで選択（裏の書き出しには手順番号を自動挿入）
    let branchPickHtml = "";
    if (step.kind === "branch") {
      const chips = wf.steps
        .map((s, i) =>
          i !== stepIdx
            ? `<button type="button" class="preset-chip" data-insp="add-branch-ref" data-ref="手順${i + 1}">→ ${escapeHtml(
                s.name || EX.KIND_INFO[s.kind].label
              )}</button>`
            : ""
        )
        .join("");
      branchPickHtml = `
        <div class="field">
          <span class="field-label">分岐の行き先を選ぶ</span>
          <div class="preset-chips">${chips}</div>
        </div>
      `;
    }

    // 4. タイトル・アプリ追加・自由編集
    els.inspectorBody.innerHTML = `
      ${appBlockHtml}
      ${presetHtml}
      ${branchPickHtml}

      <div class="field">
        <label class="field-label" for="insp-name-input">ブロック名</label>
        <input id="insp-name-input" class="text-input" type="text" data-insp-field="name" value="${escapeHtml(step.name)}" placeholder="${escapeHtml(
      kindMeta.defaultName
    )}">
      </div>

      <div class="field">
        <label class="field-label" for="insp-prompt-input">Claude への指示</label>
        <textarea id="insp-prompt-input" class="text-area" data-insp-field="prompt" placeholder="${escapeHtml(
      kindMeta.placeholder
    )}">${escapeHtml(step.prompt)}</textarea>
      </div>

      ${
        !step.app
          ? `<div class="field">
              <button type="button" class="btn" style="width: 100%;" data-insp="change-app">＋ このブロックにアプリをつなぐ（${CATALOG.apps.length}種類）</button>
             </div>`
          : ""
      }
    `;

    els.inspectorFooter.innerHTML = `
      <div style="display: flex; gap: 6px;">
        <button type="button" class="btn ${stepIdx === 0 ? "btn-muted-state" : ""}" data-insp="move-prev" aria-label="1つ前へ">← 前へ</button>
        <button type="button" class="btn ${stepIdx === total - 1 ? "btn-muted-state" : ""}" data-insp="move-next" aria-label="1つ後ろへ">後ろへ →</button>
        <button type="button" class="btn" data-insp="duplicate">複製</button>
      </div>
      <button type="button" class="btn btn-danger" data-insp="delete">消す</button>
    `;
  }

  /* =========================
     右スライド：Claude に渡すドロワー
     ========================= */
  function renderExportDrawer() {
    els.exportDrawer.hidden = !exportOpen;
    const wf = currentWorkflow();

    els.chatOutput.textContent = EX.generateChatPrompt(wf, CATALOG.apps);
    els.skillOutput.textContent = EX.generateSkillMarkdown(wf, CATALOG.apps);
    els.scheduleOutput.textContent = EX.generateSchedulePrompt(wf);

    const cleanSkill = EX.sanitizeSkillName(wf.skillName);
    if (document.activeElement !== els.skillNameInput) {
      els.skillNameInput.value = wf.skillName;
    }
    els.skillPathHint.textContent = `.claude/skills/${cleanSkill}/SKILL.md`;

    const hasClaude = typeof window.claude === "object" && typeof window.claude.complete === "function";
    els.runEnvNote.textContent = hasClaude
      ? "あなたの Claude でその場で試運転（外部送信なし）。"
      : "材料を入れて流れを確認。そのままコピーして Claude へ。";

    const active = state.activeOutputTab || "chat";
    const map = [
      { id: "chat", tab: els.tabChat, panel: els.panelChat, cta: "手順をコピー" },
      { id: "skill", tab: els.tabSkill, panel: els.panelSkill, cta: "SKILL.md" },
      { id: "run", tab: els.tabRun, panel: els.panelRun, cta: "材料コピー" },
    ];
    map.forEach((m) => {
      const sel = m.id === active;
      m.tab.setAttribute("aria-selected", String(sel));
      m.tab.setAttribute("tabindex", sel ? "0" : "-1");
      m.panel.hidden = !sel;
      if (sel && !els.btnCopyPrimary.dataset.copied) {
        els.btnCopyPrimary.textContent = m.cta;
      }
    });
  }

  function renderAll() {
    renderTopbar();
    renderFlowBoard();
    renderInspector();
    renderExportDrawer();
    updateHistoryButtons();
  }

  /* =========================
     ブロック追加・編集ヘルパー
     ========================= */
  function addStepByKind(kind, insertIndex) {
    const wf = currentWorkflow();
    pushUndo();
    const meta = EX.KIND_INFO[kind] || EX.KIND_INFO.ai;
    const preset = (KIND_PRESETS[kind] && KIND_PRESETS[kind][0]) || null;
    const step = {
      id: nextId("st"),
      kind,
      name: preset ? preset.name : meta.defaultName,
      app: "",
      prompt: preset ? preset.prompt : "",
    };
    insertStepAt(wf, step, insertIndex);
  }

  function addStepByApp(appName, insertIndex) {
    const app = CATALOG.apps.find((a) => a.name === appName);
    if (!app) return;
    const wf = currentWorkflow();
    pushUndo();
    const ex = getAppExample(app, true);
    const step = {
      id: nextId("st"),
      kind: "input",
      name: ex.name,
      app: app.name,
      prompt: ex.prompt,
    };
    insertStepAt(wf, step, insertIndex);
  }

  function insertStepAt(wf, step, insertIndex) {
    if (typeof insertIndex === "number" && insertIndex >= 0 && insertIndex <= wf.steps.length) {
      wf.steps.splice(insertIndex, 0, step);
    } else if (step.kind !== "output" && wf.steps.length > 0 && wf.steps[wf.steps.length - 1].kind === "output") {
      wf.steps.splice(wf.steps.length - 1, 0, step);
    } else {
      wf.steps.push(step);
    }
    selectedStepId = step.id;
    exportOpen = false;
    els.paletteSidebar.classList.remove("is-open-mobile");
    saveState();
    renderAll();
    showToast(`「${step.name}」を追加しました（右で詳細を選べます）`);
  }

  /* =========================
     クイックピッカーモーダル（矢印の＋ / アプリ変更）
     ========================= */
  function renderPickerModal(query) {
    const q = String(query || "").trim().toLowerCase();
    const isAppOnly = pickerContext.mode === "change-app";
    els.modalPickerTitle.textContent = isAppOnly
      ? `つなぐアプリを選ぶ（${CATALOG.apps.length}種類）`
      : "ブロックを追加";

    let opsHtml = "";
    if (!isAppOnly) {
      const ops = Object.values(EX.KIND_INFO).filter(
        (k) => !q || k.label.toLowerCase().includes(q) || k.hint.toLowerCase().includes(q)
      );
      if (ops.length > 0) {
        opsHtml = `
          <div class="picker-section">
            <h3 class="picker-section-title">操作ブロック</h3>
            <div class="picker-ops-grid">
              ${ops
                .map(
                  (k) => `
                <button type="button" class="picker-tile" data-pick-kind="${k.id}">
                  <span class="picker-op-badge" style="background: var(--kind-${k.id});">${KIND_ICONS[k.id]}</span>
                  <span>${k.label}</span>
                </button>
              `
                )
                .join("")}
            </div>
          </div>
        `;
      }
    }

    const apps = CATALOG.apps.filter((a) => matchesAppQuery(a, q));
    let appsHtml = "";
    if (apps.length > 0) {
      const groups = [];
      const seen = new Map();
      for (const app of apps) {
        if (!seen.has(app.category)) {
          const g = { category: app.category, items: [] };
          seen.set(app.category, g);
          groups.push(g);
        }
        seen.get(app.category).items.push(app);
      }
      appsHtml = `
        <div class="picker-section">
          <h3 class="picker-section-title">アプリとつなぐ（${CATALOG.apps.length}種類）</h3>
          ${groups
            .map(
              (g) => `
            <p class="picker-cat-title">${escapeHtml(g.category)}</p>
            <div class="picker-apps-grid">
              ${g.items
                .map(
                  (a) => `
                <button type="button" class="picker-tile" data-pick-app="${escapeHtml(a.name)}">
                  <img src="${getAppIconSrc(a.name)}" alt="">
                  <span>${escapeHtml(a.name)}</span>
                </button>
              `
                )
                .join("")}
            </div>
          `
            )
            .join("")}
        </div>
      `;
    }

    els.pickerContent.innerHTML =
      opsHtml + appsHtml || `<p class="muted-note">見つかりませんでした。</p>`;
  }

  /* =========================
     試運転アニメーション（n8n 風ノード順次点灯）
     ========================= */
  function clearExecAnimation() {
    execTimers.forEach((t) => clearTimeout(t));
    execTimers = [];
    execStates = {};
  }

  function playExecAnimation(wf) {
    clearExecAnimation();
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      wf.steps.forEach((s) => (execStates[s.id] = "done"));
      renderFlowBoard();
      return;
    }
    wf.steps.forEach((s, idx) => {
      const t1 = setTimeout(() => {
        execStates[s.id] = "running";
        renderFlowBoard();
      }, idx * 220);
      const t2 = setTimeout(() => {
        execStates[s.id] = "done";
        renderFlowBoard();
      }, idx * 220 + 180);
      execTimers.push(t1, t2);
    });
  }

  async function runWorkflowNow() {
    const wf = currentWorkflow();
    const material = els.runMaterial.value.trim();
    const promptWithMaterial = EX.generateChatPrompt(wf, CATALOG.apps, material);

    if (!material) {
      const tmpl = CATALOG.templates.find((t) => t.id === wf.templateId) || CATALOG.templates[0];
      els.runMaterial.value = tmpl.sampleInput || "";
      if (!els.runMaterial.value.trim()) {
        showToast("試す材料を入力してください");
        els.runMaterial.focus();
        return;
      }
    }

    const activeMaterial = els.runMaterial.value.trim();
    const finalPrompt = EX.generateChatPrompt(wf, CATALOG.apps, activeMaterial);

    playExecAnimation(wf);
    els.runResult.hidden = false;

    if (typeof window.claude === "object" && typeof window.claude.complete === "function") {
      els.runResult.innerHTML = `<p class="run-result-title">Claude で実行しています…</p>`;
      try {
        const answer = await window.claude.complete(finalPrompt);
        els.runResult.innerHTML = `
          <p class="run-result-title">実行結果</p>
          <pre class="output-code-box" style="max-height: 320px;">${escapeHtml(answer)}</pre>
        `;
      } catch (err) {
        els.runResult.innerHTML = `
          <p class="run-result-title">Claude を呼べませんでした</p>
          <p class="trace-note">${escapeHtml(err && err.message ? err.message : "通信エラー")}。「材料ごとコピー」から実行できます。</p>
        `;
      }
      return;
    }

    const traceItems = wf.steps
      .map((s, idx) => {
        const num = idx + 1;
        const kindMeta = EX.KIND_INFO[s.kind] || EX.KIND_INFO.ai;
        let badge = "";
        if (s.app && s.kind === "output") {
          const aInfo = CATALOG.apps.find((a) => a.name === s.app);
          badge =
            aInfo && aInfo.draftOnly
              ? `<span class="trace-guard">確認ストップ：${escapeHtml(s.app)} 下書き作成のみ（自動公開なし）</span>`
              : `<span class="trace-guard">確認ストップ：${escapeHtml(s.app)} 送信・投稿前に確認</span>`;
        } else if (s.app && s.kind === "input") {
          badge = `<span class="trace-guard">代替入力：${escapeHtml(s.app)} の代わりに材料を使用</span>`;
        } else if (s.kind === "branch") {
          const targets = EX.extractBranchTargets(s.prompt, wf.steps.length);
          const lbl = targets.map((t) => `手順${t.num}`).join(" / ") || "条件分岐";
          badge = `<span class="trace-guard">分岐：${escapeHtml(lbl)}</span>`;
        }
        return `
          <li class="trace-item">
            <strong>${escapeHtml(s.name)}（${kindMeta.label}${s.app ? "・" + escapeHtml(s.app) : ""}）</strong>
            <p class="trace-note">${escapeHtml(s.prompt)}</p>
            ${badge}
          </li>
        `;
      })
      .join("");

    els.runResult.innerHTML = `
      <p class="run-result-title">試運転OK（全 ${wf.steps.length} ブロック通過）</p>
      <ol class="trace-list">${traceItems}</ol>
      <div class="output-actions-row">
        <button type="button" id="btn-copy-trace-prompt" class="btn btn-indigo">材料ごとコピー</button>
        <a class="btn" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Claude で実行 ↗</a>
      </div>
    `;
    const copyBtn = document.getElementById("btn-copy-trace-prompt");
    if (copyBtn) copyBtn.addEventListener("click", () => copyText(finalPrompt, copyBtn));
  }

  /* =========================
     クリップボード・保存・モーダル
     ========================= */
  async function copyText(text, triggerBtn) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    if (triggerBtn) {
      const orig = triggerBtn.textContent;
      triggerBtn.dataset.copied = "1";
      triggerBtn.textContent = "コピー済 ✓";
      setTimeout(() => {
        delete triggerBtn.dataset.copied;
        triggerBtn.textContent = orig;
        renderExportDrawer();
      }, 1800);
    }
    showToast("コピーしました");
  }

  function downloadSkillFile() {
    const wf = currentWorkflow();
    const blob = new Blob([EX.generateSkillMarkdown(wf, CATALOG.apps)], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "SKILL.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("SKILL.md を保存しました");
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    lastModalTrigger = document.activeElement;
    el.hidden = false;
    const focusable = el.querySelector("input, textarea, button");
    if (focusable) focusable.focus();
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el && !el.hidden) {
      el.hidden = true;
      if (lastModalTrigger && typeof lastModalTrigger.focus === "function") {
        lastModalTrigger.focus();
      }
      lastModalTrigger = null;
    }
  }

  function closeAllModals() {
    ["modal-picker", "modal-new", "modal-import", "modal-guide"].forEach(closeModal);
  }

  function renderNewModal() {
    const cards = [
      { id: "blank", title: "白紙から組む（4ブロック）", desc: "起動 → 受け取る → AIで処理 → 出力" },
      ...CATALOG.templates.map((t) => ({ id: t.id, title: t.name, desc: t.summary || "" })),
    ];
    els.templateGrid.innerHTML = cards
      .map(
        (c) => `
        <button type="button" class="template-card" data-template-choice="${escapeHtml(c.id)}" aria-pressed="${
          newModalChoice === c.id ? "true" : "false"
        }">
          <span class="template-card-title">${escapeHtml(c.title)}</span>
          <span class="template-card-desc">${escapeHtml(c.desc)}</span>
        </button>
      `
      )
      .join("");
  }

  function renderGuideSlide() {
    const s = SLIDES[slideIndex];
    let visual = "";

    if (s.id === "flow") {
      visual = `
        <div class="guide-canvas">
          <div class="viz-flow-row">
            <div class="viz-block">
              <span class="viz-block-icon" style="background: var(--kind-input);">${KIND_ICONS.input}</span>
              <span>メール受信</span>
            </div>
            <span class="viz-arrow-icon" aria-hidden="true">→</span>
            <div class="viz-block">
              <span class="viz-block-icon" style="background: var(--kind-ai);">${KIND_ICONS.ai}</span>
              <span>AIで仕分け</span>
            </div>
            <span class="viz-arrow-icon" aria-hidden="true">→</span>
            <div class="viz-block">
              <span class="viz-block-icon" style="background: var(--kind-output);">${KIND_ICONS.output}</span>
              <span>表で出力</span>
            </div>
          </div>
        </div>`;
    } else if (s.id === "kinds") {
      const sel = GUIDE_KINDS.find((k) => k.id === guideSelectedKind) || GUIDE_KINDS[2];
      visual = `
        <div class="guide-canvas">
          <div class="viz-kinds-bar">
            ${GUIDE_KINDS.map(
              (k) => `
              <button type="button" class="viz-kind-tile" data-guide-kind="${k.id}" aria-pressed="${
                k.id === sel.id ? "true" : "false"
              }">
                <span class="viz-kind-circle" style="background: var(--kind-${k.id});">${KIND_ICONS[k.id]}</span>
                <span>${k.label}</span>
              </button>
            `
            ).join("")}
          </div>
          <div class="viz-kind-detail">
            <strong>${sel.label}：${sel.role}</strong>
            <span>${sel.sample}</span>
          </div>
        </div>`;
    } else if (s.id === "apps") {
      const featured = ["Gmail", "Slack", "X", "Instagram", "note", "LINE公式アカウント", "Notion"];
      visual = `
        <div class="guide-canvas">
          <div class="viz-app-wall">
            ${featured
              .map(
                (n) =>
                  `<span class="viz-app-pill"><img src="${getAppIconSrc(n)}" alt="">${escapeHtml(n)}</span>`
              )
              .join("")}
            <span class="viz-app-pill">ほか全${CATALOG.apps.length}アプリ</span>
          </div>
        </div>`;
    } else {
      visual = `
        <div class="guide-canvas">
          <div class="viz-ways-grid">
            <div class="viz-way-card">
              <strong>チャットに貼る</strong>
              <span class="muted-note">全プラン対応</span>
            </div>
            <div class="viz-way-card is-highlight">
              <strong>スキルにする</strong>
              <span class="muted-note">/名前 で毎回実行</span>
            </div>
            <div class="viz-way-card">
              <strong>ここで実行</strong>
              <span class="muted-note">その場で試運転</span>
            </div>
          </div>
        </div>`;
    }

    els.slideStage.innerHTML = `
      <div class="slide-head">
        <span class="slide-kicker">${escapeHtml(s.kicker)}</span>
        <h3 class="slide-heading">${escapeHtml(s.title)}</h3>
        <p class="slide-sub">${escapeHtml(s.sub)}</p>
      </div>
      ${visual}
    `;
    els.slideDots.innerHTML = SLIDES.map(
      (_, i) =>
        `<button type="button" class="slide-dot" data-slide-idx="${i}" aria-label="ページ${i + 1}" aria-current="${
          i === slideIndex ? "true" : "false"
        }"></button>`
    ).join("");
    els.btnSlidePrev.classList.toggle("btn-muted-state", slideIndex === 0);
    els.btnSlideNext.hidden = Boolean(s.showTryBtn);
    els.btnSlideTry.hidden = !s.showTryBtn;
  }

  /* =========================
     イベント配線
     ========================= */
  function bindEvents() {
    // ワークフロー名・切替
    els.wfNameInput.addEventListener("input", () => {
      const wf = currentWorkflow();
      wf.name = els.wfNameInput.value;
      saveState();
      renderTopbar();
      if (exportOpen) renderExportDrawer();
    });
    els.wfSwitcher.addEventListener("change", () => {
      state.activeId = els.wfSwitcher.value;
      selectedStepId = null;
      clearExecAnimation();
      saveState();
      renderAll();
    });

    // ヘッダー操作
    els.btnUndo.addEventListener("click", doUndo);
    els.btnRedo.addEventListener("click", doRedo);
    els.btnNew.addEventListener("click", () => {
      newModalChoice = "blank";
      els.newWfName.value = "";
      renderNewModal();
      openModal("modal-new");
    });
    els.btnOpenExport.addEventListener("click", () => {
      exportOpen = !exportOpen;
      if (exportOpen) selectedStepId = null;
      renderAll();
    });
    els.btnCloseExport.addEventListener("click", () => {
      exportOpen = false;
      renderAll();
    });
    els.btnCloseInspector.addEventListener("click", () => {
      selectedStepId = null;
      renderAll();
    });

    // 「…」メニュー
    els.btnMore.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = els.moreMenu.hidden;
      els.moreMenu.hidden = !willOpen;
      els.btnMore.setAttribute("aria-expanded", String(willOpen));
    });
    document.addEventListener("click", (e) => {
      if (!els.moreMenu.hidden && !els.moreMenu.contains(e.target) && e.target !== els.btnMore) {
        els.moreMenu.hidden = true;
        els.btnMore.setAttribute("aria-expanded", "false");
      }
    });
    els.moreMenu.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-menu-action]");
      if (!btn) return;
      els.moreMenu.hidden = true;
      els.btnMore.setAttribute("aria-expanded", "false");
      const act = btn.dataset.menuAction;
      if (act === "new") els.btnNew.click();
      if (act === "import") {
        els.importTextarea.value = "";
        els.importError.hidden = true;
        openModal("modal-import");
      }
      if (act === "undo") doUndo();
      if (act === "redo") doRedo();
      if (act === "theme") toggleTheme();
      if (act === "guide") {
        slideIndex = 0;
        renderGuideSlide();
        openModal("modal-guide");
      }
      if (act === "duplicate-wf") {
        const wf = currentWorkflow();
        pushUndo();
        const copyWf = clone(wf);
        copyWf.id = nextId("wf");
        copyWf.name = `${wf.name}（コピー）`;
        copyWf.skillName = EX.sanitizeSkillName(`${wf.skillName}-copy`);
        copyWf.steps = copyWf.steps.map((s) => ({ ...s, id: nextId("st") }));
        state.workflows.push(copyWf);
        state.activeId = copyWf.id;
        selectedStepId = null;
        saveState();
        renderAll();
        showToast("フローを複製しました");
      }
      if (act === "delete-wf") {
        if (state.workflows.length <= 1) {
          showToast("最後の1つは削除できません");
          return;
        }
        pushUndo();
        state.workflows = state.workflows.filter((w) => w.id !== state.activeId);
        state.activeId = state.workflows[0].id;
        selectedStepId = null;
        saveState();
        renderAll();
        showToast("フローを削除しました");
      }
    });

    // 左パレット：タブ切替・検索・ワンタップ追加・ドラッグ開始
    [els.ptabOps, els.ptabApps].forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.ptab;
        els.ptabOps.setAttribute("aria-selected", String(target === "ops"));
        els.ptabApps.setAttribute("aria-selected", String(target === "apps"));
        els.paletteOpsPane.hidden = target !== "ops";
        els.paletteAppsPane.hidden = target !== "apps";
      });
    });
    els.paletteAppSearch.addEventListener("input", () => renderPaletteApps(els.paletteAppSearch.value));
    if (els.paletteCatChips) {
      els.paletteCatChips.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-palette-cat]");
        if (!chip) return;
        paletteCategory = chip.dataset.paletteCat || "all";
        els.paletteAppSearch.value = "";
        renderPaletteCatChips();
        renderPaletteApps("");
      });
    }

    els.paletteOpsGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-palette-kind]");
      if (btn) addStepByKind(btn.dataset.paletteKind);
    });
    els.paletteAppsGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-palette-app]");
      if (btn) addStepByApp(btn.dataset.paletteApp);
    });

    els.paletteSidebar.addEventListener("dragstart", (e) => {
      const op = e.target.closest("[data-palette-kind]");
      const app = e.target.closest("[data-palette-app]");
      if (op) {
        dragPayload = { source: "palette-kind", kind: op.dataset.paletteKind };
      } else if (app) {
        dragPayload = { source: "palette-app", app: app.dataset.paletteApp };
      }
    });
    els.btnMobileAdd.addEventListener("click", () => els.paletteSidebar.classList.add("is-open-mobile"));
    els.btnClosePalette.addEventListener("click", () => els.paletteSidebar.classList.remove("is-open-mobile"));

    // 上部ひな形クイック切替 & ガイド
    els.templateChips.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-quick-tmpl]");
      if (!chip) return;
      const tmplId = chip.dataset.quickTmpl;
      const tmpl = CATALOG.templates.find((t) => t.id === tmplId);
      if (!tmpl) return;
      let wf = state.workflows.find((w) => w.templateId === tmplId);
      if (!wf) {
        pushUndo();
        wf = makeWorkflowFromTemplate(tmpl);
        state.workflows.push(wf);
      }
      state.activeId = wf.id;
      selectedStepId = null;
      clearExecAnimation();
      saveState();
      renderAll();
      showToast(`「${wf.name}」を表示しました`);
    });
    els.btnGuideMini.addEventListener("click", () => {
      slideIndex = 0;
      renderGuideSlide();
      openModal("modal-guide");
    });

    // 下部ドック：試運転 & 横縦切替
    els.btnTestFlow.addEventListener("click", () => {
      exportOpen = true;
      selectedStepId = null;
      state.activeOutputTab = "run";
      saveState();
      renderAll();
      runWorkflowNow();
    });
    els.btnLayoutH.addEventListener("click", () => {
      layoutMode = "horizontal";
      try { localStorage.setItem(LAYOUT_KEY, layoutMode); } catch (_) {}
      renderFlowBoard();
    });
    els.btnLayoutV.addEventListener("click", () => {
      layoutMode = "vertical";
      try { localStorage.setItem(LAYOUT_KEY, layoutMode); } catch (_) {}
      renderFlowBoard();
    });

    // 中央キャンバス：ノードタップ・途中挿入＋・ドラッグ並べ替え＆ドロップ追加
    els.flowBoard.addEventListener("click", (e) => {
      const actEl = e.target.closest("[data-action]");
      if (!actEl) return;
      const act = actEl.dataset.action;

      if (act === "select-node") {
        const sid = actEl.dataset.stepId;
        selectedStepId = selectedStepId === sid ? null : sid;
        exportOpen = false;
        renderAll();
      } else if (act === "open-insert") {
        pickerContext = { mode: "insert", insertIndex: parseInt(actEl.dataset.index, 10), stepId: null };
        els.pickerSearchInput.value = "";
        renderPickerModal("");
        openModal("modal-picker");
      }
    });

    els.flowBoard.addEventListener("dragstart", (e) => {
      const tile = e.target.closest(".flow-node-tile");
      if (!tile) return;
      dragPayload = { source: "node", stepId: tile.dataset.stepId };
      tile.classList.add("is-dragging");
      e.dataTransfer.effectAllowed = "move";
    });
    els.flowBoard.addEventListener("dragover", (e) => {
      if (!dragPayload) return;
      e.preventDefault();
      const tile = e.target.closest(".flow-node-tile");
      els.flowBoard.querySelectorAll(".is-drop-target").forEach((el) => el.classList.remove("is-drop-target"));
      if (tile && tile.dataset.stepId !== dragPayload.stepId) {
        tile.classList.add("is-drop-target");
      }
    });
    els.flowBoard.addEventListener("drop", (e) => {
      if (!dragPayload) return;
      e.preventDefault();
      const wf = currentWorkflow();
      const tile = e.target.closest(".flow-node-tile");
      const targetIdx = tile ? wf.steps.findIndex((s) => s.id === tile.dataset.stepId) : wf.steps.length;

      if (dragPayload.source === "node") {
        const fromIdx = wf.steps.findIndex((s) => s.id === dragPayload.stepId);
        if (fromIdx >= 0 && targetIdx >= 0 && targetIdx < wf.steps.length && fromIdx !== targetIdx) {
          pushUndo();
          const [moved] = wf.steps.splice(fromIdx, 1);
          wf.steps.splice(targetIdx, 0, moved);
          saveState();
          renderAll();
          showToast("順番を入れ替えました");
        }
      } else if (dragPayload.source === "palette-kind") {
        addStepByKind(dragPayload.kind, targetIdx);
      } else if (dragPayload.source === "palette-app") {
        addStepByApp(dragPayload.app, targetIdx);
      }
      dragPayload = null;
      els.flowBoard.querySelectorAll(".is-dragging, .is-drop-target").forEach((el) => {
        el.classList.remove("is-dragging", "is-drop-target");
      });
    });
    document.addEventListener("dragend", () => {
      dragPayload = null;
      els.flowBoard.querySelectorAll(".is-dragging, .is-drop-target").forEach((el) => {
        el.classList.remove("is-dragging", "is-drop-target");
      });
    });

    // 右スライド：詳細パネル内の操作（プリセット・種類・アプリモード・移動・削除）
    const handleInspectorClick = (e) => {
      const btn = e.target.closest("[data-insp]");
      if (!btn) return;
      const wf = currentWorkflow();
      const idx = wf.steps.findIndex((s) => s.id === selectedStepId);
      if (idx < 0) return;
      const step = wf.steps[idx];
      const act = btn.dataset.insp;

      if (act === "set-kind") {
        pushUndo();
        step.kind = btn.dataset.kind;
        saveState();
        renderAll();
      } else if (act === "apply-preset") {
        const p = (KIND_PRESETS[step.kind] || [])[parseInt(btn.dataset.presetIdx, 10)];
        if (!p) return;
        pushUndo();
        step.name = p.name;
        step.prompt = p.prompt;
        saveState();
        renderAll();
        showToast(`「${p.label}」を反映しました`);
      } else if (act === "add-branch-ref") {
        const ref = btn.dataset.ref;
        pushUndo();
        step.prompt = step.prompt ? `${step.prompt.trimEnd()} ${ref}へ` : `${ref}へ進む。`;
        saveState();
        renderAll();
      } else if (act === "app-mode") {
        const mode = btn.dataset.mode;
        if (mode === "readonly-warn") {
          showToast(`${step.app} は現在「読むだけ」対応です`);
          return;
        }
        const app = CATALOG.apps.find((a) => a.name === step.app);
        if (!app) return;
        const isRead = mode === "read";
        const ex = getAppExample(app, isRead);
        pushUndo();
        step.kind = isRead ? "input" : "output";
        step.name = ex.name;
        step.prompt = ex.prompt;
        saveState();
        renderAll();
        showToast(
          isRead
            ? "「読む（受け取る）」に変更しました"
            : app.draftOnly
            ? "「下書き作成（公開なし）」に変更しました"
            : "「書く（確認あり）」に変更しました"
        );
      } else if (act === "change-app") {
        pickerContext = { mode: "change-app", insertIndex: null, stepId: step.id };
        els.pickerSearchInput.value = "";
        renderPickerModal("");
        openModal("modal-picker");
      } else if (act === "clear-app") {
        pushUndo();
        step.app = "";
        saveState();
        renderAll();
        showToast("アプリ連携を外しました");
      } else if (act === "move-prev") {
        if (idx === 0) { showToast("先頭のブロックです"); return; }
        pushUndo();
        const [item] = wf.steps.splice(idx, 1);
        wf.steps.splice(idx - 1, 0, item);
        saveState();
        renderAll();
      } else if (act === "move-next") {
        if (idx === wf.steps.length - 1) { showToast("末尾のブロックです"); return; }
        pushUndo();
        const [item] = wf.steps.splice(idx, 1);
        wf.steps.splice(idx + 1, 0, item);
        saveState();
        renderAll();
      } else if (act === "duplicate") {
        pushUndo();
        const dup = { ...clone(step), id: nextId("st"), name: `${step.name}（コピー）` };
        wf.steps.splice(idx + 1, 0, dup);
        selectedStepId = dup.id;
        saveState();
        renderAll();
        showToast("ブロックを複製しました");
      } else if (act === "delete") {
        if (wf.steps.length <= 1) { showToast("ブロックは最低1つ必要です"); return; }
        pushUndo();
        wf.steps.splice(idx, 1);
        selectedStepId = null;
        saveState();
        renderAll();
        showToast("ブロックを削除しました");
      }
    };
    els.inspectorBody.addEventListener("click", handleInspectorClick);
    els.inspectorFooter.addEventListener("click", handleInspectorClick);

    els.inspectorBody.addEventListener("input", (e) => {
      const f = e.target.closest("[data-insp-field]");
      if (!f) return;
      const wf = currentWorkflow();
      const step = wf.steps.find((s) => s.id === selectedStepId);
      if (!step) return;
      step[f.dataset.inspField] = f.value;
      saveState();
      if (f.dataset.inspField === "name") {
        els.inspectorHeading.textContent = step.name || EX.KIND_INFO[step.kind].defaultName;
      }
      renderTopbar();
      renderFlowBoard();
    });

    // クイックピッカーモーダル
    els.pickerSearchInput.addEventListener("input", () => renderPickerModal(els.pickerSearchInput.value));
    els.pickerContent.addEventListener("click", (e) => {
      const kindBtn = e.target.closest("[data-pick-kind]");
      const appBtn = e.target.closest("[data-pick-app]");
      if (kindBtn) {
        addStepByKind(kindBtn.dataset.pickKind, pickerContext.insertIndex);
        closeModal("modal-picker");
      } else if (appBtn) {
        const appName = appBtn.dataset.pickApp;
        if (pickerContext.mode === "change-app" && pickerContext.stepId) {
          const wf = currentWorkflow();
          const step = wf.steps.find((s) => s.id === pickerContext.stepId);
          const app = CATALOG.apps.find((a) => a.name === appName);
          if (step && app) {
            pushUndo();
            const isRead = step.kind !== "output" || app.readOnly;
            const ex = getAppExample(app, isRead);
            step.app = app.name;
            step.kind = isRead ? "input" : "output";
            step.name = ex.name;
            step.prompt = ex.prompt;
            saveState();
            renderAll();
            showToast(`${app.name} を設定しました`);
          }
        } else {
          addStepByApp(appName, pickerContext.insertIndex);
        }
        closeModal("modal-picker");
      }
    });

    // Claude に渡すドロワー内のタブ＆ボタン
    const tabs = [
      { id: "chat", el: els.tabChat },
      { id: "skill", el: els.tabSkill },
      { id: "run", el: els.tabRun },
    ];
    tabs.forEach((t, idx) => {
      t.el.addEventListener("click", () => {
        state.activeOutputTab = t.id;
        saveState();
        renderExportDrawer();
      });
      t.el.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const next = tabs[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
          state.activeOutputTab = next.id;
          saveState();
          renderExportDrawer();
          next.el.focus();
        }
      });
    });

    els.skillNameInput.addEventListener("input", () => {
      currentWorkflow().skillName = els.skillNameInput.value;
      saveState();
      renderExportDrawer();
    });
    els.btnCopyPrimary.addEventListener("click", () => {
      const wf = currentWorkflow();
      if (state.activeOutputTab === "skill") copyText(EX.generateSkillMarkdown(wf, CATALOG.apps), els.btnCopyPrimary);
      else if (state.activeOutputTab === "run") copyText(EX.generateChatPrompt(wf, CATALOG.apps, els.runMaterial.value), els.btnCopyPrimary);
      else copyText(EX.generateChatPrompt(wf, CATALOG.apps), els.btnCopyPrimary);
    });
    els.btnCopyChat.addEventListener("click", () => copyText(EX.generateChatPrompt(currentWorkflow(), CATALOG.apps), els.btnCopyChat));
    els.btnCopySkill.addEventListener("click", () => copyText(EX.generateSkillMarkdown(currentWorkflow(), CATALOG.apps), els.btnCopySkill));
    els.btnDownloadSkill.addEventListener("click", downloadSkillFile);
    els.btnCopySchedule.addEventListener("click", () => copyText(EX.generateSchedulePrompt(currentWorkflow()), els.btnCopySchedule));
    els.btnFillSample.addEventListener("click", () => {
      const wf = currentWorkflow();
      const tmpl = CATALOG.templates.find((t) => t.id === wf.templateId) || CATALOG.templates[0];
      els.runMaterial.value = tmpl.sampleInput || "";
      showToast("見本を入れました");
    });
    els.btnRunNow.addEventListener("click", runWorkflowNow);
    els.btnCopyWithMaterial.addEventListener("click", () =>
      copyText(EX.generateChatPrompt(currentWorkflow(), CATALOG.apps, els.runMaterial.value), els.btnCopyWithMaterial)
    );

    // 新規作成・SKILL読込・図解ガイドモーダル
    els.templateGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-template-choice]");
      if (!card) return;
      newModalChoice = card.dataset.templateChoice;
      renderNewModal();
    });
    els.btnConfirmNew.addEventListener("click", () => {
      const tmpl = CATALOG.templates.find((t) => t.id === newModalChoice) || null;
      pushUndo();
      const wf = makeWorkflowFromTemplate(tmpl, els.newWfName.value.trim());
      state.workflows.push(wf);
      state.activeId = wf.id;
      selectedStepId = null;
      clearExecAnimation();
      saveState();
      renderAll();
      closeModal("modal-new");
      showToast(`「${wf.name}」を作成しました`);
    });

    els.importFileInput.addEventListener("change", async () => {
      const f = els.importFileInput.files && els.importFileInput.files[0];
      if (f) els.importTextarea.value = await f.text();
    });
    els.btnConfirmImport.addEventListener("click", () => {
      try {
        const parsed = EX.parseSkillMarkdown(els.importTextarea.value);
        pushUndo();
        const wf = {
          id: nextId("wf"),
          templateId: "imported",
          name: parsed.name,
          skillName: parsed.skillName,
          steps: parsed.steps.map((s) => ({ ...s, id: nextId("st") })),
        };
        state.workflows.push(wf);
        state.activeId = wf.id;
        selectedStepId = null;
        saveState();
        renderAll();
        closeModal("modal-import");
        showToast(`「${wf.name}」を読み込みました`);
      } catch (err) {
        els.importError.textContent = err.message || "読み込みに失敗しました";
        els.importError.hidden = false;
      }
    });

    els.slideStage.addEventListener("click", (e) => {
      const kb = e.target.closest("[data-guide-kind]");
      if (kb) {
        guideSelectedKind = kb.dataset.guideKind;
        renderGuideSlide();
      }
    });
    els.slideDots.addEventListener("click", (e) => {
      const d = e.target.closest("[data-slide-idx]");
      if (d) {
        slideIndex = parseInt(d.dataset.slideIdx, 10);
        renderGuideSlide();
      }
    });
    els.btnSlidePrev.addEventListener("click", () => { if (slideIndex > 0) { slideIndex--; renderGuideSlide(); } });
    els.btnSlideNext.addEventListener("click", () => { if (slideIndex < SLIDES.length - 1) { slideIndex++; renderGuideSlide(); } });
    els.btnSlideTry.addEventListener("click", () => {
      closeModal("modal-guide");
      els.btnTestFlow.click();
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll(".modal-backdrop").forEach((bg) => {
      bg.addEventListener("click", (e) => { if (e.target === bg) closeModal(bg.id); });
    });

    // キーボード＆リサイズ
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllModals();
        els.moreMenu.hidden = true;
        els.btnMore.setAttribute("aria-expanded", "false");
        els.paletteSidebar.classList.remove("is-open-mobile");
        if (selectedStepId || exportOpen) {
          selectedStepId = null;
          exportOpen = false;
          renderAll();
        }
        return;
      }
      if (!els.modalGuide.hidden) {
        if (e.key === "ArrowRight" && slideIndex < SLIDES.length - 1) { slideIndex++; renderGuideSlide(); }
        else if (e.key === "ArrowLeft" && slideIndex > 0) { slideIndex--; renderGuideSlide(); }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.target.closest("input, textarea")) {
        e.preventDefault();
        if (e.shiftKey) doRedo();
        else doUndo();
      }
    });

    window.addEventListener("resize", () => renderFlowBoard());
  }

  // 初期化
  initTheme();
  if (els.ptabApps) els.ptabApps.textContent = `アプリ (${CATALOG.apps.length})`;
  renderPaletteOps();
  renderPaletteCatChips();
  renderPaletteApps("");
  bindEvents();
  renderAll();
})();
