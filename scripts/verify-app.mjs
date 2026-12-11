#!/usr/bin/env node
/**
 * dandori アプリ本体の自動検証テスト
 * - 18アプリ定義とアイコン実在確認
 * - format.md 準拠（cronosevar-plugins 正本テンプレート4件との1文字単位完全一致）
 * - SKILL.md 逆インポートのラウンドトリップ一致
 * - チャット版 / 定期実行プロンプト / バリデーション検証
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const catalog = require(path.join(ROOT, "app", "data", "catalog.js"));
const ex = require(path.join(ROOT, "app", "exporter.js"));

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log("dandori アプリ自動テスト開始...");

test("25アプリ（SNS 7種含む）が定義され、すべてのアイコンファイルが存在する", () => {
  assert.equal(catalog.apps.length, 25);
  for (const app of catalog.apps) {
    const iconPath = path.join(ROOT, "assets", "icons", app.icon);
    assert.ok(fs.existsSync(iconPath), `アイコン不足: ${app.icon}`);
    assert.ok(app.connect.length > 0, `つなぎ方不足: ${app.name}`);
    assert.ok(!app.name.includes("LINE "), "LINE公式アカウントに不要なスペースが入っています");
  }
  const snsNames = ["X", "Instagram", "Threads", "YouTube", "TikTok", "Facebook", "note"];
  for (const name of snsNames) {
    const app = catalog.apps.find((a) => a.name === name);
    assert.ok(app, `SNS アプリ不足: ${name}`);
    assert.equal(app.category, "SNS");
    assert.equal(app.hasOfficialConnector, false);
  }
  const noteApp = catalog.apps.find((a) => a.name === "note");
  assert.equal(noteApp.draftOnly, true);
});

test("4つのひな形が存在し、各ひな形に sampleInput がある", () => {
  assert.equal(catalog.templates.length, 4);
  for (const t of catalog.templates) {
    assert.ok(t.steps.length >= 4 && t.steps.length <= 9);
    assert.ok(t.sampleInput && t.sampleInput.length > 20, `sampleInput 不足: ${t.id}`);
  }
});

const pluginTemplatesDir = path.resolve(
  ROOT,
  "..",
  "cronosevar-plugins",
  "plugins",
  "dandori",
  "skills",
  "dandori",
  "templates"
);

if (fs.existsSync(pluginTemplatesDir)) {
  for (const tmpl of catalog.templates) {
    test(`本格版テンプレート ${tmpl.id}.md と SKILL.md 書き出しが一字一句完全一致する`, () => {
      const expected = fs.readFileSync(path.join(pluginTemplatesDir, `${tmpl.id}.md`), "utf-8");
      const actual = ex.generateSkillMarkdown(tmpl, catalog.apps);
      assert.equal(actual, expected);
    });
  }
}

for (const tmpl of catalog.templates) {
  test(`SKILL.md 逆インポートのラウンドトリップ一致 (${tmpl.id})`, () => {
    const md1 = ex.generateSkillMarkdown(tmpl, catalog.apps);
    const parsed = ex.parseSkillMarkdown(md1);
    const md2 = ex.generateSkillMarkdown(parsed, catalog.apps);
    assert.equal(md2, md1);
  });
}

test("末尾文字による description「」囲みルールが正しく動く", () => {
  const wfQuote = {
    name: "週報を作る",
    skillName: "weekly-report",
    steps: [
      { kind: "trigger", name: "手で始める", app: "", prompt: "金曜夕方に開始。" },
      { kind: "output", name: "出力", app: "", prompt: "箇条書きで出す。" },
    ],
  };
  const mdQuote = ex.generateSkillMarkdown(wfQuote, catalog.apps);
  assert.ok(mdQuote.includes("description: 「週報を作る」を、決まった手順で進めるワークフロー。"));

  const wfPlain = { ...wfQuote, name: "週報の作成" };
  const mdPlain = ex.generateSkillMarkdown(wfPlain, catalog.apps);
  assert.ok(mdPlain.includes("description: 週報の作成を、決まった手順で進めるワークフロー。"));
});

test("アプリ連携時のチャット版出力と材料埋め込みが正しい", () => {
  const morning = catalog.templates.find((t) => t.id === "morning-brief");
  const chatNoMat = ex.generateChatPrompt(morning, catalog.apps);
  assert.ok(chatNoMat.includes("## 使うアプリ"));
  assert.ok(chatNoMat.includes("【受け取る・Google カレンダー】"));
  assert.ok(chatNoMat.includes("まず、手順1から始めてください。"));

  const chatWithMat = ex.generateChatPrompt(morning, catalog.apps, "テスト材料です");
  assert.ok(chatWithMat.includes("## 今回の材料\nテスト材料です"));
  assert.ok(chatWithMat.includes("上の材料を使って、手順1から最後まで進めてください。"));
});

test("定期実行プロンプトが安全ルールを含んで生成される", () => {
  const morning = catalog.templates.find((t) => t.id === "morning-brief");
  const sched = ex.generateSchedulePrompt(morning);
  assert.ok(sched.startsWith("/morning-brief を、人のいない自動実行として最後まで進めてください。"));
  assert.ok(sched.includes("下書きとして結果に書くまでで止める"));
});

test("バリデーションが存在しない分岐番号・Microsoft 365 書き込み・note 自動公開を検知する", () => {
  const badWf = {
    name: "テスト:危険",
    skillName: "schedule",
    steps: [
      { kind: "trigger", name: "開始", app: "", prompt: "開始" },
      { kind: "branch", name: "分岐", app: "", prompt: "急ぎは手順9へ" },
      { kind: "output", name: "送信", app: "Microsoft 365", prompt: "送る" },
    ],
  };
  const issues = ex.validateWorkflow(badWf, catalog.apps);
  assert.ok(issues.some((i) => i.level === "error" && i.message.includes("手順9")));
  assert.ok(issues.some((i) => i.level === "warn" && i.message.includes("Microsoft 365")));
  assert.ok(issues.some((i) => i.level === "warn" && i.message.includes("予約語")));

  const badNoteWf = {
    name: "note自動投稿テスト",
    skillName: "note-auto",
    steps: [
      { kind: "trigger", name: "開始", app: "", prompt: "開始" },
      { kind: "output", name: "記事公開", app: "note", prompt: "そのまま記事を公開する。" },
    ],
  };
  const noteIssues = ex.validateWorkflow(badNoteWf, catalog.apps);
  assert.ok(noteIssues.some((i) => i.level === "warn" && i.message.includes("note")));

  const safeNoteWf = {
    ...badNoteWf,
    steps: [
      { kind: "trigger", name: "開始", app: "", prompt: "開始" },
      { kind: "output", name: "記事の下書きを作る", app: "note", prompt: "見出しと本文の下書きを作る。公開はしない。" },
    ],
  };
  const safeIssues = ex.validateWorkflow(safeNoteWf, catalog.apps);
  assert.ok(!safeIssues.some((i) => i.level === "warn" && i.message.includes("note")));
});

test("SNS 連携ひな形 (one-source-three-posts) が X のつなぎ方と安全ルールを書き出す", () => {
  const snsTmpl = catalog.templates.find((t) => t.id === "one-source-three-posts");
  const md = ex.generateSkillMarkdown(snsTmpl, catalog.apps);
  assert.ok(md.includes("## 使うアプリ"));
  assert.ok(md.includes("- X："));
  assert.ok(md.includes("（受け取る・X）"));
  assert.ok(md.includes("（出力・X）"));
  assert.ok(md.includes("実行する前に内容を見せて確認を取る"));
});

console.log(`\n全 ${passed} 件のテストに合格しました。`);
