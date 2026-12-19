# -*- coding: utf-8 -*-
"""題庫 → 網站「臨時出題」題目檔（data/questions.json）

用法：
  python tools/export_questions.py --bank "D:\\Claude的書櫃\\物理題庫" --papers 115上文華高中二1 [其他試卷代碼…] --exams 學測 分科 指考 日大

規則：
- 段考（--papers）：只匯出段考題庫總索引裡「整卷每題都已確認」的試卷；有一題不是「已確認」就整卷略過。
- 大考（--exams 學測 分科 指考 日大）：大考各章節題庫的單選、多選題；答案依大考中心公告，
  老師 2026/12/19 同意未確認的題目也上架（網站上提醒「解析如有錯誤請按回報」）。
- 只匯出單選、多選題（非選、填充先不放）。
- 「核對紀錄」那段是內部紀錄，不會匯出。
- 流體力學（章節 99）只備存，不匯出。
- 附圖複製到 data/img/<試卷代碼>/。
- 題目檔會整份重新產生；沒列在 --papers 的試卷不會留在題目檔裡。
"""
import argparse, html, json, os, re, shutil, struct, sys

FW = "ＡＢＣＤＥＦＧＨＩＪ"   # 舊學測有到 (Ｊ) 的選項
LETTER = {c: "ABCDEFGHIJ"[i] for i, c in enumerate(FW)}
DIMS = {}   # 圖檔路徑 → [寬, 高]（網頁用來決定靠右浮動或置中）
SITE = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))


def png_size(path):
    """讀 PNG 檔頭的寬高（不需要另外裝套件）"""
    with open(path, "rb") as f:
        head = f.read(24)
    if head[:8] == b"\x89PNG\r\n\x1a\n":
        return list(struct.unpack(">II", head[16:24]))
    return None


def md_inline(s):
    """題庫 markdown（一段）→ 安全的 HTML；$…$ 公式原樣保留給 KaTeX。"""
    s = html.escape(s, quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    s = s.replace("&lt;u&gt;", "<u>").replace("&lt;/u&gt;", "</u>")
    return s


def md_table(lines):
    """markdown 表格（| a | b |）→ HTML 表格；第二行是 |---| 分隔線"""
    rows = [[c.strip() for c in l.strip().strip("|").split("|")] for l in lines]
    head, body = (rows[0], rows[2:]) if len(rows) > 1 and re.match(r"^[\s:|-]+$", lines[1]) else (None, rows)
    h = "<tr>" + "".join("<th>%s</th>" % md_inline(c) for c in head) + "</tr>" if head else ""
    b = "".join("<tr>" + "".join("<td>%s</td>" % md_inline(c) for c in r) + "</tr>" for r in body)
    return '<table class="q-table">' + h + b + "</table>"


def md_block(s):
    out = []
    for p in [p.strip() for p in re.split(r"\n\s*\n", s.strip()) if p.strip()]:
        lines = p.split("\n")
        # 段落裡可能是「說明文字＋表格」：表格那幾行（| 開頭）另外轉成表格
        i = next((k for k, l in enumerate(lines) if l.strip().startswith("|")), None)
        if i is not None and all(l.strip().startswith("|") for l in lines[i:]):
            if i:
                out.append("<p>" + md_inline("\n".join(lines[:i])).replace("\n", "<br>") + "</p>")
            out.append(md_table(lines[i:]))
        else:
            out.append("<p>" + md_inline(p).replace("\n", "<br>") + "</p>")
    return "".join(out)


def take_images(s, qdir, paper, out_img_dir, copied):
    """抽出 ![](路徑)，複製圖檔，回傳（去掉圖的文字, 網站上的圖路徑清單）"""
    urls = []
    def rep(m):
        src = os.path.normpath(os.path.join(qdir, m.group(1)))
        name = os.path.basename(src)
        dst_rel = "data/img/%s/%s" % (paper, name)
        if src not in copied:
            if not os.path.exists(src):
                raise FileNotFoundError("找不到附圖 " + src)
            os.makedirs(out_img_dir, exist_ok=True)
            shutil.copy2(src, os.path.join(out_img_dir, name))
            copied.add(src)
        urls.append(dst_rel)
        sz = png_size(src)
        if sz:
            DIMS[dst_rel] = sz
        return ""
    return re.sub(r"!\[[^\]]*\]\(([^)]+)\)", rep, s), urls


def section(s, name):
    m = re.search(r"^## " + name + r"\s*\n(.*?)(?=^## |\Z)", s, re.S | re.M)
    return m.group(1).strip() if m else ""


def parse_meta(s):
    m = re.search(r"^> (.+)$", s, re.M)
    meta = {}
    for part in (m.group(1).split("｜") if m else []):
        if "：" in part:
            k, v = part.split("：", 1)
            meta[k.strip()] = v.strip()
    return meta


def parse_paper_code(code):
    m = re.match(r"^(\d{2,3})([上下])(.+?)([一二三])(\d)(.*)$", code)
    if not m:
        return {}
    return {"year": int(m.group(1)), "term": m.group(2), "school": m.group(3),
            "grade": "高" + m.group(4), "no": int(m.group(5)), "part": m.group(6)}


def parse_exam_code(code):
    """大考試卷代碼：114學測、115分科、109指考補考、87日大"""
    m = re.match(r"^(\d{2,3})(學測|分科|指考補考|指考|日大)$", code)
    if not m:
        return {}
    exam = {"指考補考": "指考"}.get(m.group(2), m.group(2))
    return {"year": int(m.group(1)), "exam": exam}


def chapter_key(name):
    """「01 直線運動」→ "01"；高一「Ch3 物體的運動」→ "b3"（網站的基礎物理章節）"""
    name = (name or "").strip()
    m = re.match(r"^Ch\s*(\d)", name, re.I)
    if m:
        return "b" + m.group(1)
    m = re.match(r"^(\d\d)\b", name)
    return m.group(1) if m else ""


def split_options(q):
    """回傳（題幹文字, 選項清單, 選項後的單位說明）"""
    lines = q.split("\n")
    idx = [i for i, l in enumerate(lines) if l.startswith("(Ａ)")]
    if not idx:
        return q, [], ""
    i0 = idx[0]
    stem = "\n".join(lines[:i0])
    rest = "\n".join(lines[i0:]).strip()
    unit = ""
    m = re.search(r"[　\s]+\(([^)ＡＢＣＤＥ]{1,12})\)\s*$", rest)
    if m:
        unit, rest = m.group(1), rest[:m.start()]
    # 選項標記要在行首或全形空白／兩個以上空白之後，且依 Ａ→Ｂ→… 順序；
    # 這樣選項內文裡的「承 (Ｂ)」不會被誤切成新選項。
    def find_starts(pre):
        starts, pos = [], 0
        for c in FW:
            m = re.compile(pre + r"\(" + c + r"\)").search(rest, pos)
            if not m:
                break
            k = rest.index("(" + c + ")", m.start())
            starts.append(k)
            pos = k + 3
        return starts
    starts = find_starts(r"(?:^|\n|[ \t　]*[　\t] *| {2,})")
    # 有些大考題選項之間只隔一個半形空白；嚴格規則切不滿時才放寬
    loose = find_starts(r"(?:^|\s|(?<=[)>]))")
    if len(loose) > len(starts):
        starts = loose
    opts = [rest[a + 3:b].strip().strip("　").strip() for a, b in zip(starts, starts[1:] + [len(rest)])]
    # 選項後面接著資料表（例：109學測-25）：表格屬於題幹，搬回題幹後面
    if opts:
        m = re.search(r"(?m)^\|", opts[-1])
        if m:
            stem = stem.rstrip() + "\n\n" + opts[-1][m.start():].strip()
            opts[-1] = opts[-1][:m.start()].strip()
    return stem, opts, unit


def convert(path, paper, out_img_dir, copied, exam="段考"):
    s = open(path, encoding="utf-8").read()
    s = re.sub(r"\\mspace\{\d+mu\}", r"\\,", s)   # KaTeX 不認得 \mspace，換成細空白（只影響網站顯示）
    qid = os.path.splitext(os.path.basename(path))[0]
    meta = parse_meta(s)
    kind = meta.get("題型", "")
    if kind not in ("單選", "多選"):
        return None, "題型「%s」先不匯出" % kind
    if meta.get("主章節", "").startswith("99"):
        return None, "流體力學只備存，不匯出"
    q = section(s, "題目")
    # 有些大考題由 Word 轉檔時被包成引用區塊（行首「> 」），先拿掉
    q = re.sub(r"(?m)^[ \t]*>[ \t]?", "", q)
    q = re.sub(r"(?m)^[ \t　]+(?=\(Ａ\))", "", q)
    if "(Ａ)" not in q and re.search(r"(?m)^\(A\)", q):
        # 少數卷子選項用半形 (A)～(E)，統一換成全形
        q = re.sub(r"\(([A-J])\)", lambda m: "(" + FW["ABCDEFGHIJ".index(m.group(1))] + ")", q)
    if "⚠" in q or "⚠" in section(s, "解析"):
        return None, "題目含整理註記（⚠），先不匯出"
    ans_raw = section(s, "答案")
    sol = section(s, "解析")
    qdir = os.path.dirname(path)

    group = ""
    if "**題組題幹**" in q:
        # 題組題幹和小題之間用單獨一行的 --- 隔開（不能誤切到表格的 |---|）
        g, q = (re.split(r"(?m)^---[ \t]*$", q, maxsplit=1) + [""])[:2]
        group = g.replace("**題組題幹**", "").strip()
    src = ""
    m = re.search(r"【([^】]+)】", q)
    if m:
        src = m.group(1)
        q = q.replace(m.group(0), "")
    m = re.search(r"【([^】]+)】", group)
    if m:
        src = src or m.group(1)
        group = group.replace(m.group(0), "")
    q = re.sub(r"【\d[^】]{0,12}】", "", q)
    group = re.sub(r"【\d[^】]{0,12}】", "", group)
    group, gimgs = take_images(group, qdir, paper, out_img_dir, copied)
    stem, opts, unit = split_options(q)
    stem, qimgs = take_images(stem, qdir, paper, out_img_dir, copied)
    # 選項列在表格裡（舊學測常見）：沒有文字選項，選項數看表格裡的 (Ａ)(Ｂ)… 標籤
    table_opts = 0
    if not opts and "|" in stem:
        labs = set(re.findall(r"\(([%s])\)" % FW, "\n".join(l for l in stem.split("\n") if l.strip().startswith("|"))))
        if labs:
            table_opts = max(FW.index(c) for c in labs) + 1
    oimgs = []
    for i, o in enumerate(opts):
        opts[i], im = take_images(o, qdir, paper, out_img_dir, copied)
        opts[i] = opts[i].strip()
        oimgs.append(im[0] if im else "")
    answer = [LETTER[c] for c in re.findall(r"\(([%s])\)" % FW, ans_raw)]
    if not answer:
        return None, "答案讀不到：" + ans_raw
    if "或" in ans_raw:
        answer = [LETTER[c] for c in re.findall(r"\(([%s])\)" % FW, ans_raw.split("或")[0])]
    sol, simgs = take_images(sol, qdir, paper, out_img_dir, copied)
    sol = re.sub(r"^解析[：:]\s*", "", sol)

    chapters = [chapter_key(meta.get("主章節", ""))]
    for sub in re.split(r"[、,，]", meta.get("次章節", "")):
        k = chapter_key(sub)
        if k and k not in chapters:
            chapters.append(k)
    chapters = [c for c in chapters if c]
    lv = re.search(r"第(\d)級", meta.get("難度", ""))

    item = {
        "id": qid,
        "exam": exam,
        "paper": paper,
        "type": kind,
        "chapters": chapters,
        "level": int(lv.group(1)) if lv else None,
        "group": md_block(group) if group else "",
        "groupImages": gimgs,
        "stem": md_block(stem),
        "images": qimgs,
        "options": [md_inline(o) for o in opts],
        "optionCount": len(opts) or table_opts or 5,
        "optionImages": oimgs if any(oimgs) else [],
        "unit": md_inline(unit) if unit else "",
        "answer": answer,
        # 大考中心公告多組正確答案（例：(Ｂ)或(Ｃ)、(Ｂ)(Ｄ)或(Ｂ)(Ｃ)）：任一組都算對
        "answerAlts": ["".join(LETTER[c] for c in re.findall(r"\(([%s])\)" % FW, part)) for part in re.split(r"或", ans_raw)] if "或" in ans_raw else [],
        "solution": md_block(sol) + "".join('<img src="%s" alt="解析附圖">' % u for u in simgs),
        "source": src,
        "concept": meta.get("關鍵概念", ""),
        "dims": {u: DIMS[u] for u in gimgs + qimgs + simgs + [x for x in oimgs if x] if u in DIMS},
    }
    if exam == "段考":
        item.update({k: v for k, v in parse_paper_code(paper).items() if k in ("school", "year", "term", "grade", "no")})
    else:
        item.update(parse_exam_code(paper))
    return {k: v for k, v in item.items() if v not in ("", [], None, False)}, None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--bank", required=True, help="物理題庫資料夾")
    ap.add_argument("--papers", nargs="*", default=[], help="要匯出的段考試卷代碼（要全卷已確認）")
    ap.add_argument("--exams", nargs="*", default=[], help="要匯出的大考類別：學測 分科 指考 日大（大考各章節題庫的單選、多選題）")
    ap.add_argument("--site", default=SITE, help="網站資料夾（預設：這支程式的上一層）")
    a = ap.parse_args()

    idx_path = os.path.join(a.bank, "段考題庫", "總索引.md")
    rows = open(idx_path, encoding="utf-8").read().split("\n")
    out, skipped, copied = [], [], set()
    img_root = os.path.join(a.site, "data", "img")
    for paper in a.papers:
        mine = []
        for r in rows:
            m = re.search(r"\[(%s-\d+)\]\(<([^>]+)>\)" % re.escape(paper), r)
            if m:
                cells = [c.strip() for c in r.strip().strip("|").split("|")]
                # 欄位：章節｜題目ID｜題型｜…｜確認
                mine.append((m.group(1), m.group(2), cells[-1], cells[2] if len(cells) > 2 else "", cells[0]))
        if not mine:
            print("✗ %s：總索引裡找不到" % paper); continue
        bad = [x[0] for x in mine if x[2] != "已確認"]
        if bad:
            print("✗ %s：還有 %d 題不是「已確認」，整卷略過（%s…）" % (paper, len(bad), "、".join(bad[:3]))); continue
        shutil.rmtree(os.path.join(img_root, paper), ignore_errors=True)
        n = 0
        for qid, rel, _, kind, ch in sorted(mine, key=lambda x: int(x[0].rsplit("-", 1)[1])):
            # 先用總索引欄位篩掉，不必開檔
            if kind not in ("單選", "多選"):
                skipped.append("%s：題型「%s」先不匯出" % (qid, kind)); continue
            if ch.startswith("99"):
                skipped.append("%s：流體力學只備存，不匯出" % qid); continue
            item, why = convert(os.path.join(a.bank, "段考題庫", rel), paper, os.path.join(img_root, paper), copied)
            if item:
                out.append(item); n += 1
            else:
                skipped.append("%s：%s" % (qid, why))
        print("✓ %s：匯出 %d 題" % (paper, n))
    # 大考：大考各章節題庫總索引的單選、多選題（老師 2026/12/19 同意未確認也上架）
    if a.exams:
        dk_rows = open(os.path.join(a.bank, "大考各章節題庫", "總索引.md"), encoding="utf-8").read().split("\n")
        by_paper, seen = {}, set()
        for r in dk_rows:
            m = re.search(r"\[([^\]]+)\]\(<([^>]+)>\)", r)
            if not m or m.group(1) in seen:
                continue
            cells = [c.strip() for c in r.strip().strip("|").split("|")]
            qid = m.group(1)
            paper = qid.rsplit("-", 1)[0]
            info = parse_exam_code(paper)
            if not info or info["exam"] not in a.exams:
                continue
            seen.add(qid)
            if cells[2] not in ("單選", "多選") or cells[0].startswith("99"):
                continue
            by_paper.setdefault(paper, []).append((qid, m.group(2)))
        for paper in sorted(by_paper, key=lambda p: (parse_exam_code(p)["exam"], -parse_exam_code(p)["year"], p)):
            shutil.rmtree(os.path.join(img_root, paper), ignore_errors=True)
            n = 0
            for qid, rel in sorted(by_paper[paper], key=lambda x: int(x[0].rsplit("-", 1)[1])):
                item, why = convert(os.path.join(a.bank, "大考各章節題庫", rel), paper, os.path.join(img_root, paper), copied, parse_exam_code(paper)["exam"])
                if item:
                    out.append(item); n += 1
                else:
                    skipped.append("%s：%s" % (qid, why))
            print("✓ %s：匯出 %d 題" % (paper, n))
    for s in skipped:
        print("△ " + s)
    os.makedirs(os.path.join(a.site, "data"), exist_ok=True)
    with open(os.path.join(a.site, "data", "questions.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print("共 %d 題 → data/questions.json" % len(out))


if __name__ == "__main__":
    main()
