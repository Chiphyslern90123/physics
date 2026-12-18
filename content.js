/* =====================================================================
   Howard物理學習平台：網站內容清單
   ---------------------------------------------------------------------
   網站上的所有文字、分類和資料都在這一個檔案裡。
   可以用管理後台（admin.html）改，也可以用「右鍵 → 開啟檔案 → 記事本」改。
   後台存檔時會重新產生整個檔案：說明文字會保留，但你自己加的註解會不見。
   引號、逗號、大括號不要刪到；改完畫面空白，多半是少了逗號或引號。
   ===================================================================== */

window.SITE = {
  name: "Howard物理學習平台",
  intro: "跟著學校進度學物理，考前用總複習、歷屆試題和模考衝刺。",
  // 功能開關：quiz（臨時出題）true＝上架、false＝下架
  features: { quiz: false },

  // 點閱次數：Google Analytics 評估 ID（G-…）；空字串＝不記錄。數字由 GitHub 排程每 6 小時更新到 data/views.json
  analytics: { ga4: "" },

  // GitHub 倉庫（回報按鈕會開到這裡的回報表單；後台也寫到這裡）
  repo: "Chiphyslern90123/physics",

  /* ---------- 章節名稱 ----------
     基礎物理（高一）6 章：學測複習課程也用這 6 章。
     選修 00~20 章：分科複習課程用；冊次對應見下面 electives。 */
  basicChapters: {
    b1: "科學的態度與方法",
    b2: "物質的組成與交互作用",
    b3: "物體的運動",
    b4: "電與磁的統一",
    b5: "能量",
    b6: "量子現象"
  },
  chapters: {
    "10": "碰撞",
    "11": "熱物理學",
    "12": "波動",
    "13": "水波與聲波",
    "14": "聲音的傳遞",
    "15": "光學",
    "16": "靜電學",
    "17": "基本電路",
    "18": "電流磁效應",
    "19": "電磁感應",
    "20": "近代物理",
    "00": "物理量與測量",
    "01": "直線運動",
    "02": "平面運動",
    "03": "靜力平衡",
    "04": "牛頓運動定律",
    "05": "圓周運動與簡諧運動",
    "06": "動量與角動量守恆",
    "07": "萬有引力",
    "08": "功與能量",
    "09": "能量守恆"
  },
  // 選修物理 I~V（名稱依大考中心；06、07 刻意對調，I＝00~06，II＝07~11）
  electives: [
    { key: "I", name: "選修物理I 力學一", chapters: ["00", "01", "02", "03", "04", "05", "06"] },
    { key: "II", name: "選修物理II 力學二與熱學", chapters: ["07", "08", "09", "10", "11"] },
    { key: "III", name: "選修物理III 波動、光及聲音", chapters: ["12", "13", "14", "15"] },
    { key: "IV", name: "選修物理IV 電磁現象一", chapters: ["16", "17", "18"] },
    { key: "V", name: "選修物理V 電磁現象二與量子現象", chapters: ["19", "20"] }
  ],

  /* ---------- 各章「本章重點」 ----------
     key 用章節代號（b1~b6 或 "00"~"20"），內容是一行一點。 */
  keyPoints: {
  },

  /* ---------- 首頁 ---------- */
  announcements: [
  ],
  // 精選影片：填 YouTube 影片代碼（網址 v= 後面那串）和標題
  featuredVideos: [
  ],

  /* ---------- 資料清單 ----------
     每份資料一行，欄位：
       id        不重複的代號（英數字）
       type      handout 講義｜video 影片｜practice 練習題｜test 章末測驗｜exam 考卷｜mock 模考
       title     標題
       date      上架日期 "YYYY-MM-DD"
       file      PDF 路徑（題目或講義）
       answer    詳解 PDF 路徑（沒有就省略）
       youtube   YouTube 影片代碼（影片才需要）
       chapters  對應章節，例如 ["b3"] 或 ["07","08"]，可以同時寫多章
       scope     "progress" 只出現在進度課程｜"review" 只出現在複習課程｜省略則兩邊都放
       exam      考卷資訊：{ kind: "段考"|"學測"|"分科", year: 112, grade: "高一", term: "上", school: "彰化高中", no: 1 }
       mock      模考資訊：{ kind: "學測"|"分科", year: 116, name: "第一次模擬考" }
       draft     true 表示試排版
       ext       選修延伸：寫對應的選修章節，例如 "選修IV 17 基本電路"
       inquiry   true 表示探究與實作
       hidden    true 表示先不上架（網站上看不到，資料和檔案都保留）
  */
  items: [
    { id: "elective1-unit5-circular-shm", type: "handout", title: "選修物理 I・第五單元 圓周運動與簡諧運動", date: "2026-11-13", file: "files/handouts/elective1-unit5-circular-shm.pdf", answer: "files/handouts/elective1-unit5-answers.pdf", chapters: ["05"], draft: true },
    { id: "elective1-unit6-gravitation", type: "handout", title: "選修物理 II・萬有引力", date: "2026-11-17", file: "files/handouts/elective1-unit6-gravitation.pdf", answer: "files/handouts/elective1-unit6-answers.pdf", chapters: ["07"], draft: true },
    { id: "circular-motion-g11", type: "practice", title: "高二 圓周運動 練習題", date: "2026-11-16", file: "files/practice/circular-motion-g11.pdf", answer: "files/practice/circular-motion-g11-ans.pdf", chapters: ["05"] },
    { id: "newton-g11", type: "practice", title: "高二 牛頓運動定律 練習題", date: "2026-11-15", file: "files/practice/newton-g11.pdf", answer: "files/practice/newton-g11-ans.pdf", chapters: ["04"] },
    { id: "em-induction-g10", type: "practice", title: "高一 電流磁效應與電磁感應 練習題", date: "2026-11-14", file: "files/practice/em-induction-g10.pdf", answer: "files/practice/em-induction-g10-ans.pdf", chapters: ["b4"] },
    { id: "ast-111-114", type: "exam", title: "111～114 學年度分科測驗 精選測驗卷", date: "2026-10-18", file: "files/exams/ast/ast-111-114.pdf", answer: "files/exams/ast/ast-111-114-ans.pdf", exam: { kind: "分科", year: "111～114" } },
    { id: "115a-whhs-g11-1", type: "exam", title: "115 上 文華高中 高二 第一次段考", date: "2026-11-18", file: "files/exams/midterm/115a-whhs-g11-1.pdf", answer: "files/exams/midterm/115a-whhs-g11-1-ans.pdf", chapters: ["01", "02"], exam: { kind: "段考", year: 115, term: "上", school: "文華高中", grade: "高二", no: 1 } },
    { id: "113a-tcgs-g11-3", type: "exam", title: "113 上 台中女中 高二 第三次段考", date: "2026-11-18", file: "files/exams/midterm/113a-tcgs-g11-3.pdf", answer: "files/exams/midterm/113a-tcgs-g11-3-ans.pdf", chapters: ["05", "07"], exam: { kind: "段考", year: 113, term: "上", school: "台中女中", grade: "高二", no: 3 } },
    { id: "113b-tcgs-g11-1", type: "exam", title: "113 下 台中女中 高二 第一次段考", date: "2026-11-18", file: "files/exams/midterm/113b-tcgs-g11-1.pdf", answer: "files/exams/midterm/113b-tcgs-g11-1-ans.pdf", chapters: ["06", "07"], exam: { kind: "段考", year: 113, term: "下", school: "台中女中", grade: "高二", no: 1 } },
    { id: "blackbody", type: "practice", title: "黑體輻射 練習題（高一 10 題＋高三 10 題）", date: "2026-11-14", file: "files/practice/blackbody.pdf", answer: "files/practice/blackbody-ans.pdf", chapters: ["b6", "20"], hidden: true },
    { id: "center-of-mass-quiz", type: "practice", title: "質心與重心 堆積木小考", date: "2026-11-07", file: "files/practice/center-of-mass-quiz.pdf", answer: "files/practice/center-of-mass-quiz-ans.pdf", chapters: ["03"], hidden: true },
    { id: "g11-exam3-mock2", type: "practice", title: "二年級上學期第三次段考 模擬卷（二）：牛頓第三定律・圓周運動・簡諧運動", date: "2026-11-03", file: "files/practice/g11-exam3-mock2.pdf", answer: "files/practice/g11-exam3-mock2-ans.pdf", chapters: ["04", "05"], scope: "progress", hidden: true },
    { id: "g11-exam3-mock1", type: "practice", title: "二年級上學期第三次段考 模擬卷（一）：牛頓第三定律・圓周運動・簡諧運動", date: "2026-10-31", file: "files/practice/g11-exam3-mock1.pdf", answer: "files/practice/g11-exam3-mock1-ans.pdf", chapters: ["04", "05"], scope: "progress", hidden: true },
    { id: "112a-chhs-g10-1", type: "exam", title: "112 上 彰化高中 高一 第一次段考", date: "2026-11-18", file: "files/exams/midterm/112a-chhs-g10-1.pdf", answer: "files/exams/midterm/112a-chhs-g10-1-ans.pdf", chapters: ["b2", "b3"], exam: { kind: "段考", year: 112, term: "上", school: "彰化高中", grade: "高一", no: 1 }, hidden: true },
    { id: "112a-jcsh-g12-1", type: "exam", title: "112 上 精誠中學 高三 第一次段考", date: "2026-11-18", file: "files/exams/midterm/112a-jcsh-g12-1.pdf", answer: "files/exams/midterm/112a-jcsh-g12-1-ans.pdf", chapters: ["15", "16"], exam: { kind: "段考", year: 112, term: "上", school: "精誠中學", grade: "高三", no: 1 }, hidden: true },
    { id: "112a-jcsh-g12-2", type: "exam", title: "112 上 精誠中學 高三 第二次段考", date: "2026-11-18", file: "files/exams/midterm/112a-jcsh-g12-2.pdf", answer: "files/exams/midterm/112a-jcsh-g12-2-ans.pdf", chapters: ["20"], exam: { kind: "段考", year: 112, term: "上", school: "精誠中學", grade: "高三", no: 2 }, hidden: true },
    { id: "112a-jcsh-g12-3em", type: "exam", title: "112 上 精誠中學 高三 第三次段考（電磁）", date: "2026-11-18", file: "files/exams/midterm/112a-jcsh-g12-3em.pdf", answer: "files/exams/midterm/112a-jcsh-g12-3em-ans.pdf", chapters: ["14", "19", "20"], exam: { kind: "段考", year: 112, term: "上", school: "精誠中學", grade: "高三", no: 3 }, hidden: true }
  ],

  /* ---------- 升學用書 ---------- */
  books: [
  ],

  /* ---------- 師資介紹 ---------- */
  teachers: [
    { name: "禹齊 老師", photo: "", title: "高中物理", background: [], specialties: [], subjects: [], youtube: "" }
  ],

  /* ---------- 聯絡我們 ----------
     沒有的欄位留空字串就不會顯示。 */
  contact: {
    email: "pro90123@gmail.com",
    youtube: "",
    line: "pro90123",
    phone: "(04)751-2707",
    address: "彰化縣彰化市雲長路96-3號"
  },

  // 臨時出題的題目檔（由每日上架排程從題庫匯出）
  questionsFile: "data/questions.json"
};
