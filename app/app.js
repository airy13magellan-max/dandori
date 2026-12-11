/* dandori アプリ本体ロジック */
(function () {
  "use strict";

  const CATALOG = window.DANDORI_CATALOG;
  const EX = window.DandoriExporter;

  const STORAGE_KEY = "dandori_app_state_v2";
  const THEME_KEY = "dandori_theme_v2";
  const QS_KEY = "dandori_quickstart_v3";
  const ICON_BASE = window.DANDORI_ICON_BASE || "../assets/icons/";

  const KIND_ICONS = {
    trigger: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg>',
    input: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    ai: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="M2 12h3"/><path d="M19 12h3"/></svg>',
    branch: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>',
    output: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
  };

  const GUIDE_KINDS = [
    { id: "trigger", label: "起動", role: "始める合図", sample: "例：毎朝9時 / 手動" },
    { id: "input", label: "受け取る", role: "材料を読む", sample: "例：メール・メモ・Gmail" },
    { id: "ai", label: "AIで処理", role: "分類・要約・下書き", sample: "例：緊急度判定＋返信案" },
    { id: "branch", label: "分ける", role: "条件で分岐", sample: "例：急ぎだけ手順5へ" },
    { id: "output", label: "出力", role: "表や投稿案を出す", sample: "例：一覧表・Slack確認投稿" },
  ];

  const SLIDES = [
    { id: "flow", kicker: "1 / 4", title: "並べて、渡すだけ。", sub: "0円・登録不要・ブラウザ完結" },
    { id: "kinds", kicker: "2 / 4", title: "ブロックは5種類。", sub: "タップして役割を確認" },
    { id: "apps", kicker: "3 / 4", title: "押して直し、アプリ連携。", sub: "18アプリ対応・ドラッグ並替" },
    { id: "handover", kicker: "4 / 4", title: "できたら Claude へ。", sub: "3通りの渡し方から選択", showTryBtn: true },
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
      selectedStepId: first.steps[2] ? first.steps[2].id : first.steps[0].id,
      activeOutputTab: "chat",
    };
  }

  function loadQuickstart() {
    try {
      const raw = localStorage.getItem(QS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { inspect: false, try: false, copy: false, dismissed: false };
  }

  let state = loadState();
  let qsState = loadQuickstart();
  let undoStack = [];
  let redoStack = [];
  let appPickerContext = { mode: "add", insertIndex: null, stepId: null };
  let newModalChoice = "blank";
  let slideIndex = 0;
  let guideSelectedKind = "ai";
  let lastModalTrigger = null;
  let toastTimer = null;
  let dragStepId = null;

  const els = {
    quickstartBar: document.getElementById("quickstart-bar"),
    btnQsGuide: document.getElementById("btn-qs-guide"),
    btnQsDismiss: document.getElementById("btn-qs-dismiss"),
    workspace: document.getElementById("workspace"),
    wfSwitcher: document.getElementById("wf-switcher"),
    wfNameInput: document.getElementById("wf-name-input"),
    wfMetaRow: document.getElementById("wf-meta-row"),
    issuesPanel: document.getElementById("issues-panel"),
    routeList: document.getElementById("route-list"),
    btnNew: document.getElementById("btn-new"),
    btnImport: document.getElementById("btn-import"),
    btnUndo: document.getElementById("btn-undo"),
    btnRedo: document.getElementById("btn-redo"),
    btnTheme: document.getElementById("btn-theme"),
    btnGuide: document.getElementById("btn-guide"),
    btnMore: document.getElementById("btn-more"),
    moreMenu: document.getElementById("more-menu"),
    btnAddAppStep: document.getElementById("btn-add-app-step"),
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
    modalNew: document.getElementById("modal-new"),
    newWfName: document.getElementById("new-wf-name"),
    templateGrid: document.getElementById("template-grid"),
    btnConfirmNew: document.getElementById("btn-confirm-new"),
    modalApp: document.getElementById("modal-app"),
    appSearchInput: document.getElementById("app-search-input"),
    appPickerList: document.getElementById("app-picker-list"),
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

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.workflows) && parsed.workflows.length > 0) {
          return parsed;
        }
      }
    } catch (_) {
      // localStorage 無効時は既定状態
    }
    return createInitialState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // ignore quota error
    }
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
    saveState();
    renderAll();
    showToast("ひとつ前の状態に戻しました");
  }

  function doRedo() {
    if (redoStack.length === 0) {
      showToast("やり直せる操作はありません");
      return;
    }
    undoStack.push(clone(state));
    state = redoStack.pop();
    saveState();
    renderAll();
    showToast("操作をやり直しました");
  }

  function updateHistoryButtons() {
    els.btnUndo.classList.toggle("btn-muted-state", undoStack.length === 0);
    els.btnRedo.classList.toggle("btn-muted-state", redoStack.length === 0);
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 2400);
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
    const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (_) {}
    showToast(next === "dark" ? "ダーク表示に切り替えました" : "ライト表示に切り替えました");
  }

  function getAppIconSrc(appName) {
    const info = CATALOG.apps.find((a) => a.name === appName);
    if (!info) return "";
    if (window.DANDORI_INLINE_ICONS && window.DANDORI_INLINE_ICONS[info.icon]) {
      return window.DANDORI_INLINE_ICONS[info.icon];
    }
    return ICON_BASE + info.icon;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* =========================
     描画：ヘッダー・メタ・路線図
     ========================= */
  function renderSwitcher() {
    els.wfSwitcher.innerHTML = state.workflows
      .map(
        (w) =>
          `<option value="${escapeHtml(w.id)}" ${w.id === state.activeId ? "selected" : ""}>${escapeHtml(
            w.name || "無題のワークフロー"
          )}</option>`
      )
      .join("");
  }

  function renderHeaderMeta() {
    const wf = currentWorkflow();
    if (document.activeElement !== els.wfNameInput) {
      els.wfNameInput.value = wf.name;
    }
    const usedApps = EX.getUsedApps(wf.steps, CATALOG.apps);
    const issues = EX.validateWorkflow(wf, CATALOG.apps);
    const errCount = issues.filter((i) => i.level === "error").length;
    const warnCount = issues.filter((i) => i.level === "warn").length;

    const statusClass = errCount > 0 ? "is-error" : warnCount > 0 ? "is-warn" : "is-ok";
    const statusText =
      errCount > 0
        ? `要修正 ${errCount}件`
        : warnCount > 0
        ? `確認ポイント ${warnCount}件`
        : "書き出しOK";

    els.wfMetaRow.innerHTML = `
      <span class="meta-pill">手順 ${wf.steps.length} / 9</span>
      <span class="meta-pill">連携アプリ ${usedApps.length}件</span>
      <span class="meta-pill ${statusClass}">${statusText}</span>
    `;

    if (issues.length > 0) {
      els.issuesPanel.hidden = false;
      els.issuesPanel.classList.toggle("has-error", errCount > 0);
      els.issuesPanel.innerHTML =
        "<ul>" + issues.map((i) => `<li>${escapeHtml(i.message)}</li>`).join("") + "</ul>";
    } else {
      els.issuesPanel.hidden = true;
      els.issuesPanel.innerHTML = "";
    }
  }

  function renderRouteList() {
    const wf = currentWorkflow();
    const total = wf.steps.length;
    const parts = [];

    wf.steps.forEach((step, idx) => {
      const num = idx + 1;
      const isSelected = state.selectedStepId === step.id;
      const kindMeta = EX.KIND_INFO[step.kind] || EX.KIND_INFO.ai;
      const appIcon = step.app ? getAppIconSrc(step.app) : "";
      const appInfo = step.app ? CATALOG.apps.find((a) => a.name === step.app) : null;

      let branchHtml = "";
      if (step.kind === "branch") {
        const targets = EX.extractBranchTargets(step.prompt, total);
        if (targets.length > 0) {
          branchHtml =
            `<div class="branch-chips">` +
            targets
              .map(
                (t) =>
                  `<span class="branch-chip ${t.valid ? "" : "is-invalid"}">→ 手順${t.num}${
                    t.valid ? "" : "（見つかりません）"
                  }</span>`
              )
              .join("") +
            `</div>`;
        }
      }

      let editorHtml = "";
      if (isSelected) {
        const kindBtns = Object.values(EX.KIND_INFO)
          .map(
            (k) => `
            <button type="button" class="kind-btn" data-action="set-kind" data-step-id="${step.id}" data-kind="${k.id}" aria-pressed="${
              step.kind === k.id ? "true" : "false"
            }">
              <span class="kind-dot" style="background: var(--kind-${k.id});"></span>
              <span>${k.label}</span>
            </button>`
          )
          .join("");

        let branchAssistHtml = "";
        if (step.kind === "branch") {
          const otherBtns = wf.steps
            .map((s, i) =>
              i !== idx
                ? `<button type="button" class="mini-chip-btn" data-action="insert-branch-ref" data-step-id="${step.id}" data-ref="手順${
                    i + 1
                  }">＋ 手順${i + 1}（${escapeHtml(s.name || "無題")}）</button>`
                : ""
            )
            .join("");
          branchAssistHtml = `
            <div class="branch-assist">
              <span class="branch-assist-label">行き先を挿入：</span>
              ${otherBtns}
            </div>`;
        }

        const appSectionHtml = step.app
          ? `
            <div class="app-picker-row">
              <span class="app-current-box">
                ${appIcon ? `<img src="${appIcon}" alt="">` : ""}
                <span>${escapeHtml(step.app)}</span>
              </span>
              <button type="button" class="btn" data-action="change-app" data-step-id="${step.id}">アプリを変更</button>
              <button type="button" class="btn btn-danger" data-action="clear-app" data-step-id="${step.id}">連携を外す</button>
            </div>
            ${appInfo ? `<p class="app-connect-note">${escapeHtml(appInfo.connect)}</p>` : ""}
          `
          : `
            <div class="app-picker-row">
              <button type="button" class="btn" data-action="change-app" data-step-id="${step.id}">＋ アプリとつなぐ（18種類）</button>
            </div>
          `;

        editorHtml = `
          <div class="step-editor">
            <div class="field">
              <span class="field-label">手順の種類</span>
              <div class="kind-grid">${kindBtns}</div>
            </div>

            <div class="field">
              <label class="field-label" for="step-name-${step.id}">手順の名前</label>
              <input id="step-name-${step.id}" class="text-input" type="text" data-field="name" data-step-id="${step.id}" value="${escapeHtml(
          step.name
        )}" placeholder="${escapeHtml(kindMeta.defaultName)}">
            </div>

            <div class="field">
              <label class="field-label" for="step-prompt-${step.id}">Claude への指示</label>
              <textarea id="step-prompt-${step.id}" class="text-area" data-field="prompt" data-step-id="${step.id}" placeholder="${escapeHtml(
          kindMeta.placeholder
        )}">${escapeHtml(step.prompt)}</textarea>
              ${branchAssistHtml}
            </div>

            <div class="field">
              <span class="field-label">つなぐアプリ（任意）</span>
              ${appSectionHtml}
            </div>

            <div class="step-toolbar">
              <div class="step-toolbar-group">
                <button type="button" class="btn ${idx === 0 ? "btn-muted-state" : ""}" data-action="move-up" data-step-id="${
          step.id
        }" aria-label="手順${num}を1つ上へ">↑ 上へ</button>
                <button type="button" class="btn ${idx === total - 1 ? "btn-muted-state" : ""}" data-action="move-down" data-step-id="${
          step.id
        }" aria-label="手順${num}を1つ下へ">↓ 下へ</button>
                <button type="button" class="btn" data-action="duplicate" data-step-id="${step.id}">複製</button>
              </div>
              <button type="button" class="btn btn-danger" data-action="delete" data-step-id="${step.id}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                消す
              </button>
            </div>
          </div>
        `;
      }

      parts.push(`
        <article class="step-card ${isSelected ? "is-selected" : ""}" data-kind="${step.kind}" data-step-id="${step.id}" role="listitem" draggable="true">
          <div style="display: flex; align-items: stretch;">
            <span class="drag-handle" title="ドラッグして並べ替え" aria-hidden="true">⋮⋮</span>
            <button type="button" class="step-head" data-action="toggle-step" data-step-id="${step.id}" aria-expanded="${
        isSelected ? "true" : "false"
      }">
              <span class="step-badge" aria-hidden="true">${KIND_ICONS[step.kind] || KIND_ICONS.ai}</span>
              <span class="step-summary">
                <span class="step-summary-top">
                  <span class="step-num">手順 ${num}</span>
                  <span class="step-kind-text">${kindMeta.label}</span>
                  ${
                    step.app
                      ? `<span class="step-app-chip">${
                          appIcon ? `<img src="${appIcon}" alt="">` : ""
                        }${escapeHtml(step.app)}</span>`
                      : ""
                  }
                </span>
                <span class="step-name-display" style="display: block;">${escapeHtml(step.name || "（手順名を入力）")}</span>
                ${
                  !isSelected
                    ? `<span class="step-prompt-preview">${escapeHtml(step.prompt || "（指示がまだ書かれていません）")}</span>`
                    : ""
                }
                ${branchHtml}
              </span>
              <span class="step-chevron" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </span>
            </button>
          </div>
          ${editorHtml}
        </article>
      `);

      if (idx < total - 1) {
        parts.push(`
          <div class="insert-slot">
            <button type="button" class="insert-slot-btn" data-action="insert-at" data-index="${idx + 1}">＋ ここに手順を足す</button>
          </div>
        `);
      }
    });

    els.routeList.innerHTML = parts.join("");
  }

  /* =========================
     描画：右ペイン出力
     ========================= */
  function renderOutputs() {
    const wf = currentWorkflow();
    const chatText = EX.generateChatPrompt(wf, CATALOG.apps);
    const skillText = EX.generateSkillMarkdown(wf, CATALOG.apps);
    const scheduleText = EX.generateSchedulePrompt(wf);

    els.chatOutput.textContent = chatText;
    els.skillOutput.textContent = skillText;
    els.scheduleOutput.textContent = scheduleText;

    const cleanSkill = EX.sanitizeSkillName(wf.skillName);
    if (document.activeElement !== els.skillNameInput) {
      els.skillNameInput.value = wf.skillName;
    }
    els.skillPathHint.textContent = `.claude/skills/${cleanSkill}/SKILL.md`;

    const hasClaudeRuntime = typeof window.claude === "object" && typeof window.claude.complete === "function";
    els.runEnvNote.textContent = hasClaudeRuntime
      ? "あなたの Claude でその場で試運転（外部送信なし）。"
      : "材料を入れて流れを確認。そのままコピーして Claude へ。";
  }

  function saveQuickstart() {
    try {
      localStorage.setItem(QS_KEY, JSON.stringify(qsState));
    } catch (_) {}
  }

  function markQuickstartDone(key) {
    if (!qsState || qsState[key]) return;
    qsState[key] = true;
    saveQuickstart();
    renderQuickstart();
    if (qsState.inspect && qsState.try && qsState.copy && !qsState.dismissed) {
      showToast("3ステップ完了！このまま自分の手順に直せます");
    }
  }

  function renderQuickstart() {
    if (!els.quickstartBar) return;
    els.quickstartBar.hidden = Boolean(qsState.dismissed);
    const order = ["inspect", "try", "copy"];
    const nextKey = order.find((k) => !qsState[k]);
    els.quickstartBar.querySelectorAll("[data-qs-step]").forEach((btn, idx) => {
      const k = btn.dataset.qsStep;
      const done = Boolean(qsState[k]);
      btn.classList.toggle("is-done", done);
      btn.classList.toggle("is-current", !done && k === nextKey);
      const numEl = btn.querySelector(".qs-num");
      if (numEl) numEl.textContent = done ? "✓" : String(idx + 1);
    });
  }

  function spotlightElement(el) {
    if (!el) return;
    el.classList.remove("is-spotlight");
    void el.offsetWidth;
    el.classList.add("is-spotlight");
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setTimeout(() => el.classList.remove("is-spotlight"), 2300);
  }

  function setMobilePane(target) {
    els.workspace.setAttribute("data-mobile-pane", target);
    document.querySelectorAll("[data-mobile-tab]").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.mobileTab === target));
    });
  }

  function renderOutputTabs() {
    const active = state.activeOutputTab || "chat";
    const map = [
      { id: "chat", tab: els.tabChat, panel: els.panelChat, cta: "手順をコピー" },
      { id: "skill", tab: els.tabSkill, panel: els.panelSkill, cta: "SKILL.md コピー" },
      { id: "run", tab: els.tabRun, panel: els.panelRun, cta: "材料ごとコピー" },
    ];
    map.forEach((m) => {
      const isSelected = m.id === active;
      m.tab.setAttribute("aria-selected", String(isSelected));
      m.tab.setAttribute("tabindex", isSelected ? "0" : "-1");
      m.panel.hidden = !isSelected;
      if (isSelected && !els.btnCopyPrimary.dataset.copied) {
        els.btnCopyPrimary.textContent = m.cta;
      }
    });
  }

  function renderAll() {
    renderSwitcher();
    renderHeaderMeta();
    renderRouteList();
    renderOutputs();
    renderOutputTabs();
    renderQuickstart();
    updateHistoryButtons();
  }

  /* =========================
     クリップボード・ダウンロード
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
      triggerBtn.textContent = "コピーしました ✓";
      setTimeout(() => {
        delete triggerBtn.dataset.copied;
        triggerBtn.textContent = orig;
        renderOutputTabs();
      }, 2000);
    }
    markQuickstartDone("copy");
    showToast("コピーしました");
  }

  function downloadSkillFile() {
    const wf = currentWorkflow();
    const text = EX.generateSkillMarkdown(wf, CATALOG.apps);
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "SKILL.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    markQuickstartDone("copy");
    showToast(`SKILL.md（${EX.sanitizeSkillName(wf.skillName)}）を保存しました`);
  }

  /* =========================
     ここで実行（Claude 実行 or ステップ試運転）
     ========================= */
  async function runWorkflowNow() {
    const wf = currentWorkflow();
    const material = els.runMaterial.value.trim();
    const promptWithMaterial = EX.generateChatPrompt(wf, CATALOG.apps, material);

    if (!material) {
      showToast("材料を入れるか「見本を入れる」を押してください");
      els.runMaterial.focus();
      return;
    }

    markQuickstartDone("try");
    els.runResult.hidden = false;

    if (typeof window.claude === "object" && typeof window.claude.complete === "function") {
      els.runResult.innerHTML = `<p class="run-result-title">Claude で実行しています…</p>`;
      try {
        const answer = await window.claude.complete(promptWithMaterial);
        els.runResult.innerHTML = `
          <p class="run-result-title">実行結果</p>
          <pre class="output-code-box" style="max-height: 360px;">${escapeHtml(answer)}</pre>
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
        let guardBadge = "";
        if (s.app && s.kind === "output") {
          guardBadge = `<span class="trace-guard">確認ストップ：${escapeHtml(s.app)} 書き込み前に確認</span>`;
        } else if (s.app && s.kind === "input") {
          guardBadge = `<span class="trace-guard">代替入力：${escapeHtml(s.app)} の代わりに貼った材料を使用</span>`;
        } else if (s.kind === "branch") {
          const targets = EX.extractBranchTargets(s.prompt, wf.steps.length);
          const routeLabel = targets.map((t) => `手順${t.num}`).join(" / ") || "条件分岐";
          guardBadge = `<span class="trace-guard">分岐：${escapeHtml(routeLabel)}</span>`;
        }
        return `
          <li class="trace-item">
            <strong>手順${num}【${kindMeta.label}${s.app ? "・" + escapeHtml(s.app) : ""}】${escapeHtml(s.name)}</strong>
            <p class="trace-note">${escapeHtml(s.prompt)}</p>
            ${guardBadge}
          </li>
        `;
      })
      .join("");

    els.runResult.innerHTML = `
      <p class="run-result-title">試運転OK（全 ${wf.steps.length} 手順・材料 ${material.length} 文字）</p>
      <ol class="trace-list">${traceItems}</ol>
      <div class="output-actions-row">
        <button type="button" id="btn-copy-trace-prompt" class="btn btn-indigo">材料ごとコピー</button>
        <a class="btn" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">Claude で実行 ↗</a>
      </div>
    `;
    const copyBtn = document.getElementById("btn-copy-trace-prompt");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => copyText(promptWithMaterial, copyBtn));
    }
  }

  /* =========================
     モーダル管理（DADS準拠：閉じたあと元要素へフォーカス復帰）
     ========================= */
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
    ["modal-new", "modal-app", "modal-import", "modal-guide"].forEach(closeModal);
  }

  function renderNewModal() {
    const cards = [
      {
        id: "blank",
        title: "白紙から組む（4手順）",
        desc: "起動 → 受け取る → AIで処理 → 出力",
      },
      ...CATALOG.templates.map((t) => ({
        id: t.id,
        title: t.name,
        desc: t.summary || `${t.steps.length}手順のひな形`,
      })),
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

  function renderAppPicker(filterText) {
    const q = String(filterText || "").trim().toLowerCase();
    const categories = [];
    const byCat = new Map();
    for (const app of CATALOG.apps) {
      if (q && !app.name.toLowerCase().includes(q) && !app.category.toLowerCase().includes(q)) {
        continue;
      }
      if (!byCat.has(app.category)) {
        byCat.set(app.category, []);
        categories.push(app.category);
      }
      byCat.get(app.category).push(app);
    }

    if (categories.length === 0) {
      els.appPickerList.innerHTML = `<p class="output-help">該当するアプリがありません。</p>`;
      return;
    }

    els.appPickerList.innerHTML = categories
      .map((cat) => {
        const items = byCat
          .get(cat)
          .map((app) => {
            const iconSrc = getAppIconSrc(app.name);
            const writeBtn = app.readOnly
              ? `<button type="button" class="btn btn-muted-state" data-pick-app="${escapeHtml(app.name)}" data-pick-mode="readonly-warn">読む専用</button>`
              : `<button type="button" class="btn" data-pick-app="${escapeHtml(app.name)}" data-pick-mode="write">書く（出力）</button>`;
            return `
              <div class="app-item-card">
                <div class="app-item-top">
                  <img src="${iconSrc}" alt="">
                  <span class="app-item-name">${escapeHtml(app.name)}</span>
                </div>
                <p class="app-item-note">${escapeHtml(app.connect)}</p>
                <div class="app-item-actions">
                  <button type="button" class="btn btn-indigo" data-pick-app="${escapeHtml(app.name)}" data-pick-mode="read">読む（受け取る）</button>
                  ${writeBtn}
                </div>
              </div>
            `;
          })
          .join("");
        return `
          <div class="app-category-block">
            <h3 class="app-category-title">${escapeHtml(cat)}</h3>
            <div class="app-grid">${items}</div>
          </div>
        `;
      })
      .join("");
  }

  function renderGuideVisual(slideId) {
    if (slideId === "flow") {
      return `
        <div class="guide-canvas">
          <div class="viz-flow-grid">
            <div class="viz-mini-route">
              <div class="viz-node is-pulse-1" style="--viz-accent: var(--kind-input);">
                <span class="viz-node-dot">${KIND_ICONS.input}</span>
                <span>メールを受け取る</span>
              </div>
              <div class="viz-node is-pulse-2" style="--viz-accent: var(--kind-ai);">
                <span class="viz-node-dot">${KIND_ICONS.ai}</span>
                <span>AIで分類＋返信案</span>
              </div>
              <div class="viz-node is-pulse-3" style="--viz-accent: var(--kind-output);">
                <span class="viz-node-dot">${KIND_ICONS.output}</span>
                <span>一覧表を出力</span>
              </div>
            </div>
            <div class="viz-center-arrow" aria-hidden="true">→</div>
            <div class="viz-result-box">
              <span class="viz-result-tag">Claude の出力イメージ</span>
              <div class="viz-result-rows">
                <div class="viz-result-row">
                  <span>ログイン不可</span>
                  <span class="viz-badge-high">緊急・高 / 返信案あり</span>
                </div>
                <div class="viz-result-row">
                  <span>10名見積り依頼</span>
                  <span>中 / 要点整理</span>
                </div>
                <div class="viz-result-row">
                  <span>展示会のご案内</span>
                  <span>低 / 表のみ</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (slideId === "kinds") {
      const selected = GUIDE_KINDS.find((k) => k.id === guideSelectedKind) || GUIDE_KINDS[2];
      const tiles = GUIDE_KINDS.map(
        (k) => `
          <button type="button" class="viz-kind-tile" data-guide-kind="${k.id}" aria-pressed="${
            k.id === selected.id ? "true" : "false"
          }">
            <span class="viz-kind-circle" style="background: var(--kind-${k.id});">${KIND_ICONS[k.id]}</span>
            <span>${k.label}</span>
          </button>
        `
      ).join("");
      return `
        <div class="guide-canvas">
          <div class="viz-kinds-bar">${tiles}</div>
          <div class="viz-kind-detail">
            <strong>${selected.label}：${selected.role}</strong>
            <span>${selected.sample}</span>
          </div>
        </div>
      `;
    }

    if (slideId === "apps") {
      const featured = ["Gmail", "Google カレンダー", "Slack", "Notion", "LINE公式アカウント", "Canva"];
      const appPills = featured
        .map((name) => {
          const src = getAppIconSrc(name);
          return `<span class="viz-app-pill">${src ? `<img src="${src}" alt="">` : ""}${escapeHtml(name)}</span>`;
        })
        .join("");
      const gmailSrc = getAppIconSrc("Gmail");
      return `
        <div class="guide-canvas">
          <div class="viz-card-demo">
            <div class="viz-card-demo-head">
              <span class="step-num">手順 2</span>
              <span class="step-kind-text">受け取る</span>
              <span class="step-app-chip">${gmailSrc ? `<img src="${gmailSrc}" alt="">` : ""}Gmail</span>
              <span class="branch-chip">→ 手順5</span>
            </div>
            <div style="font-weight: 700; font-size: var(--fs-md);">未読メールを読む</div>
            <div style="font-size: var(--fs-xs); color: var(--ink-muted); margin-top: 4px;">カードを押すだけで、その場で指示を書き換えられます</div>
          </div>
          <div class="viz-app-wall">${appPills}<span class="viz-app-pill">ほか全18アプリ</span></div>
        </div>
      `;
    }

    return `
      <div class="guide-canvas">
        <div class="viz-ways-grid">
          <div class="viz-way-card">
            <span class="viz-way-badge">全プラン</span>
            <span class="viz-way-title">チャットに貼る</span>
            <span class="viz-way-short">コピーしてすぐ実行</span>
          </div>
          <div class="viz-way-card is-highlight">
            <span class="viz-way-badge">繰り返し</span>
            <span class="viz-way-title">スキルにする</span>
            <span class="viz-way-short">/名前 で毎回呼ぶ</span>
          </div>
          <div class="viz-way-card">
            <span class="viz-way-badge">その場で</span>
            <span class="viz-way-title">ここで実行</span>
            <span class="viz-way-short">材料を入れて試運転</span>
          </div>
        </div>
        <div class="viz-quick-launch">
          <button type="button" class="btn btn-indigo" data-guide-launch="morning-brief">朝のまとめ（アプリ連携）を開く</button>
          <button type="button" class="btn" data-guide-launch="minutes-to-tasks">議事録→タスクを開く</button>
        </div>
      </div>
    `;
  }

  function renderGuideSlide() {
    const s = SLIDES[slideIndex];
    els.slideStage.innerHTML = `
      <div class="slide-head">
        <span class="slide-kicker">${escapeHtml(s.kicker)}</span>
        <h3 class="slide-heading">${escapeHtml(s.title)}</h3>
        <p class="slide-sub">${escapeHtml(s.sub)}</p>
      </div>
      ${renderGuideVisual(s.id)}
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
     手順操作ロジック
     ========================= */
  function addStep(kind, insertIndex, appChoice) {
    const wf = currentWorkflow();
    pushUndo();
    const meta = EX.KIND_INFO[kind] || EX.KIND_INFO.ai;
    const newStep = {
      id: nextId("st"),
      kind,
      name: appChoice ? appChoice.stepName : meta.defaultName,
      app: appChoice ? appChoice.appName : "",
      prompt: appChoice ? appChoice.prompt : "",
    };

    if (typeof insertIndex === "number" && insertIndex >= 0 && insertIndex <= wf.steps.length) {
      wf.steps.splice(insertIndex, 0, newStep);
    } else if (kind !== "output" && wf.steps.length > 0 && wf.steps[wf.steps.length - 1].kind === "output") {
      wf.steps.splice(wf.steps.length - 1, 0, newStep);
    } else {
      wf.steps.push(newStep);
    }

    state.selectedStepId = newStep.id;
    saveState();
    renderAll();
    showToast(`「${newStep.name}」を追加しました`);
  }

  function applyAppSelection(appName, mode) {
    const app = CATALOG.apps.find((a) => a.name === appName);
    if (!app) return;

    if (mode === "readonly-warn") {
      showToast(`${app.name} は現在「読むだけ」対応です。「読む（受け取る）」を選んでください`);
      return;
    }

    const isRead = mode === "read";
    const rawEx = (isRead ? app.readExample : app.writeExample).split("\n")[0] || "";
    const colonIdx = rawEx.indexOf("：");
    const stepName = colonIdx > 0 ? rawEx.slice(0, colonIdx) : `${app.name}${isRead ? "を読む" : "へ出力する"}`;
    const stepPrompt = colonIdx > 0 ? rawEx.slice(colonIdx + 1) : "";

    if (appPickerContext.mode === "edit" && appPickerContext.stepId) {
      const wf = currentWorkflow();
      const step = wf.steps.find((s) => s.id === appPickerContext.stepId);
      if (step) {
        pushUndo();
        step.app = app.name;
        step.kind = isRead ? "input" : "output";
        if (!step.prompt.trim() && stepPrompt) {
          step.prompt = stepPrompt;
        }
        if (!step.name.trim() || step.name === EX.KIND_INFO[step.kind].defaultName) {
          step.name = stepName;
        }
        saveState();
        renderAll();
        showToast(`${app.name} とつなぎました`);
      }
    } else {
      addStep(isRead ? "input" : "output", appPickerContext.insertIndex, {
        appName: app.name,
        stepName,
        prompt: stepPrompt,
      });
    }
    closeModal("modal-app");
  }

  /* =========================
     イベント配線
     ========================= */
  function bindEvents() {
    // ワークフロー切替
    els.wfSwitcher.addEventListener("change", () => {
      state.activeId = els.wfSwitcher.value;
      const wf = currentWorkflow();
      state.selectedStepId = wf.steps[0] ? wf.steps[0].id : null;
      saveState();
      renderAll();
    });

    // ワークフロー名変更
    els.wfNameInput.addEventListener("input", () => {
      const wf = currentWorkflow();
      wf.name = els.wfNameInput.value;
      saveState();
      renderSwitcher();
      renderHeaderMeta();
      renderOutputs();
    });

    // スキル名変更
    els.skillNameInput.addEventListener("input", () => {
      const wf = currentWorkflow();
      wf.skillName = els.skillNameInput.value;
      saveState();
      renderHeaderMeta();
      renderOutputs();
    });

    // ヘッダーボタン
    els.btnNew.addEventListener("click", () => {
      newModalChoice = "blank";
      els.newWfName.value = "";
      renderNewModal();
      openModal("modal-new");
    });

    els.btnImport.addEventListener("click", () => {
      els.importTextarea.value = "";
      els.importError.hidden = true;
      openModal("modal-import");
    });

    els.btnUndo.addEventListener("click", doUndo);
    els.btnRedo.addEventListener("click", doRedo);
    els.btnTheme.addEventListener("click", toggleTheme);
    els.btnGuide.addEventListener("click", () => {
      slideIndex = 0;
      renderGuideSlide();
      openModal("modal-guide");
    });

    // 「…」メニュー（クリック開閉）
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
      if (act === "import") els.btnImport.click();
      if (act === "undo") doUndo();
      if (act === "redo") doRedo();
      if (act === "theme") toggleTheme();
      if (act === "guide") els.btnGuide.click();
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
        state.selectedStepId = copyWf.steps[0] ? copyWf.steps[0].id : null;
        saveState();
        renderAll();
        showToast("ワークフローを複製しました");
      }
      if (act === "delete-wf") {
        if (state.workflows.length <= 1) {
          showToast("最後の1つは削除できません（新規作成後に削除できます）");
          return;
        }
        pushUndo();
        state.workflows = state.workflows.filter((w) => w.id !== state.activeId);
        state.activeId = state.workflows[0].id;
        state.selectedStepId = state.workflows[0].steps[0] ? state.workflows[0].steps[0].id : null;
        saveState();
        renderAll();
        showToast("ワークフローを削除しました（元に戻すで復元できます）");
      }
    });

    // モバイル表示切替
    document.querySelectorAll("[data-mobile-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.mobileTab;
        els.workspace.setAttribute("data-mobile-pane", target);
        document.querySelectorAll("[data-mobile-tab]").forEach((b) => {
          b.setAttribute("aria-selected", String(b.dataset.mobileTab === target));
        });
      });
    });

    // 末尾の手順追加バー
    document.querySelectorAll("[data-add-kind]").forEach((btn) => {
      btn.addEventListener("click", () => addStep(btn.dataset.addKind));
    });
    els.btnAddAppStep.addEventListener("click", () => {
      appPickerContext = { mode: "add", insertIndex: null, stepId: null };
      els.appSearchInput.value = "";
      renderAppPicker("");
      openModal("modal-app");
    });

    // 路線図のイベント委譲
    els.routeList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const stepId = btn.dataset.stepId;
      const wf = currentWorkflow();

      if (action === "toggle-step") {
        state.selectedStepId = state.selectedStepId === stepId ? null : stepId;
        markQuickstartDone("inspect");
        saveState();
        renderRouteList();
        return;
      }

      if (action === "insert-at") {
        const idx = parseInt(btn.dataset.index, 10);
        addStep("ai", idx);
        return;
      }

      const stepIdx = wf.steps.findIndex((s) => s.id === stepId);
      if (stepIdx < 0) return;
      const step = wf.steps[stepIdx];

      if (action === "set-kind") {
        pushUndo();
        step.kind = btn.dataset.kind;
        saveState();
        renderAll();
      } else if (action === "insert-branch-ref") {
        const ref = btn.dataset.ref;
        pushUndo();
        step.prompt = step.prompt ? `${step.prompt.trimEnd()} ${ref}へ` : `${ref}へ進む。`;
        saveState();
        renderAll();
      } else if (action === "change-app") {
        appPickerContext = { mode: "edit", insertIndex: null, stepId: step.id };
        els.appSearchInput.value = "";
        renderAppPicker("");
        openModal("modal-app");
      } else if (action === "clear-app") {
        pushUndo();
        step.app = "";
        saveState();
        renderAll();
        showToast("アプリ連携を外しました");
      } else if (action === "move-up") {
        if (stepIdx === 0) {
          showToast("すでにいちばん上の手順です");
          return;
        }
        pushUndo();
        const [item] = wf.steps.splice(stepIdx, 1);
        wf.steps.splice(stepIdx - 1, 0, item);
        saveState();
        renderAll();
      } else if (action === "move-down") {
        if (stepIdx === wf.steps.length - 1) {
          showToast("すでにいちばん下の手順です");
          return;
        }
        pushUndo();
        const [item] = wf.steps.splice(stepIdx, 1);
        wf.steps.splice(stepIdx + 1, 0, item);
        saveState();
        renderAll();
      } else if (action === "duplicate") {
        pushUndo();
        const dup = { ...clone(step), id: nextId("st"), name: `${step.name}（コピー）` };
        wf.steps.splice(stepIdx + 1, 0, dup);
        state.selectedStepId = dup.id;
        saveState();
        renderAll();
        showToast("手順を複製しました");
      } else if (action === "delete") {
        if (wf.steps.length <= 1) {
          showToast("手順は最低1つ必要です");
          return;
        }
        pushUndo();
        wf.steps.splice(stepIdx, 1);
        state.selectedStepId = wf.steps[Math.min(stepIdx, wf.steps.length - 1)].id;
        saveState();
        renderAll();
        showToast("手順を削除しました（元に戻すで復元できます）");
      }
    });

    // インライン入力変更
    els.routeList.addEventListener("input", (e) => {
      const fieldEl = e.target.closest("[data-field]");
      if (!fieldEl) return;
      const wf = currentWorkflow();
      const step = wf.steps.find((s) => s.id === fieldEl.dataset.stepId);
      if (!step) return;
      step[fieldEl.dataset.field] = fieldEl.value;
      saveState();

      // フォーカスを保ったまま見出しと出力を即時更新
      const card = fieldEl.closest(".step-card");
      if (card && fieldEl.dataset.field === "name") {
        const disp = card.querySelector(".step-name-display");
        if (disp) disp.textContent = step.name || "（手順名を入力）";
      }
      renderHeaderMeta();
      renderOutputs();
    });

    // ドラッグ＆ドロップ並べ替え
    els.routeList.addEventListener("dragstart", (e) => {
      const card = e.target.closest(".step-card");
      if (!card || e.target.closest("input, textarea, button")) {
        e.preventDefault();
        return;
      }
      dragStepId = card.dataset.stepId;
      card.classList.add("is-dragging");
      e.dataTransfer.effectAllowed = "move";
    });
    els.routeList.addEventListener("dragover", (e) => {
      if (!dragStepId) return;
      const card = e.target.closest(".step-card");
      if (!card || card.dataset.stepId === dragStepId) return;
      e.preventDefault();
      els.routeList.querySelectorAll(".is-drop-target").forEach((el) => el.classList.remove("is-drop-target"));
      card.classList.add("is-drop-target");
    });
    els.routeList.addEventListener("drop", (e) => {
      if (!dragStepId) return;
      const targetCard = e.target.closest(".step-card");
      if (!targetCard) return;
      e.preventDefault();
      const targetId = targetCard.dataset.stepId;
      if (targetId && targetId !== dragStepId) {
        const wf = currentWorkflow();
        const fromIdx = wf.steps.findIndex((s) => s.id === dragStepId);
        const toIdx = wf.steps.findIndex((s) => s.id === targetId);
        if (fromIdx >= 0 && toIdx >= 0) {
          pushUndo();
          const [moved] = wf.steps.splice(fromIdx, 1);
          wf.steps.splice(toIdx, 0, moved);
          saveState();
          renderAll();
          showToast("手順の順番を入れ替えました");
        }
      }
      dragStepId = null;
    });
    els.routeList.addEventListener("dragend", () => {
      dragStepId = null;
      els.routeList
        .querySelectorAll(".is-dragging, .is-drop-target")
        .forEach((el) => el.classList.remove("is-dragging", "is-drop-target"));
    });

    // 右ペイン：出力タブ（クリック＋左右キー）
    const tabs = [
      { id: "chat", el: els.tabChat },
      { id: "skill", el: els.tabSkill },
      { id: "run", el: els.tabRun },
    ];
    tabs.forEach((t, idx) => {
      t.el.addEventListener("click", () => {
        state.activeOutputTab = t.id;
        saveState();
        renderOutputTabs();
      });
      t.el.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const dir = e.key === "ArrowRight" ? 1 : -1;
          const next = tabs[(idx + dir + tabs.length) % tabs.length];
          state.activeOutputTab = next.id;
          saveState();
          renderOutputTabs();
          next.el.focus();
        }
      });
    });

    // コピー・保存・実行ボタン
    els.btnCopyPrimary.addEventListener("click", () => {
      const wf = currentWorkflow();
      if (state.activeOutputTab === "skill") {
        copyText(EX.generateSkillMarkdown(wf, CATALOG.apps), els.btnCopyPrimary);
      } else if (state.activeOutputTab === "run") {
        copyText(EX.generateChatPrompt(wf, CATALOG.apps, els.runMaterial.value), els.btnCopyPrimary);
      } else {
        copyText(EX.generateChatPrompt(wf, CATALOG.apps), els.btnCopyPrimary);
      }
    });
    els.btnCopyChat.addEventListener("click", () =>
      copyText(EX.generateChatPrompt(currentWorkflow(), CATALOG.apps), els.btnCopyChat)
    );
    els.btnCopySkill.addEventListener("click", () =>
      copyText(EX.generateSkillMarkdown(currentWorkflow(), CATALOG.apps), els.btnCopySkill)
    );
    els.btnDownloadSkill.addEventListener("click", downloadSkillFile);
    els.btnCopySchedule.addEventListener("click", () =>
      copyText(EX.generateSchedulePrompt(currentWorkflow()), els.btnCopySchedule)
    );
    els.btnFillSample.addEventListener("click", () => {
      const wf = currentWorkflow();
      const tmpl = CATALOG.templates.find((t) => t.id === wf.templateId) || CATALOG.templates[0];
      els.runMaterial.value = tmpl.sampleInput || "";
      showToast("見本の材料を入力しました");
    });
    els.btnRunNow.addEventListener("click", runWorkflowNow);
    els.btnCopyWithMaterial.addEventListener("click", () => {
      const wf = currentWorkflow();
      copyText(EX.generateChatPrompt(wf, CATALOG.apps, els.runMaterial.value), els.btnCopyWithMaterial);
    });

    // 新規作成モーダル
    els.templateGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-template-choice]");
      if (!card) return;
      newModalChoice = card.dataset.templateChoice;
      renderNewModal();
    });
    els.btnConfirmNew.addEventListener("click", () => {
      const tmpl = CATALOG.templates.find((t) => t.id === newModalChoice) || null;
      const customName = els.newWfName.value.trim();
      pushUndo();
      const wf = makeWorkflowFromTemplate(tmpl, customName);
      state.workflows.push(wf);
      state.activeId = wf.id;
      state.selectedStepId = wf.steps[0] ? wf.steps[0].id : null;
      saveState();
      renderAll();
      closeModal("modal-new");
      showToast(`「${wf.name}」を作成しました`);
    });

    // アプリ選択モーダル
    els.appSearchInput.addEventListener("input", () => renderAppPicker(els.appSearchInput.value));
    els.appPickerList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pick-app]");
      if (!btn) return;
      applyAppSelection(btn.dataset.pickApp, btn.dataset.pickMode);
    });

    // SKILL.md 読み込みモーダル
    els.importFileInput.addEventListener("change", async () => {
      const file = els.importFileInput.files && els.importFileInput.files[0];
      if (!file) return;
      els.importTextarea.value = await file.text();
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
        state.selectedStepId = wf.steps[0].id;
        saveState();
        renderAll();
        closeModal("modal-import");
        showToast(`「${wf.name}」を読み込みました`);
      } catch (err) {
        els.importError.textContent = err.message || "読み込みに失敗しました";
        els.importError.hidden = false;
      }
    });

    // 初回3ステップ実践バー（DADS / Slack 型）
    if (els.quickstartBar) {
      els.quickstartBar.addEventListener("click", (e) => {
        const stepBtn = e.target.closest("[data-qs-step]");
        if (!stepBtn) return;
        const stepKey = stepBtn.dataset.qsStep;
        const wf = currentWorkflow();

        if (stepKey === "inspect") {
          setMobilePane("builder");
          const targetStep = wf.steps[2] || wf.steps[0];
          if (targetStep) {
            state.selectedStepId = targetStep.id;
            saveState();
            renderRouteList();
            const cardEl = els.routeList.querySelector(`[data-step-id="${targetStep.id}"]`);
            spotlightElement(cardEl);
          }
          markQuickstartDone("inspect");
        } else if (stepKey === "try") {
          setMobilePane("output");
          state.activeOutputTab = "run";
          saveState();
          renderOutputTabs();
          const tmpl = CATALOG.templates.find((t) => t.id === wf.templateId) || CATALOG.templates[0];
          if (!els.runMaterial.value.trim()) {
            els.runMaterial.value = tmpl.sampleInput || "";
          }
          runWorkflowNow();
          spotlightElement(els.runResult);
        } else if (stepKey === "copy") {
          setMobilePane("output");
          if (state.activeOutputTab === "run" && !els.runMaterial.value.trim()) {
            state.activeOutputTab = "chat";
            saveState();
            renderOutputTabs();
          }
          spotlightElement(els.btnCopyPrimary);
          els.btnCopyPrimary.focus();
        }
      });
    }
    if (els.btnQsGuide) {
      els.btnQsGuide.addEventListener("click", () => {
        slideIndex = 0;
        renderGuideSlide();
        openModal("modal-guide");
      });
    }
    if (els.btnQsDismiss) {
      els.btnQsDismiss.addEventListener("click", () => {
        qsState.dismissed = true;
        saveQuickstart();
        renderQuickstart();
        showToast("案内を閉じました（右上の「使い方」からいつでも見られます）");
      });
    }

    // 使い方ガイド（インタラクティブ図解＆クイック起動）
    els.slideStage.addEventListener("click", (e) => {
      const kindBtn = e.target.closest("[data-guide-kind]");
      if (kindBtn) {
        guideSelectedKind = kindBtn.dataset.guideKind;
        renderGuideSlide();
        return;
      }
      const launchBtn = e.target.closest("[data-guide-launch]");
      if (launchBtn) {
        const tmplId = launchBtn.dataset.guideLaunch;
        const tmpl = CATALOG.templates.find((t) => t.id === tmplId);
        if (!tmpl) return;
        let wf = state.workflows.find((w) => w.templateId === tmpl.id);
        if (!wf) {
          wf = makeWorkflowFromTemplate(tmpl);
          state.workflows.push(wf);
        }
        state.activeId = wf.id;
        state.selectedStepId = wf.steps[1] ? wf.steps[1].id : wf.steps[0].id;
        saveState();
        renderAll();
        closeModal("modal-guide");
        setMobilePane("builder");
        showToast(`「${wf.name}」を開きました`);
      }
    });

    els.slideDots.addEventListener("click", (e) => {
      const dot = e.target.closest("[data-slide-idx]");
      if (!dot) return;
      slideIndex = parseInt(dot.dataset.slideIdx, 10);
      renderGuideSlide();
    });
    els.btnSlidePrev.addEventListener("click", () => {
      if (slideIndex > 0) {
        slideIndex--;
        renderGuideSlide();
      }
    });
    els.btnSlideNext.addEventListener("click", () => {
      if (slideIndex < SLIDES.length - 1) {
        slideIndex++;
        renderGuideSlide();
      }
    });
    els.btnSlideTry.addEventListener("click", () => {
      const tmpl = CATALOG.templates[0];
      let wf = state.workflows.find((w) => w.templateId === tmpl.id);
      if (!wf) {
        wf = makeWorkflowFromTemplate(tmpl);
        state.workflows.push(wf);
      }
      state.activeId = wf.id;
      state.activeOutputTab = "run";
      els.runMaterial.value = tmpl.sampleInput || "";
      setMobilePane("output");
      saveState();
      renderAll();
      closeModal("modal-guide");
      runWorkflowNow();
      spotlightElement(els.runResult);
    });

    // モーダル閉じる
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll(".modal-backdrop").forEach((bg) => {
      bg.addEventListener("click", (e) => {
        if (e.target === bg) closeModal(bg.id);
      });
    });

    // キーボードショートカット
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllModals();
        els.moreMenu.hidden = true;
        els.btnMore.setAttribute("aria-expanded", "false");
        return;
      }
      if (!els.modalGuide.hidden) {
        if (e.key === "ArrowRight" && slideIndex < SLIDES.length - 1) {
          slideIndex++;
          renderGuideSlide();
        } else if (e.key === "ArrowLeft" && slideIndex > 0) {
          slideIndex--;
          renderGuideSlide();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.target.closest("input, textarea")) {
        e.preventDefault();
        if (e.shiftKey) doRedo();
        else doUndo();
      }
    });
  }

  // 初期化（デジタル庁 DADS 準拠：ユーザー押下なしの自動モーダルは表示せず、実画面＋3ステップバーを即表示）
  initTheme();
  bindEvents();
  renderAll();
})();
