// One column, no photo, no icons: for job portals. Same content files as the designed CV.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
mkdirSync(".out", { recursive: true });
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const plain = (s) => s.replace(/ • /g, ", ");
const b = await chromium.launch();
for (const [lang, out] of [["vi", "Le-Ngoc-Ha-AI-Engineer-ATS"], ["en", "Le-Ngoc-Ha-AI-Engineer-EN-ATS"]]) {
  const c = JSON.parse(readFileSync(`content.${lang}.json`, "utf8"));
  const H = lang === "vi" ? { "Professional Summary": "Tóm tắt (Summary)", Skills: "Kỹ năng (Skills)", "Professional Experience": "Kinh nghiệm làm việc (Work Experience)", Projects: "Dự án (Projects)", Education: "Học vấn (Education)", Languages: "Ngoại ngữ (Languages)" } : {};
  const [p1] = c.pages; const f = (col, h) => { const x = col.find((k) => k.heading === h); if (!x) throw Error(h); return x; };
  const entry = (e) => `<div class="e"><h3>${esc(e.title)}${e.org ? "" : ` <span class="m" style="font-weight:400">| ${esc(e.period)}</span>`}</h3>${e.org ? `<p class="m">${esc(e.org)} | ${esc(e.period)}</p>` : ""}${(e.text ?? e.notes ?? []).map((t) => `<p>${md(t)}</p>`).join("")}${e.bullets ? `<ul>${e.bullets.map((t) => (t.startsWith("# ") ? `<li class="g">${md(t.slice(2))}</li>` : `<li>• ${md(t)}</li>`)).join("")}</ul>` : ""}${e.tags ? `<p class="m">${esc(plain(e.tags))}</p>` : ""}</div>`;
  const sec = (h, body) => `<section><h2>${H[h] ?? h}</h2>${body}</section>`;
  const skills = [[p1, "AI Stack"], [p1, "Backend Stack"], [p1, "Frontend Stack"], [p1, "Cloud & DevOps"]].map(([p, h]) => `<p><b>${esc(h.replace(" Stack", ""))}:</b> ${esc(plain(f(p.sidebar, h).rows.join(", ")))}</p>`).join("");
  const contact = f(p1.sidebar, "Contact").items.map((i) => { const t = i.icon === "linkedin" ? decodeURI(i.href).replace(/^https:\/\/www\.|\/$/g, "") : i.text; return i.href ? `<a href="${i.href}">${esc(t)}</a>` : esc(t); }); const line = (x) => x.join(" | "); const contactHtml = line(contact.slice(0, 3)) + "<br>" + line(contact.slice(3));
  const html = `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${esc(c.documentTitle)}</title><style>
@page{size:A4;margin:10mm 14mm}*{box-sizing:border-box}body{font:9.8pt/1.25 Arial,sans-serif;color:#111;margin:0}
h1{font-size:20pt;margin:0;line-height:1.25}.h{font-size:12pt;margin:1pt 0 3pt}a{color:inherit;text-decoration:none}
h2{font-size:12pt;margin:7pt 0 3pt;border-bottom:1px solid #888;padding-bottom:2pt;break-after:avoid}h3{font-size:10.5pt;margin:0;break-after:avoid}
p{margin:0 0 2pt}.m{color:#444}.e{margin-bottom:5pt}section .e .m{break-after:avoid}ul{margin:2pt 0 0;padding-left:9pt;list-style:none}li{text-indent:-7pt}li{margin-bottom:2.4pt;break-inside:avoid}.g{list-style:none;margin-left:-9pt;text-indent:0;font-weight:700;margin-top:4pt}</style>
<h1>${esc(c.name)}</h1><p class="h">${esc(c.headline)}</p><p>${contactHtml}</p>
${sec("Professional Summary", f(p1.main, "Professional Summary").paragraphs.map((t) => `<p>${md(t)}</p>`).join(""))}
${sec("Skills", skills)}
${sec("Professional Experience", f(p1.main, "Professional Experience").entries.map(entry).join(""))}
${sec("Projects", f(p1.main, "Selected Projects").entries.map(entry).join(""))}
${sec("Education", f(p1.main, "Education").entries.map(entry).join(""))}
${sec("Languages", `<p>${esc(f(p1.sidebar, "Languages").rows.join(", "))}</p>`)}</html>`;
  const file = `.out/${out}.html`; writeFileSync(file, html);
  const p = await b.newPage(); await p.goto(pathToFileURL(file).href); await p.pdf({ path: `${out}.pdf`, preferCSSPageSize: true, tagged: true }); await p.close();
}
await b.close();
