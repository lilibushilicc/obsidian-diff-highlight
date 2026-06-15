var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

var diff_exports = {};
__export(diff_exports, {
  default: () => DiffHighlightPlugin
});
module.exports = __toCommonJS(diff_exports);
var import_obsidian = require("obsidian");

var DiffHighlightPlugin = class extends import_obsidian.Plugin {
  async onload() {
    try {
      console.log("Diff Highlight: loading");
      await this.loadSettings();
      this.addSettingTab(new DiffSettingTab(this.app, this));
      this.registerMarkdownPostProcessor(async (el, ctx) => {
        await this.processBlock(el, ctx);
      });
      this.applyStyles();
      console.log("Diff Highlight: loaded");
    } catch (e) { console.error("Diff Highlight plugin error:", e); }
  }
  onunload() {
    var s = document.getElementById("dh-styles");
    if (s) s.remove();
  }
  async processBlock(el, ctx) {
    try {
      var codeEl = el.querySelector("pre > code");
      if (!codeEl) return;
      var cls = codeEl.className;
      var lang = null;
      var m = cls.match(/language-diff-(\w+)/);
      if (m) lang = m[1];
      if (!lang) {
        for (var a in (this.settings.aliases || {})) {
          if (cls.includes("language-" + a)) { lang = this.settings.aliases[a]; break; }
        }
      }
      if (!lang) return;
      var pre = codeEl.parentElement;
      var sectionInfo = ctx.getSectionInfo(pre || codeEl);
      if (!sectionInfo) return;
      var allLines = sectionInfo.text.split("\n");
      if (sectionInfo.lineEnd <= sectionInfo.lineStart + 1) return;
      var sourceLines = [];
      for (var i = sectionInfo.lineStart + 1; i < sectionInfo.lineEnd; i++) {
        sourceLines.push(allLines[i]);
      }
      var source = sourceLines.join("\n");
      if (!source) return;
      var loadFn = import_obsidian.loadPrism;
      if (typeof loadFn !== "function") return;
      var prism = await loadFn();
      if (!prism || !prism.languages) return;
      var langDef = prism.languages[lang];
      if (!langDef) { this.renderPlainDiff(codeEl, source); return; }
      var lines = source.split("\n");
      var cleanLines = lines.map(function(l) { return l.replace(/^[+-]/, ""); });
      var cleanSource = cleanLines.join("\n");
      var hlHtml = prism.highlight(cleanSource, langDef, lang);
      var hlLines = this.splitLines(hlHtml);
      var n = Math.max(lines.length, hlLines.length);
      var out = "";
      for (var i = 0; i < n; i++) {
        var o = i < lines.length ? lines[i] : "";
        var h = i < hlLines.length ? hlLines[i] : "";
        if (o[0] === "+") {
          out += '<span class="token inserted">+' + h + '</span>';
        } else if (o[0] === "-") {
          out += '<span class="token deleted">-' + h + '</span>';
        } else {
          out += h;
        }
        if (i < n - 1) out += "\n";
      }
      codeEl.classList.add("language-" + lang);
      codeEl.innerHTML = out;
    } catch(e) { console.error("DH error:", e); }
  }
  renderPlainDiff(codeEl, source) {
    var lines = source.split("\n");
    var out = "";
    for (var i = 0; i < lines.length; i++) {
      var o = lines[i];
      if (o[0] === "+") {
        out += '<span class="token inserted">' + this.esc(o) + '</span>';
      } else if (o[0] === "-") {
        out += '<span class="token deleted">' + this.esc(o) + '</span>';
      } else {
        out += this.esc(o);
      }
      if (i < lines.length - 1) out += "\n";
    }
    codeEl.innerHTML = out;
  }
  splitLines(html) {
    var r = [], c = "", i = 0;
    while (i < html.length) {
      if (html[i] === "<") { var e = html.indexOf(">", i); if (e < 0) break; c += html.slice(i, e + 1); i = e + 1; }
      else if (html[i] === "\n") { r.push(c); c = ""; i++; }
      else { c += html[i]; i++; }
    }
    if (c) r.push(c);
    return r;
  }
  esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  applyStyles() {
    if (document.getElementById("dh-styles")) return;
    var s = document.createElement("style");
    s.id = "dh-styles";
    s.innerHTML = `
      pre > code.language-diff .token.deleted:not(.prefix),
      pre > code[class*="language-diff-"] .token.deleted:not(.prefix) {
        background-color: rgba(255,82,82,0.15) !important;
        border-left: 3px solid #da3633 !important;
        display: block !important;
      }
      pre > code.language-diff .token.inserted:not(.prefix),
      pre > code[class*="language-diff-"] .token.inserted:not(.prefix) {
        background-color: rgba(0,200,83,0.15) !important;
        border-left: 3px solid #2ea043 !important;
        display: block !important;
      }
    `;
    document.head.appendChild(s);
  }
  async loadSettings() { this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData()); }
  async saveSettings() { await this.saveData(this.settings); }
};

var DEFAULT_SETTINGS = {
  aliases: {
    "javad": "java",
    "cd": "c",
    "htmld": "html",
    "tsd": "typescript",
    "jsd": "javascript",
    "pyd": "python",
    "god": "go",
    "rsd": "rust",
    "cppd": "cpp",
    "csd": "csharp",
    "sqld": "sql",
    "yamld": "yaml",
    "cssd": "css",
    "phpd": "php",
    "shd": "bash",
    "jsond": "json",
    "xmld": "xml"
  }
};

var DiffSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(a, p) { super(a, p); this.plugin = p; }
  display() {
    var el = this.containerEl;
    el.empty();
    el.createEl("h2", { text: "Diff Highlight - Language Aliases" });
    el.createEl("p", { text: 'Add shortcuts like "javad" → "java", then write ```javad for diff + Java highlighting.' });
    var map = this.plugin.settings.aliases || {};
    var row = el.createDiv();
    row.style.cssText = "display:flex;gap:8px;margin-bottom:12px;align-items:end";
    new import_obsidian.Setting(row).setName("Alias").addText(function(t) { t.setPlaceholder("e.g. gd").inputEl.style.width = "100px"; this.newAliasInput = t; }.bind(this));
    new import_obsidian.Setting(row).setName("Language").addText(function(t) { t.setPlaceholder("e.g. go").inputEl.style.width = "100px"; this.newLangInput = t; }.bind(this));
    var btn = row.createEl("button", { text: "Add", cls: "mod-cta" });
    btn.onclick = function() {
      var a = this.newAliasInput.getValue().trim();
      var l = this.newLangInput.getValue().trim();
      if (!a || !l) return;
      map[a] = l;
      this.plugin.settings.aliases = Object.assign({}, map);
      this.plugin.saveSettings();
      this.display();
    }.bind(this);
    el.createEl("h3", { text: "Current Aliases" });
    if (!Object.keys(map).length) { el.createEl("p", { text: "No aliases yet." }); return; }
    for (var a of Object.keys(map).sort()) {
      (function(alias, lang) {
        var s = new import_obsidian.Setting(el).setName(alias).setDesc("→ " + lang + ' (```' + alias + ")");
        s.addButton(function(b) {
          b.setIcon("trash").onClick(function() {
            delete map[alias];
            this.plugin.settings.aliases = Object.assign({}, map);
            this.plugin.saveSettings();
            this.display();
          }.bind(this));
        }.bind(this));
      }.bind(this))(a, map[a]);
    }
  }
};
