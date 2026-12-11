// dandori 書き出し・読み込み・検証エンジン（ブラウザ & Node.js 共通）
// 仕様正本: cronosevar-plugins/plugins/dandori/skills/dandori/references/format.md
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.DandoriExporter = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const QUOTE_END_CHARS = new Set("うくすつぬふむゆるぐずづぶぷにへ".split(""));

  const KIND_INFO = {
    trigger: {
      id: "trigger",
      label: "起動",
      hint: "始める合図",
      placeholder: "例：毎朝、仕事を始める前に始める。",
      defaultName: "手で始める",
    },
    input: {
      id: "input",
      label: "受け取る",
      hint: "文章・アプリを読む",
      placeholder: "例：対象のメモやメールを貼ってもらう。",
      defaultName: "材料を受け取る",
    },
    ai: {
      id: "ai",
      label: "AIで処理",
      hint: "分類・要約・下書き",
      placeholder: "例：要点を3つに分け、200字以内でまとめる。",
      defaultName: "内容を整理する",
    },
    branch: {
      id: "branch",
      label: "分ける",
      hint: "条件で分岐",
      placeholder: "例：急ぎのものは手順5へ、それ以外は手順6へ進む。",
      defaultName: "条件で分ける",
    },
    output: {
      id: "output",
      label: "出力",
      hint: "表・下書きを返す",
      placeholder: "例：表と要点をまとめて出す。送信はしない。",
      defaultName: "結果を出す",
    },
  };

  const KIND_LABEL_TO_ID = Object.fromEntries(
    Object.values(KIND_INFO).map((k) => [k.label, k.id])
  );

  const BASE_SKILL_RULES = [
    "- 手順ごとに見出しを付けて結果を出す。",
    "- 「受け取る」の手順では、材料が届くまで先に進まない。",
    "- 「分ける」の手順では、どちらに進んだかと理由を1行で書く。",
    "- 足りない情報は推測で埋めず、質問する。",
  ];

  const APP_SKILL_EXTRA_RULE =
    "- アプリに書き込む手順（送信・投稿・予定やファイルの作成など）は、" +
    "実行する前に内容を見せて確認を取る。決まった時刻に人のいないまま動くときは、" +
    "書き込まずに下書きまでで止める。";

  const APPS_SKILL_FOOTER =
    "使う前に、これらのアプリを Claude につないでおく" +
    "（claude.ai ではコネクタ、Claude Code ではプラグインか MCP サーバー）。" +
    "つながっていないときは、そのアプリの手順の材料を貼ってもらう。";

  function sanitizeSkillName(raw) {
    const cleaned = String(raw || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64);
    return cleaned || "my-workflow";
  }

  function sanitizeWorkflowName(raw) {
    const cleaned = String(raw || "")
      .trim()
      .replace(/:/g, "：")
      .replace(/#/g, "＃")
      .replace(/"/g, "”");
    return cleaned || "新しいワークフロー";
  }

  function getUsedApps(steps, appsList) {
    const map = new Map((appsList || []).map((a) => [a.name, a]));
    const seen = new Set();
    const used = [];
    for (const step of steps || []) {
      const appName = (step.app || "").trim();
      if (appName && !seen.has(appName)) {
        seen.add(appName);
        used.push(
          map.get(appName) || {
            name: appName,
            connect: `Claude で「${appName}」をつなぐ`,
          }
        );
      }
    }
    return used;
  }

  function formatPromptLines(promptText) {
    const lines = String(promptText || "")
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((l) => l.trimEnd())
      .filter((l, idx, arr) => !(l === "" && arr.length === 1));
    if (lines.length === 0) {
      return ["   （ここに Claude への指示を書く）"];
    }
    return lines.map((l) => (l ? `   ${l}` : ""));
  }

  function extractBranchTargets(promptText, totalSteps) {
    const matches = String(promptText || "").matchAll(/手順\s*([0-9０-９]+)/g);
    const out = [];
    const seen = new Set();
    for (const m of matches) {
      const num = parseInt(
        m[1].replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0)),
        10
      );
      if (!Number.isNaN(num) && !seen.has(num)) {
        seen.add(num);
        out.push({ num, valid: num >= 1 && num <= totalSteps });
      }
    }
    return out;
  }

  function validateWorkflow(workflow, appsList) {
    const issues = [];
    const steps = workflow.steps || [];
    const rawName = String(workflow.name || "").trim();
    const rawSkill = String(workflow.skillName || "").trim();

    if (!rawName) {
      issues.push({ level: "error", message: "ワークフローの名前を入力してください。" });
    }
    if (/[:#"]/.test(rawName)) {
      issues.push({
        level: "warn",
        message: "名前に半角の : # \" が含まれています（書き出し時に全角へ自動変換します）。",
      });
    }
    const reserved = new Set(["loop", "schedule", "init", "review", "help", "memory"]);
    if (reserved.has(rawSkill.toLowerCase())) {
      issues.push({
        level: "warn",
        message: `スキル名「${rawSkill}」は Claude Code の予約語と同じです。別の名前をおすすめします。`,
      });
    }
    if (steps.length === 0) {
      issues.push({ level: "error", message: "手順を1つ以上追加してください。" });
      return issues;
    }
    if (steps.length > 9) {
      issues.push({
        level: "warn",
        message: `手順が ${steps.length} 個あります（推奨は9個まで。長い場合は2つに分けると安定します）。`,
      });
    }
    if (steps[0].kind !== "trigger") {
      issues.push({ level: "warn", message: "手順1は「起動」にすると流れが安定します。" });
    }
    if (steps[steps.length - 1].kind !== "output") {
      issues.push({ level: "warn", message: "最後の手順は「出力」にすると結果の形が揃います。" });
    }

    const appMap = new Map((appsList || []).map((a) => [a.name, a]));
    steps.forEach((step, idx) => {
      const num = idx + 1;
      if (!String(step.name || "").trim()) {
        issues.push({ level: "warn", message: `手順${num}の名前が空です。` });
      }
      if (!String(step.prompt || "").trim()) {
        issues.push({ level: "warn", message: `手順${num}の「Claude への指示」が空です。` });
      }
      if (step.kind === "branch") {
        const targets = extractBranchTargets(step.prompt, steps.length);
        if (targets.length === 0) {
          issues.push({
            level: "info",
            message: `手順${num}（分ける）に「手順5へ」のような行き先番号を入れると迷わず動きます。`,
          });
        } else {
          for (const t of targets) {
            if (!t.valid) {
              issues.push({
                level: "error",
                message: `手順${num}（分ける）の行き先「手順${t.num}」が存在しません（全${steps.length}手順）。`,
              });
            }
          }
        }
      }
      if (step.app) {
        const info = appMap.get(step.app);
        if (info && info.readOnly && step.kind === "output") {
          issues.push({
            level: "warn",
            message: `手順${num}：${step.app} は現在「読むだけ」対応です。出力は下書き表示にするのが安全です。`,
          });
        } else if (
          info &&
          info.draftOnly &&
          step.kind === "output" &&
          !/下書き|公開はしない|公開しない/.test(String(step.prompt || ""))
        ) {
          issues.push({
            level: "warn",
            message: `手順${num}：${step.app} は公式投稿 API が無いため、下書き作成まで（「公開はしない」と明記）にしてください。`,
          });
        }
      }
    });

    return issues;
  }

  function generateSkillMarkdown(workflow, appsList) {
    const wfName = sanitizeWorkflowName(workflow.name);
    const skillName = sanitizeSkillName(workflow.skillName);
    const steps = workflow.steps || [];
    const usedApps = getUsedApps(steps, appsList);

    const lastChar = wfName.slice(-1);
    const headName = QUOTE_END_CHARS.has(lastChar) ? `「${wfName}」` : wfName;
    const description =
      `${headName}を、決まった手順で進めるワークフロー。` +
      `ユーザーが「${wfName}」をしたいと言ったとき、/${skillName} で呼ばれたときに使う。`;

    const lines = [
      "---",
      `name: ${skillName}`,
      `description: ${description}`,
      "---",
      "",
      `# ${wfName}`,
      "",
      "## 手順",
      "",
    ];

    steps.forEach((step, idx) => {
      const kindLabel = (KIND_INFO[step.kind] && KIND_INFO[step.kind].label) || "AIで処理";
      const appName = (step.app || "").trim();
      const meta = appName ? `${kindLabel}・${appName}` : kindLabel;
      const stepTitle = String(step.name || "").trim() || `手順${idx + 1}`;
      lines.push(`${idx + 1}. **${stepTitle}**（${meta}）`);
      for (const pl of formatPromptLines(step.prompt)) {
        lines.push(pl);
      }
    });

    if (usedApps.length > 0) {
      lines.push("");
      lines.push("## 使うアプリ");
      lines.push("");
      for (const app of usedApps) {
        lines.push(`- ${app.name}：${app.connect}`);
      }
      lines.push("");
      lines.push(APPS_SKILL_FOOTER);
    }

    lines.push("");
    lines.push("## 進め方");
    lines.push("");
    for (const rule of BASE_SKILL_RULES) {
      lines.push(rule);
    }
    if (usedApps.length > 0) {
      lines.push(APP_SKILL_EXTRA_RULE);
    }

    return lines.join("\n") + "\n";
  }

  function generateChatPrompt(workflow, appsList, sampleMaterial) {
    const wfName = sanitizeWorkflowName(workflow.name);
    const steps = workflow.steps || [];
    const usedApps = getUsedApps(steps, appsList);

    const lines = [
      "あなたは次のワークフローを、手順の順番どおりに進めるアシスタントです。",
      "",
      `# ワークフロー：${wfName}`,
      "",
      "## 手順",
    ];

    steps.forEach((step, idx) => {
      const kindLabel = (KIND_INFO[step.kind] && KIND_INFO[step.kind].label) || "AIで処理";
      const appName = (step.app || "").trim();
      const meta = appName ? `${kindLabel}・${appName}` : kindLabel;
      const stepTitle = String(step.name || "").trim() || `手順${idx + 1}`;
      lines.push(`${idx + 1}. 【${meta}】${stepTitle}`);
      for (const pl of formatPromptLines(step.prompt)) {
        lines.push(pl);
      }
    });

    if (usedApps.length > 0) {
      lines.push("");
      lines.push("## 使うアプリ");
      for (const app of usedApps) {
        lines.push(`- ${app.name}`);
      }
      lines.push("");
      lines.push(
        "アプリの手順は、この Claude につないだアプリ（コネクタ）で行ってください。" +
          "つながっていないときは、その手順の材料を貼るよう私に頼んでください。"
      );
    }

    lines.push("");
    lines.push("## 進め方");
    lines.push("- 手順ごとに「手順1」のように見出しを付けて結果を出してください。");
    lines.push("- 「受け取る」の手順では、材料が届くまで先に進まないでください。");
    lines.push("- 「分ける」の手順では、どちらに進んだかと理由を1行で書いてください。");
    lines.push("- 足りない情報があれば、推測で埋めずに質問してください。");
    if (usedApps.length > 0) {
      lines.push(
        "- アプリに書き込む手順（送信・投稿・予定やファイルの作成など）は、" +
          "実行する前に内容を見せて私の確認を取ってください。"
      );
    }

    if (sampleMaterial && String(sampleMaterial).trim()) {
      lines.push("");
      lines.push("## 今回の材料");
      lines.push(String(sampleMaterial).trim());
      lines.push("");
      lines.push("上の材料を使って、手順1から最後まで進めてください。");
    } else {
      lines.push("");
      lines.push("まず、手順1から始めてください。");
    }

    return lines.join("\n");
  }

  function generateSchedulePrompt(workflow) {
    const skillName = sanitizeSkillName(workflow.skillName);
    const wfName = sanitizeWorkflowName(workflow.name);
    const inputSteps = (workflow.steps || []).filter((s) => s.kind === "input");
    const sourceHint =
      inputSteps.length > 0
        ? inputSteps
            .map((s) => (s.app ? `${s.app}（${s.name}）` : s.name))
            .join("、")
        : "指定したフォルダまたはファイル";

    return [
      `/${skillName} を、人のいない自動実行として最後まで進めてください。`,
      `- 「受け取る」の材料：${sourceHint}。材料が無ければ「今回は材料なし」と書いて終える。`,
      "- 質問や確認が要るところでは止まらず、「要確認」として結果の最後にまとめる。",
      `- 結果の置き場所：reports/YYYY-MM-DD-${skillName}.md（日付入りの新しいファイル。既存のファイルは上書きしない）。`,
      "- メール送信・投稿・削除・支払いなど外に出る操作はしない。アプリへは読むだけで、書き込み（送信・投稿・予定やファイルの作成）はしない。書き込む内容は下書きとして結果に書くまでで止める。",
      `（対象ワークフロー：${wfName}）`,
    ].join("\n");
  }

  function parseSkillMarkdown(markdownText) {
    const text = String(markdownText || "").replace(/\r\n/g, "\n").trim();
    const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n+([\s\S]*)$/);
    const body = fmMatch ? fmMatch[2] : text;
    const fm = fmMatch ? fmMatch[1] : "";

    const skillMatch = fm.match(/^name:\s*(.+)$/m);
    const titleMatch = body.match(/^# (.+)$/m);
    const stepsMatch = body.match(/## 手順\n+([\s\S]*?)(?:\n+## |$)/);

    if (!stepsMatch) {
      throw new Error("「## 手順」が見つかりません。dandori 形式の SKILL.md を貼ってください。");
    }

    const steps = [];
    let current = null;
    for (const line of stepsMatch[1].split("\n")) {
      const hm = line.match(/^(\d+)\.\s+\*\*(.+?)\*\*（(.+?)）$/);
      if (hm) {
        if (current) {
          current.prompt = current._lines.join("\n").trimEnd();
          delete current._lines;
          steps.push(current);
        }
        const meta = hm[3];
        let kindLabel = meta;
        let appName = "";
        if (meta.includes("・")) {
          const idx = meta.indexOf("・");
          kindLabel = meta.slice(0, idx);
          appName = meta.slice(idx + 1);
        }
        current = {
          kind: KIND_LABEL_TO_ID[kindLabel] || "ai",
          name: hm[2].trim(),
          app: appName.trim(),
          _lines: [],
        };
      } else if (current) {
        if (line.startsWith("   ")) {
          current._lines.push(line.slice(3));
        } else if (line.trim() === "") {
          current._lines.push("");
        } else {
          current._lines.push(line.trim());
        }
      }
    }
    if (current) {
      current.prompt = current._lines.join("\n").trimEnd();
      delete current._lines;
      steps.push(current);
    }

    if (steps.length === 0) {
      throw new Error("手順を読み取れませんでした。「1. **手順名**（種類）」の形式か確認してください。");
    }

    return {
      name: titleMatch ? titleMatch[1].trim() : "読み込んだワークフロー",
      skillName: skillMatch ? sanitizeSkillName(skillMatch[1]) : "imported-workflow",
      steps,
    };
  }

  return {
    KIND_INFO,
    KIND_LABEL_TO_ID,
    sanitizeSkillName,
    sanitizeWorkflowName,
    getUsedApps,
    extractBranchTargets,
    validateWorkflow,
    generateSkillMarkdown,
    generateChatPrompt,
    generateSchedulePrompt,
    parseSkillMarkdown,
  };
});
