"use client";

import { useRef, useState, type ReactNode } from "react";
import { EN_DECISIONS } from "@/i18n/en";
import { useLocale } from "@/i18n/LocaleProvider";
import type {
  DecisionCopy,
  DecisionStatus,
  DecisionsCopy,
  HighlightCopy,
} from "@/i18n/types";
import { cn } from "@/lib/utils";
import { WindowLink } from "./WindowLink";

/**
 * Body of the "Leadership & Technical Decisions" window — the chrome comes from
 * `WindowFrame`.
 *
 * A NEW window with no counterpart on the live site. The Notes dock icon used to
 * open About; it opens this instead, and About stays reachable from its own
 * desktop folder.
 *
 * Laid out as a two-pane browser on request: a grouped list on the left, the
 * selected entry on the right, the way a notes app arranges things. That suits
 * this content better than the accordion it replaces — fifteen entries across
 * three kinds is a lot to scroll past, and a list makes the whole set visible at
 * once while the pane carries one record at full length.
 *
 * The two groups mirror the CV's own two sections — LEADERSHIP and TECHNICAL
 * DECISIONS — and carry its Vietnamese text VERBATIM, on request
 * (the CV's source is `cv/content.vi.json`). The option lists and most
 * consequence lists have no CV counterpart; that wording is our own Vietnamese
 * rendering of the portfolio content this window used to carry in English.
 * The two cloud-migration decisions are not on the CV at all: they are taken
 * from the published AWS -> CMC Cloud article (see the note above them). A
 * third group of six working practices was removed with the rename — it is in
 * git history.
 *
 * An entry whose article covers it ends with a link to that article
 * (`WRITE_UPS`), which opens it in the Writing window.
 *
 * The English is `EN_DECISIONS` in src/i18n/en.ts, with the same ids, picked
 * by locale.
 *
 * The decision log keeps the entry that did NOT ship. That is the point of
 * keeping one at all: a log with no rejections is a brag sheet, and "what did
 * you decide not to do" is the question this window exists to answer.
 */

type Highlight = HighlightCopy;
type Decision = DecisionCopy;
type Entry = Highlight | Decision;

const HIGHLIGHTS: readonly Highlight[] = [
  {
    kind: "highlight",
    id: "h-metrics",
    title: "Dẫn dắt bằng số liệu",
    period: "2025",
    org: "LMS · SAPP Academy",
    detail:
      "Ưu tiên các hạng mục tối ưu dựa trên dữ liệu đo đạc thực tế trên 15 trang: giảm 60% thời gian tải trang (15.2s → 6.1s), Lighthouse nhóm học viên 49 → 67, giảng viên 72 → 89.",
  },
  {
    kind: "highlight",
    id: "h-standards",
    title: "Đặt chuẩn kỹ thuật cho team",
    period: "2026",
    org: "Pipeline CI/CD · SAPP Academy",
    detail:
      "Thiết lập chuẩn code và bảo mật, tự động hóa kiểm tra trong CI/CD và trực tiếp review 100% Merge Request — để máy bắt lỗi lặp lại, con người tập trung vào kiến trúc và chất lượng.",
  },
  {
    kind: "highlight",
    id: "h-mentor",
    title: "Mentoring & phát triển kỹ sư trẻ",
    period: "2023 — 2025",
    org: "SAPP Academy · Tweet World Travel",
    detail:
      "Trực tiếp mentor 5 Junior Frontend, tập trung hướng dẫn cách phân tích và tự tìm lời giải thay vì đưa đáp án sẵn.",
  },
];

const DECISIONS: readonly Decision[] = [
  {
    kind: "decision",
    id: "d-ttfb",
    status: "Held",
    year: "2026",
    title: "Ưu tiên hiệu năng người dùng thay vì chỉ số server",
    upshot:
      "Chỉ số server đẹp lên rõ rệt nhưng trải nghiệm thực tế của người dùng không đổi, nên chưa triển khai.",
    context:
      "Một cải tiến giúp thời gian phản hồi server giảm 60ms → 3ms trên 20 trang. Tuy nhiên, đo lường thực tế cho thấy người dùng gần như không nhận thấy cải thiện.",
    options: [
      "Ship — cơ chế đã được chứng minh là hoạt động",
      "Ship sau một flag trên vài route ít rủi ro",
      "Giữ lại cho đến khi client boundary được đẩy xuống lá",
    ],
    chosen: 2,
    decision:
      "Tôi quyết định không triển khai, chuyển nguồn lực sang xử lý đúng điểm nghẽn ảnh hưởng đến trải nghiệm thực tế. Thay đổi vẫn nằm trong working tree cùng các số liệu đo bên cạnh.",
    consequences: [
      "Hai mươi route có thể static-generate, và thời gian phản hồi server trên các route chính giảm từ ~60ms xuống 3ms khi đo local.",
      "Nhưng một hook đọc search-params nằm trên đỉnh provider tree khiến toàn bộ bail out về client rendering, nội dung thật vẫn đến sau hydrate. Chỉ số server thay đổi; thứ người dùng phải chờ thì không.",
      "Một thay đổi tốt nhưng sai thứ tự. Nó sẽ ship sau khi client boundary được đẩy xuống lá — nếu không thì đó là cải thiện 15 lần trên một con số không người dùng nào cảm nhận được.",
    ],
  },
  {
    kind: "decision",
    id: "d-monorepo",
    status: "Shipped",
    year: "2025",
    title: "Gộp 4 sản phẩm vào một nền tảng chung",
    upshot:
      "Giảm công việc lặp lại, thống nhất chất lượng và giúp sản phẩm mới kế thừa ngay các chuẩn kỹ thuật và bảo mật.",
    context:
      "Bốn sản phẩm trước đây nằm ở bốn repository riêng, khiến các tính năng dùng chung phải triển khai lặp lại.",
    options: [
      "Các repo riêng với một package component được publish",
      "Một monorepo với task graph trên một lớp dùng chung",
      "Một ứng dụng duy nhất với feature flag theo từng khách hàng",
    ],
    chosen: 1,
    decision:
      "Tôi quyết định đưa về Monorepo với pnpm Workspace + Turborepo, tập trung hóa UI, editor và styles dùng chung.",
    consequences: [
      "App mới kế thừa lớp dùng chung và toàn bộ cổng bảo mật ngay từ ngày đầu, thay vì phải đàm phán cả hai sau này.",
      "Package không thay đổi được khôi phục từ cache, nên pipeline vẫn dùng tốt khi số app tăng lên.",
      "Lớp dùng chung trở thành nơi phải ra các quyết định code-splitting, vì đó là nơi những thứ nặng nhất sống.",
    ],
  },
  {
    kind: "decision",
    id: "d-editor",
    status: "Shipped",
    year: "2025",
    title: "Thay editor trả phí bằng giải pháp tự xây dựa trên Tiptap",
    upshot:
      "Một chi phí tăng theo quy mô học viên trở thành một lần đầu tư kỹ thuật.",
    context:
      "Editor cũ tính phí theo số lượng người dùng, khiến chi phí tăng theo quy mô học viên.",
    options: [
      "Gia hạn, và đàm phán số seat mỗi năm",
      "Giới hạn editor cho ít vai trò hơn để giữ số seat thấp",
      "Tự xây trên nền mã nguồn mở (Tiptap / ProseMirror)",
    ],
    chosen: 2,
    decision:
      "Tôi quyết định chuyển sang Tiptap, xây dựng và đóng gói thành package dùng chung trong Monorepo.",
    consequences: [
      "Chi phí license biến đổi trở thành chi phí kỹ thuật cố định, và chi tiêu hàng tháng giảm theo.",
      "Monorepo không còn load TinyMCE ở bất kỳ đâu.",
      "Đánh đổi: team chủ động toàn bộ việc phát triển và bảo trì editor, đổi lại giảm phụ thuộc nhà cung cấp và kiểm soát tốt hơn chi phí dài hạn.",
    ],
  },
  // The two below are NOT on the CV. Every sentence is taken from the
  // published article "Chuyển hạ tầng từ AWS sang CMC Cloud mà không thuê
  // thêm máy" (its TL;DR, "Vì sao phải chuyển", "Ở nhờ máy của phòng kế
  // toán", "Ba điều kế hoạch chưa biết", "Kết quả", "Những chỗ tôi sẽ làm
  // khác" and "Còn nợ"), condensed, with no figure the article does not
  // state. The article also says the technical lead approved the decision
  // points, which the entries keep.
  {
    kind: "decision",
    id: "d-cloud-host",
    status: "Shipped",
    year: "2026",
    title: "Ở nhờ máy sẵn có thay vì thuê máy riêng cho dev và GitLab",
    upshot:
      "Chi phí AWS của dev và GitLab về gần 0 mà không thuê thêm máy; đổi lại phải cách ly chặt để không làm chậm hệ thống kế toán.",
    context:
      "Dev và GitLab chạy trên hai máy EC2 riêng ở AWS, trong khi một máy CMC đang chạy hệ thống của phòng kế toán còn dư: CPU cao nhất mỗi ngày chỉ 2–7%. Phương án rẻ nhất cũng rủi ro nhất: dev làm hệ thống kế toán chậm thì phòng kế toán chịu.",
    options: [
      "VM riêng cho GitLab, như bản kế hoạch đầu của tôi, vì lo GitLab tranh cổng và chạy job build cạnh hệ thống kế toán",
      "Ở chung máy CMC sẵn có, với giới hạn tài nguyên cứng cho từng hệ thống",
    ],
    chosen: 1,
    decision:
      "Bản kế hoạch thứ hai đưa GitLab về chung máy với dev: tách cổng cho web và Git SSH, runner chạy một job một lúc; các điểm quyết định do trưởng nhóm kỹ thuật duyệt. Trước khi cài gì, tôi thống nhất với đội vận hành năm nguyên tắc: mỗi hệ thống một user riêng không có sudo; giới hạn cứng RAM, CPU, I/O; thiếu RAM thì GitLab bị tắt trước, rồi dev, hệ thống kế toán sau cùng; Docker rootless cài vào thư mục riêng; việc nặng phải báo trước. Số đo RAM 14 ngày cho thấy đỉnh thật chỉ khoảng 60% mức định xin, nên tôi xin bớt 20%.",
    consequences: [
      "Chi phí AWS của dev và GitLab về gần 0 từ 29/10; phía CMC không thuê thêm máy.",
      "Hai tuần theo dõi dev: không lần nào hết RAM, phòng kế toán không phản ánh hệ thống chậm.",
      "Đánh đổi: ở chung máy thì tiết kiệm nhưng dồn rủi ro. Thứ tự ưu tiên RAM bảo vệ hệ thống chính, còn phương án cho lúc chính máy đó hỏng thì vẫn đang làm.",
    ],
  },
  {
    kind: "decision",
    id: "d-econtract-db",
    status: "Shipped",
    year: "2026",
    title: "Đưa database e-contract về MySQL 8.4 cạnh app thay vì nâng cấp Aurora",
    upshot:
      "Cắt gần hết hoá đơn AWS của database này; production chỉ gián đoạn khoảng 2,5 phút.",
    context:
      "Database production của dịch vụ hợp đồng điện tử nằm trên một cluster Aurora còn chạy MySQL 5.7 đã hết hỗ trợ. Phần lớn hoá đơn của account AWS chứa nó là phí Extended Support, tăng giá từ 01/12/2026. App đã chạy trên CMC, chỉ database còn ở AWS.",
    options: [
      "Nâng Aurora lên MySQL 8: bỏ được phí Extended Support nhưng phải lên máy lớn hơn, ước chỉ cắt được một phần hoá đơn",
      "Chuyển về MySQL 8.4 trong Docker, cạnh app trên máy CMC sẵn có",
    ],
    chosen: 1,
    decision:
      "Tôi chọn hướng thứ hai: database chỉ còn nhận kết nối nội bộ, backup hằng ngày giữ 14 bản. Buổi chuyển chạy lúc 04:30, vì thống kê 60 ngày cho thấy khung 23:00–07:00 gần như không có giao dịch.",
    consequences: [
      "Gián đoạn khoảng 2,5 phút; 7/7 bảng khớp số dòng lẫn checksum.",
      "Account chứa Aurora giảm mạnh từ tháng 11, từ tháng 12 gần 0.",
      "Chỗ tôi sẽ làm khác: lệnh rollback chưa từng chạy thử trên production. Đường lùi chưa chạy thử vẫn là giả định.",
    ],
  },
];

/**
 * Entries that have a write-up in the Writing window, by id. Kept out of the
 * copy because a slug is the same in both languages (an article has one URL,
 * the Vietnamese one). Only entries whose article actually covers them:
 * h-metrics, h-mentor and d-ttfb have none, and get no link rather than a
 * loosely related one.
 */
const WRITE_UPS: Readonly<Record<string, string>> = {
  "h-standards": "so-tay-appsec-cho-frontend-gitleaks-trivy-semgrep",
  "d-monorepo": "ban-lms-theo-module-kien-truc-plugin-trong-monorepo-next-js",
  "d-editor": "khi-editor-tinh-tien-theo-so-hoc-vien-tu-dung-tiptap-thay-tinymce",
  "d-cloud-host": "chuyen-ha-tang-tu-aws-sang-cmc-cloud-ma-khong-thue-them-may",
  "d-econtract-db": "chuyen-ha-tang-tu-aws-sang-cmc-cloud-ma-khong-thue-them-may",
};

/** The chip text, exactly as the CV prints each state. */
const STATUS_LABEL: Record<DecisionStatus, string> = {
  Shipped: "Đã triển khai",
  Held: "Đã đo, chưa triển khai",
  Reverted: "Đã gỡ bỏ",
};

const VI_COPY: DecisionsCopy = {
  statusLabels: STATUS_LABEL,
  writeUpLabel: "Đọc bài viết",
  backLabel: "Quay lại",
  highlights: HIGHLIGHTS,
  decisions: DECISIONS,
};

interface Group {
  label: string;
  items: readonly Entry[];
}

/** Group labels follow the CV's own English section headers, in both languages. */
function groupsOf(copy: DecisionsCopy): readonly Group[] {
  return [
    { label: "Leadership", items: copy.highlights },
    { label: "Technical Decisions", items: copy.decisions },
  ];
}

/** The one line under each title in the list — a notes app's preview snippet. */
function previewOf(entry: Entry): string {
  switch (entry.kind) {
    case "highlight":
      return entry.detail;
    case "decision":
      return entry.upshot;
  }
}

function metaOf(entry: Entry, statusLabels: Record<DecisionStatus, string>): string {
  switch (entry.kind) {
    case "highlight":
      return `${entry.period} · ${entry.org}`;
    case "decision":
      return `${statusLabels[entry.status]} · ${entry.year}`;
  }
}

const GROUP_LABEL =
  "font-display px-3 pt-4 pb-1 text-[13px] leading-[18px] font-bold tracking-[-0.13px] text-black";
const ROW_TITLE =
  "font-display text-[12px] leading-[16px] font-medium tracking-[-0.12px]";
const ROW_META = "font-sans text-[11px] leading-[15px]";
const SECTION_LABEL =
  "font-sans text-[11px] leading-[15px] font-medium tracking-[0.14em] text-black/45";
const BODY_CLASS = "font-sans text-[12px] leading-[17.5px] text-black/70";
const CHIP_CLASS =
  "font-sans shrink-0 rounded-full border px-2 py-[2px] text-[11px] leading-[15px]";

/** Only the two non-shipped states earn a colour; shipped is the default. */
const STATUS_TONE: Record<DecisionStatus, string> = {
  Shipped: "border-black/10 text-black/55",
  Held: "border-[#b8860b]/30 text-[#8a6508]",
  Reverted: "border-[#b03a2e]/30 text-[#a03225]",
};

/**
 * The way out to an entry's article: a real link to `/writing/<slug>` whose
 * plain click opens the Writing window instead of leaving the desktop, the
 * same as a project card. On the English desktop it says the article is in
 * Vietnamese, because it is.
 */
function WriteUpLink({
  slug,
  label,
  onOpenWriting,
}: {
  slug: string;
  label: string;
  onOpenWriting: (slug: string) => void;
}) {
  return (
    <WindowLink
      href={`/writing/${slug}`}
      onOpen={() => onOpenWriting(slug)}
      className={cn(
        "font-sans mt-6 inline-flex items-center gap-1 rounded-full border border-black/15 px-3 py-[5px] text-[12px] leading-[16px] font-medium text-black",
        "transition-colors hover:border-black/30 hover:bg-black/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black/50",
      )}
    >
      {label}
      <span aria-hidden="true" className="text-black/45">
        ↗
      </span>
    </WindowLink>
  );
}

/**
 * One entry at full length. An h2, not the h1 it used to be: the window's own
 * title is the page's H1 on /decisions, and a page gets exactly one.
 */
function Detail({
  entry,
  statusLabels,
  writeUp,
}: {
  entry: Entry;
  statusLabels: Record<DecisionStatus, string>;
  /** The link to the entry's article, when it has one. */
  writeUp: ReactNode;
}) {
  if (entry.kind === "highlight") {
    return (
      <article>
        <p className={SECTION_LABEL}>
          {entry.period} · {entry.org}
        </p>
        <h2 className="font-display mt-2 text-[24px] leading-[30px] font-bold tracking-[-0.48px] text-black">
          {entry.title}
        </h2>
        <p className={cn(BODY_CLASS, "mt-4")}>{entry.detail}</p>
        {writeUp}
      </article>
    );
  }

  return (
    <article>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn(CHIP_CLASS, STATUS_TONE[entry.status])}>
          {statusLabels[entry.status]}
        </span>
        <span className={cn(ROW_META, "text-black/45")}>{entry.year}</span>
      </div>
      <h2 className="font-display mt-2 text-[22px] leading-[29px] font-bold tracking-[-0.44px] text-black">
        {entry.title}
      </h2>
      <p className={cn(BODY_CLASS, "mt-3")}>{entry.upshot}</p>

      <p className={cn(SECTION_LABEL, "mt-6")}>CONTEXT</p>
      <p className={cn(BODY_CLASS, "mt-1")}>{entry.context}</p>

      <p className={cn(SECTION_LABEL, "mt-5")}>OPTIONS</p>
      <ul className="mt-1 flex flex-col gap-1">
        {entry.options.map((option, i) => (
          <li
            key={option}
            className={cn(
              BODY_CLASS,
              "flex gap-2",
              // The taken option is marked rather than merely listed, so the
              // choice cannot be misread.
              i === entry.chosen && "font-medium text-black",
            )}
          >
            <span aria-hidden="true" className="shrink-0">
              {i === entry.chosen ? "→" : "·"}
            </span>
            {option}
            {i === entry.chosen ? (
              <span className="sr-only"> (chosen)</span>
            ) : null}
          </li>
        ))}
      </ul>

      <p className={cn(SECTION_LABEL, "mt-5")}>DECISION</p>
      <p className={cn(BODY_CLASS, "mt-1")}>{entry.decision}</p>

      <p className={cn(SECTION_LABEL, "mt-5")}>CONSEQUENCES</p>
      <ul className="mt-1 flex list-disc flex-col gap-1 pl-[18px]">
        {entry.consequences.map((c) => (
          <li key={c} className={BODY_CLASS}>
            {c}
          </li>
        ))}
      </ul>
      {writeUp}
    </article>
  );
}

interface DecisionsWindowProps {
  /** Opens the Writing window on a given article. */
  onOpenWriting: (slug: string) => void;
}

export function DecisionsWindow({ onOpenWriting }: DecisionsWindowProps) {
  const copy = useLocale() === "en" ? EN_DECISIONS : VI_COPY;
  const groups = groupsOf(copy);
  const all: readonly Entry[] = groups.flatMap((g) => g.items);
  const [selectedId, setSelectedId] = useState(all[0].id);
  const selected = all.find((e) => e.id === selectedId) ?? all[0];
  /**
   * Below 700px there is room for one pane, so the list and the entry take
   * turns, the way a notes app works on a phone: picking an entry shows it,
   * Back shows the list again. This used to be the list alone with the pane
   * hidden, so on a phone a tap only highlighted a row and the context,
   * options and consequences of every entry could not be reached at all.
   * From 700px both panes show and this flag changes nothing.
   */
  const [showEntry, setShowEntry] = useState(false);
  const paneRef = useRef<HTMLElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const rowRefs = useRef(new Map<string, HTMLButtonElement>());

  const openEntry = (id: string) => {
    setSelectedId(id);
    setShowEntry(true);
    // A new entry starts at its top, not wherever the last one was scrolled.
    paneRef.current?.scrollTo({ top: 0 });
    // On a phone the row that was tapped is about to disappear, so focus moves
    // to Back, the first thing in the pane. From 700px the row stays and keeps
    // focus: Back is display:none there and cannot take it.
    requestAnimationFrame(() => {
      if (backRef.current?.offsetParent) backRef.current.focus();
    });
  };

  const backToList = () => {
    setShowEntry(false);
    requestAnimationFrame(() => rowRefs.current.get(selected.id)?.focus());
  };

  return (
    // `calc(100% - 44px)`: WindowFrame keeps its 44px title bar INSIDE the scroll
    // container as a sticky first child rather than overlaying it, so `h-full`
    // here would be a full window tall underneath a bar already taking 44 — and
    // the window would scroll by exactly that much. Subtracting it lets the two
    // panes own their own scrolling instead.
    <div data-no-drag className="flex h-[calc(100%-44px)] w-full">
      {/* List. Below 700px it takes the whole window until an entry is open
          (see `showEntry`). */}
      <nav
        aria-label="Leadership and technical decisions"
        className={cn(
          "portos-scroll w-full shrink-0 border-black/10 min-[700px]:block min-[700px]:w-[250px] min-[700px]:border-r",
          showEntry && "max-[699px]:hidden",
        )}
      >
        {groups.map((group) => (
          <div key={group.label}>
            <p className={GROUP_LABEL}>{group.label}</p>
            {group.items.map((item) => {
              const active = item.id === selected.id;
              return (
                <button
                  key={item.id}
                  ref={(node) => {
                    if (node) rowRefs.current.set(item.id, node);
                    else rowRefs.current.delete(item.id);
                  }}
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => openEntry(item.id)}
                  className={cn(
                    "mx-2 flex w-[calc(100%-16px)] cursor-pointer flex-col items-start gap-[3px] rounded-[6px] px-2 py-2 text-left transition-colors",
                    active ? "bg-black/[0.07]" : "hover:bg-black/[0.035]",
                  )}
                >
                  <span className={cn(ROW_TITLE, "line-clamp-2 text-black")}>
                    {item.title}
                  </span>
                  <span className={cn(ROW_META, "line-clamp-1 text-black/45")}>
                    {metaOf(item, copy.statusLabels)}
                  </span>
                  <span className={cn(ROW_META, "line-clamp-2 text-black/55")}>
                    {previewOf(item)}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
        {/* On a phone the window is full screen and the dock floats over its
            bottom ~90px, still taking taps. 112px of run-out lets the last
            row scroll clear of it: without it, with eight entries, the last
            one sat under the dock at full scroll and could not be tapped. */}
        <div className="h-4 max-[699px]:h-28" />
      </nav>

      {/* Detail pane — `min-w-0` so a long unbroken string cannot widen the flex
          item past its share and push the list off. */}
      {/* Every entry is rendered and all but the selected one `hidden`, rather
          than only the selected one existing. Same screen, but /decisions
          carries every write-up in its server HTML, not just the first. */}
      <section
        ref={paneRef}
        className={cn(
          "portos-scroll min-w-0 flex-1 px-6 py-6 min-[700px]:block",
          showEntry ? "max-[699px]:block" : "max-[699px]:hidden",
          // A phone's narrower gutter, so the text column is not squeezed, and
          // the same dock run-out as the list, so the write-up link at the
          // end of an entry can be scrolled clear of the dock.
          "max-[699px]:px-5 max-[699px]:pt-3 max-[699px]:pb-28",
        )}
      >
        <button
          ref={backRef}
          type="button"
          onClick={backToList}
          className={cn(
            "font-sans -ml-2 mb-3 flex items-center gap-1 rounded-[6px] px-2 py-[6px] text-[13px] leading-[18px] font-medium text-black/70",
            "hover:bg-black/[0.05] focus-visible:outline-2 focus-visible:outline-black/50 min-[700px]:hidden",
          )}
        >
          <span aria-hidden="true">‹</span>
          {copy.backLabel}
        </button>
        {all.map((entry) => {
          const slug = WRITE_UPS[entry.id];
          return (
            <div key={entry.id} hidden={entry.id !== selected.id}>
              <Detail
                entry={entry}
                statusLabels={copy.statusLabels}
                writeUp={
                  slug ? (
                    <WriteUpLink slug={slug} label={copy.writeUpLabel} onOpenWriting={onOpenWriting} />
                  ) : null
                }
              />
            </div>
          );
        })}
      </section>
    </div>
  );
}
