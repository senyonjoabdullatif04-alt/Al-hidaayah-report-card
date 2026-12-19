const DEFAULT_PASSWORDS = {
  teacher: "teach123",
  secretary: "sec456",
  headteacher: "admin999"
};

const STORAGE_KEY = "al_hidaayah_5yr_report_archive_2026_2030";
const PW_STORAGE_KEY = "al_hidaayah_role_passwords";

const SECULAR_SUBJECTS = [
  "English Language",
  "Mathematics",
  "Integrated Science",
  "Social Studies & R.E (SST)"
];

const LOWER_PRIMARY_SECULAR_SUBJECTS = [
  "Maths",
  "Lit 1",
  "Lit 2",
  "Luganda"
];

const THEOLOGY_SUBJECTS = [
  "Holy Quran — القرآن الكريم",
  "Al-Fiqh — الفقه الإسلامي",
  "Arabic Language (Lugha) — اللغة العربية",
  "At-Tarbiyyah Al-Islamiyyah — التربية الإسلامية"
];

let ROLE_PASSWORDS = JSON.parse(localStorage.getItem(PW_STORAGE_KEY)) || { ...DEFAULT_PASSWORDS };

let currentRole = null;
let currentTrack = "secular"; // 'secular' (English) | 'theology' (English + Arabic)
let currentYear = "2026";
let currentTerm = "Term 1";
let currentClassFilter = "ALL";
let currentViewMode = "card"; // 'card' | 'marksheet' | 'ranksheet'
let currentMarkSheetSubject = "";
let selectedPupilId = null;

// Archive structure: archive[year][term][track] = { approved: false, termEndDate: "", nextTermBeginDate: "", pupils: [...] }
let archive = loadArchive();

function isLowerPrimaryClass(className) {
  const cls = extractPrimaryClass(className);
  return cls === "P.1" || cls === "P.2" || cls === "P.3";
}

function getSubjectsForClass(track, className) {
  if (track === "theology") return THEOLOGY_SUBJECTS;
  return isLowerPrimaryClass(className)
    ? LOWER_PRIMARY_SECULAR_SUBJECTS
    : SECULAR_SUBJECTS;
}

function createDefaultPupils(track, year) {
  const makeMarks = (subjects, base) => subjects.map((subject, i) => ({
    subject,
    mid: Math.min(100, base + i * 2),
    end: Math.min(100, base + 4 + i * 2)
  }));

  const lowerSubjects = getSubjectsForClass(track, "P.2");
  const upperSubjects = getSubjectsForClass(track, "P.7");

  return [
    {
      id: `p-${Date.now()}-1`,
      name: "Amina Namukasa",
      nameAr: "أمينة ناموكاسا",
      className: "Primary Seven (P.7)",
      regNo: `${year}-001`,
      approved: false,
      marks: makeMarks(upperSubjects, 78),
      teacherComment: "",
      headComment: ""
    },
    {
      id: `p-${Date.now()}-2`,
      name: "Musa Kato",
      nameAr: "موسى كاتو",
      className: "Primary Seven (P.7)",
      regNo: `${year}-002`,
      approved: false,
      marks: makeMarks(upperSubjects, 66),
      teacherComment: "",
      headComment: ""
    },
    {
      id: `p-${Date.now()}-3`,
      name: "Fatuma Nalwoga",
      nameAr: "فاطمة نالووجا",
      className: "Primary Two (P.2)",
      regNo: `${year}-003`,
      approved: false,
      marks: makeMarks(lowerSubjects, 74),
      teacherComment: "",
      headComment: ""
    }
  ];
}

function loadArchive() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (_) {
      // Fallback if corrupted
    }
  }
  const fresh = {};
  const years = ["2026", "2027", "2028", "2029", "2030"];
  const terms = ["Term 1", "Term 2", "Term 3"];
  years.forEach((yr) => {
    fresh[yr] = {};
    terms.forEach((tm) => {
      fresh[yr][tm] = {
        secular: { approved: false, termEndDate: "", nextTermBeginDate: "", pupils: createDefaultPupils("secular", yr) },
        theology: { approved: false, termEndDate: "", nextTermBeginDate: "", pupils: createDefaultPupils("theology", yr) }
      };
    });
  });
  return fresh;
}

function saveArchive() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(archive));
  const notice = document.getElementById("saveNotice");
  if (notice) {
    notice.textContent = `Saved (${currentYear} • ${currentTerm})`;
    setTimeout(() => {
      notice.textContent = "Saved locally (5-Year Archive: 2026–2030)";
    }, 1800);
  }
}

function getBucket() {
  if (!archive[currentYear]) archive[currentYear] = {};
  if (!archive[currentYear][currentTerm]) {
    archive[currentYear][currentTerm] = {
      secular: { approved: false, termEndDate: "", nextTermBeginDate: "", pupils: createDefaultPupils("secular", currentYear) },
      theology: { approved: false, termEndDate: "", nextTermBeginDate: "", pupils: createDefaultPupils("theology", currentYear) }
    };
  }
  return archive[currentYear][currentTerm][currentTrack];
}

function isPupilApproved(bucket, pupil) {
  if (!pupil) return false;
  if (typeof pupil.approved === "boolean") return pupil.approved;
  return Boolean(bucket.approved);
}

const reportFormats = {
  secular: {
    subtitle: "SECULAR ACADEMIC REPORT CARD (ENGLISH — END OF TERM)",
    midTotal: "Mid-Term Total:",
    endTotal: "End-Term Total:",
    finalAvg: "End-Term Average:",
    agg: "Aggregate:",
    div: "Division:",
    rank: "Class Rank:",
    rankLocked: "Awaiting Admin Approval",
    teacherComment: "Class Teacher's Comment:",
    headComment: "Headteacher's Comment:",
    teacherPlaceholder: "Type class teacher's comment here...",
    headPlaceholder: "Type headteacher's comment here...",
    teacherSig: "Class Teacher's Signature",
    headSig: "Headteacher's Signature",
    stamp: "OFFICIAL SCHOOL STAMP",
    remarks: {
      D1: "Distinction",
      D2: "Distinction",
      C3: "Credit",
      C4: "Credit",
      C5: "Credit",
      C6: "Credit",
      P7: "Pass",
      P8: "Pass",
      F9: "Fail"
    }
  },
  theology: {
    subtitle: "ISLAMIC THEOLOGY REPORT CARD (ENGLISH & ARABIC — العلوم الشرعية)",
    midTotal: "Mid-Term Total / مجموع منتصف الفصل:",
    endTotal: "End-Term Total / مجموع نهاية الفصل:",
    finalAvg: "End-Term Average / معدل نهاية الفصل:",
    agg: "Aggregate / المجموع الاعتباري:",
    div: "Division / القسم:",
    rank: "Class Rank / الترتيب:",
    rankLocked: "Awaiting Admin Approval / بانتظار الاعتماد",
    teacherComment: "Class Teacher's Comment / ملاحظات مربي الصف:",
    headComment: "Headteacher's Comment / ملاحظات مدير المدرسة:",
    teacherPlaceholder: "Type class teacher's comment (English / عربي)...",
    headPlaceholder: "Type headteacher's comment (English / عربي)...",
    teacherSig: "Class Teacher's Signature / توقيع المربي",
    headSig: "Headteacher's Signature / توقيع المدير",
    stamp: "OFFICIAL SCHOOL STAMP / الختم الرسمي",
    remarks: {
      D1: "Distinction / امتياز",
      D2: "Distinction / امتياز",
      C3: "Credit / جيد جداً",
      C4: "Credit / جيد جداً",
      C5: "Credit / جيد",
      C6: "Credit / جيد",
      P7: "Pass / مقبول",
      P8: "Pass / مقبول",
      F9: "Fail / راسب"
    }
  }
};

function clampScore(val) {
  let num = parseFloat(val);
  if (isNaN(num)) num = 0;
  if (num > 100) num = 100;
  if (num < 0) num = 0;
  return num;
}

function getPrimaryGrade(score) {
  if (score >= 80) return { label: "D1", points: 1 };
  if (score >= 75) return { label: "D2", points: 2 };
  if (score >= 70) return { label: "C3", points: 3 };
  if (score >= 65) return { label: "C4", points: 4 };
  if (score >= 60) return { label: "C5", points: 5 };
  if (score >= 55) return { label: "C6", points: 6 };
  if (score >= 50) return { label: "P7", points: 7 };
  if (score >= 40) return { label: "P8", points: 8 };
  return { label: "F9", points: 9 };
}

function getDivision(agg) {
  if (agg >= 4 && agg <= 12) return "Division 1";
  if (agg >= 13 && agg <= 23) return "Division 2";
  if (agg >= 24 && agg <= 29) return "Division 3";
  if (agg >= 30 && agg <= 34) return "Division 4";
  return "Ungraded (U)";
}

function extractPrimaryClass(className) {
  const trimmed = (className || "").trim();
  const numMatch = trimmed.match(/\bP\.?\s*([1-7])\b/i);
  if (numMatch) return `P.${numMatch[1]}`;

  const wordToNum = {
    one: "1",
    two: "2",
    three: "3",
    four: "4",
    five: "5",
    six: "6",
    seven: "7"
  };

  for (const [word, num] of Object.entries(wordToNum)) {
    if (new RegExp(`\\bprimary\\s+${word}\\b`, "i").test(trimmed)) {
      return `P.${num}`;
    }
  }
  return trimmed;
}

function formatArabicTerm(term) {
  if (term === "Term 1") return "الفصل الأول";
  if (term === "Term 2") return "الفصل الثاني";
  if (term === "Term 3") return "الفصل الثالث";
  return term;
}

function formatArabicClass(className) {
  const cls = extractPrimaryClass(className);
  const map = {
    "P.1": "الصف الأول الابتدائي (P.1)",
    "P.2": "الصف الثاني الابتدائي (P.2)",
    "P.3": "الصف الثالث الابتدائي (P.3)",
    "P.4": "الصف الرابع الابتدائي (P.4)",
    "P.5": "الصف الخامس الابتدائي (P.5)",
    "P.6": "الصف السادس الابتدائي (P.6)",
    "P.7": "الصف السابع الابتدائي (P.7)"
  };
  return map[cls] || className || "-";
}

function formatDisplayDate(isoDate) {
  if (!isoDate) return "-";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (isNaN(dateObj.getTime())) return isoDate;
  return dateObj.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function renderTermDates() {
  const bucket = getBucket();
  const termEnd = bucket.termEndDate || "";
  const nextBegin = bucket.nextTermBeginDate || "";

  document.getElementById("termEndDateInput").value = termEnd;
  document.getElementById("nextTermBeginInput").value = nextBegin;

  const formattedEnd = formatDisplayDate(termEnd);
  const formattedBegin = formatDisplayDate(nextBegin);

  document.getElementById("displayTermEndEn").textContent = formattedEnd;
  document.getElementById("displayTermEndAr").textContent = formattedEnd;
  document.getElementById("displayNextTermBeginEn").textContent = formattedBegin;
  document.getElementById("displayNextTermBeginAr").textContent = formattedBegin;
}

function renderBilingualStudentInfo(pupil) {
  document.body.classList.toggle("track-secular", currentTrack === "secular");
  document.body.classList.toggle("track-theology", currentTrack === "theology");

  if (!pupil) {
    document.getElementById("displayPupilNameEn").textContent = "-";
    document.getElementById("displayPupilClassEn").textContent = "-";
    document.getElementById("displayPupilRegEn").textContent = "-";
    document.getElementById("displayTermYearEn").textContent = `${currentTerm} - ${currentYear}`;

    document.getElementById("displayPupilNameAr").textContent = "-";
    document.getElementById("displayPupilClassAr").textContent = "-";
    document.getElementById("displayPupilRegAr").textContent = "-";
    document.getElementById("displayTermYearAr").textContent = `${formatArabicTerm(currentTerm)} - ${currentYear}`;
    renderTermDates();
    return;
  }

  document.getElementById("displayPupilNameEn").textContent = pupil.name;
  document.getElementById("displayPupilClassEn").textContent = pupil.className;
  document.getElementById("displayPupilRegEn").textContent = pupil.regNo;
  document.getElementById("displayTermYearEn").textContent = `${currentTerm} - ${currentYear}`;

  document.getElementById("displayPupilNameAr").textContent = pupil.nameAr || pupil.name;
  document.getElementById("displayPupilClassAr").textContent = formatArabicClass(pupil.className);
  document.getElementById("displayPupilRegAr").textContent = pupil.regNo;
  document.getElementById("displayTermYearAr").textContent = `${formatArabicTerm(currentTerm)} - ${currentYear}`;
  renderTermDates();
}

function getFilteredPupils(bucket) {
  if (currentClassFilter === "ALL") return bucket.pupils;
  return bucket.pupils.filter((p) => extractPrimaryClass(p.className) === currentClassFilter);
}

// Graded strictly according to End-of-Term marks
function computePupilStats(pupil) {
  let midTotal = 0;
  let endTotal = 0;
  let endSum = 0;
  let totalAgg = 0;

  pupil.marks.forEach((m) => {
    const mid = clampScore(m.mid);
    const end = clampScore(m.end);
    midTotal += mid;
    endTotal += end;
    endSum += end;
    totalAgg += getPrimaryGrade(end).points;
  });

  const count = pupil.marks.length || 1;
  return {
    midTotal,
    endTotal,
    maxMarks: count * 100,
    finalAvg: endSum / count,
    agg: totalAgg,
    division: getDivision(totalAgg)
  };
}

function computeClassRank(bucket, targetPupil) {
  if (!targetPupil) return "0 / 0";

  const peerGroup = currentClassFilter === "ALL"
    ? bucket.pupils.filter(
        (p) => extractPrimaryClass(p.className) === extractPrimaryClass(targetPupil.className)
      )
    : getFilteredPupils(bucket);

  if (!peerGroup.length) return "0 / 0";

  const ranked = [...peerGroup].sort((a, b) => {
    const sa = computePupilStats(a);
    const sb = computePupilStats(b);
    if (sb.endTotal !== sa.endTotal) return sb.endTotal - sa.endTotal;
    return sa.agg - sb.agg;
  });

  const pos = ranked.findIndex((p) => p.id === targetPupil.id) + 1;
  return `${pos || 1} / ${peerGroup.length}`;
}

function computeSubjectRank(bucket, targetPupil, subjectName) {
  if (!targetPupil) return "0 / 0";

  const peerGroup = currentClassFilter === "ALL"
    ? bucket.pupils.filter(
        (p) => extractPrimaryClass(p.className) === extractPrimaryClass(targetPupil.className)
      )
    : getFilteredPupils(bucket);

  if (!peerGroup.length) return "0 / 0";

  const getSubjEnd = (pupil) => {
    const entry = pupil.marks.find((m) => m.subject === subjectName) || { mid: 0, end: 0 };
    return clampScore(entry.end);
  };

  const ranked = [...peerGroup].sort((a, b) => {
    const endDiff = getSubjEnd(b) - getSubjEnd(a);
    if (endDiff !== 0) return endDiff;

    const midA = clampScore((a.marks.find((m) => m.subject === subjectName) || {}).mid);
    const midB = clampScore((b.marks.find((m) => m.subject === subjectName) || {}).mid);
    return midB - midA;
  });

  const pos = ranked.findIndex((p) => p.id === targetPupil.id) + 1;
  return `${pos || 1} / ${peerGroup.length}`;
}

function computeSubjectPerformanceMetrics(pool, subjectName) {
  let midSum = 0;
  let endSum = 0;
  let highest = 0;
  let distinctions = 0;
  let passes = 0;
  let count = 0;

  pool.forEach((pupil) => {
    const entry = pupil.marks.find((m) => m.subject === subjectName) || { mid: 0, end: 0 };
    const mid = clampScore(entry.mid);
    const end = clampScore(entry.end);
    const gradeLabel = getPrimaryGrade(end).label;

    midSum += mid;
    endSum += end;
    if (end > highest) highest = end;
    if (gradeLabel === "D1" || gradeLabel === "D2") distinctions++;
    if (end >= 40) passes++;
    count++;
  });

  const safeCount = count || 1;
  return {
    count,
    schoolMidAvg: (midSum / safeCount).toFixed(1),
    schoolEndAvg: (endSum / safeCount).toFixed(1),
    highest: highest.toFixed(1),
    distinctions,
    passRate: ((passes / safeCount) * 100).toFixed(0)
  };
}

function getSummarySubjects(pool) {
  if (currentTrack === "theology") return THEOLOGY_SUBJECTS;
  if (currentClassFilter !== "ALL") {
    return getSubjectsForClass("secular", currentClassFilter);
  }
  const hasUpper = pool.some((p) => !isLowerPrimaryClass(p.className));
  return hasUpper ? SECULAR_SUBJECTS : LOWER_PRIMARY_SECULAR_SUBJECTS;
}

function renderPupilDropdown() {
  const bucket = getBucket();
  const visiblePupils = getFilteredPupils(bucket);
  const select = document.getElementById("pupilSelect");
  select.innerHTML = "";

  if (!visiblePupils.length) {
    selectedPupilId = null;
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = currentClassFilter === "ALL"
      ? "No pupils in roster"
      : `No pupils in ${currentClassFilter}`;
    select.appendChild(opt);
    return;
  }

  if (!visiblePupils.some((p) => p.id === selectedPupilId)) {
    selectedPupilId = visiblePupils[0].id;
  }

  visiblePupils.forEach((p, idx) => {
    const opt = document.createElement("option");
    opt.value = p.id;
    const statusMark = isPupilApproved(bucket, p) ? "✓" : "•";
    opt.textContent = `${idx + 1}. ${statusMark} ${p.name} (${p.className})`;
    if (p.id === selectedPupilId) opt.selected = true;
    select.appendChild(opt);
  });
}

function getActivePupil() {
  const bucket = getBucket();
  return bucket.pupils.find((p) => p.id === selectedPupilId) || null;
}

function applyReportLanguageFormat() {
  const fmt = reportFormats[currentTrack];
  document.getElementById("reportTrackSubtitle").textContent = fmt.subtitle;
  document.getElementById("lblMidTotal").textContent = fmt.midTotal;
  document.getElementById("lblEndTotal").textContent = fmt.endTotal;
  document.getElementById("lblFinalAvg").textContent = fmt.finalAvg;
  document.getElementById("lblAgg").textContent = fmt.agg;
  document.getElementById("lblDiv").textContent = fmt.div;
  document.getElementById("lblRank").textContent = fmt.rank;
  document.getElementById("rankLockedText").textContent = fmt.rankLocked;
  document.getElementById("lblTeacherComment").textContent = fmt.teacherComment;
  document.getElementById("lblHeadComment").textContent = fmt.headComment;
  document.getElementById("teacherComment").placeholder = fmt.teacherPlaceholder;
  document.getElementById("headComment").placeholder = fmt.headPlaceholder;
  document.getElementById("lblTeacherSig").textContent = fmt.teacherSig;
  document.getElementById("lblHeadSig").textContent = fmt.headSig;
  document.getElementById("lblStamp").textContent = fmt.stamp;
}

function renderSubjectMarkSheet() {
  const cardEl = document.getElementById("reportCard");
  const rankSheetEl = document.getElementById("classRankSheet");
  const markSheetEl = document.getElementById("subjectMarkSheet");
  if (!markSheetEl) return;

  const isMarkSheetMode = currentViewMode === "marksheet";
  markSheetEl.style.display = isMarkSheetMode ? "block" : "none";

  if (!isMarkSheetMode) return;

  cardEl.style.display = "none";
  rankSheetEl.style.display = "none";

  const bucket = getBucket();
  const pool = getFilteredPupils(bucket);
  const canEditMarks = currentRole === "teacher" || currentRole === "headteacher";
  const fmt = reportFormats[currentTrack];

  document.getElementById("markSheetSchoolTitle").textContent =
    document.getElementById("schoolNameHeading").textContent;
  document.getElementById("markSheetContactLine").textContent =
    document.getElementById("schoolContactLine").textContent;

  const mainBadgeSrc = document.getElementById("badgeImg").getAttribute("src");
  const msBadgeImg = document.getElementById("markSheetBadgeImg");
  const msBadgePlaceholder = document.getElementById("markSheetBadgePlaceholder");
  if (mainBadgeSrc) {
    msBadgeImg.src = mainBadgeSrc;
    msBadgePlaceholder.style.display = "none";
  } else {
    msBadgeImg.removeAttribute("src");
    msBadgePlaceholder.style.display = "inline";
  }

  document.getElementById("msTrackLabel").textContent = currentTrack === "secular"
    ? "Secular Report (English)"
    : "Islamic Theology Report (English + Arabic)";
  document.getElementById("msClassLabel").textContent = currentClassFilter === "ALL"
    ? "All Classes (P.1–P.7)"
    : currentClassFilter;
  document.getElementById("msTermYearLabel").textContent = `${currentTerm} - ${currentYear}`;

  const subjects = getSummarySubjects(pool);
  const subjSelect = document.getElementById("markSheetSubjectSelect");
  subjSelect.innerHTML = "";

  if (!subjects.includes(currentMarkSheetSubject)) {
    currentMarkSheetSubject = subjects[0] || "";
  }

  subjects.forEach((subj) => {
    const opt = document.createElement("option");
    opt.value = subj;
    opt.textContent = subj;
    if (subj === currentMarkSheetSubject) opt.selected = true;
    subjSelect.appendChild(opt);
  });

  document.getElementById("markSheetSubtitle").textContent = currentMarkSheetSubject
    ? `SUBJECT MARK SHEET — ${currentMarkSheetSubject.toUpperCase()}`
    : "SUBJECT MARK SHEET — PAPER ENTRY";

  const tbody = document.getElementById("markSheetBody");
  tbody.innerHTML = "";

  if (!pool.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="center">No pupils found for this selection.</td></tr>`;
    return;
  }

  pool.forEach((pupil, idx) => {
    let entryIdx = pupil.marks.findIndex((m) => m.subject === currentMarkSheetSubject);
    if (entryIdx === -1) {
      pupil.marks.push({ subject: currentMarkSheetSubject, mid: 0, end: 0 });
      entryIdx = pupil.marks.length - 1;
    }

    const entry = pupil.marks[entryIdx];
    const mid = clampScore(entry.mid);
    const end = clampScore(entry.end);
    const gradeObj = getPrimaryGrade(end);

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="center">${idx + 1}</td>
      <td><strong>${pupil.name}</strong></td>
      <td>${pupil.className}</td>
      <td class="center">
        <input type="number" class="ms-input ms-mid" min="0" max="100" value="${mid}" ${canEditMarks ? "" : "disabled"}>
      </td>
      <td class="center">
        <input type="number" class="ms-input ms-end" min="0" max="100" value="${end}" ${canEditMarks ? "" : "disabled"}>
      </td>
      <td class="center ms-grade"><strong>${gradeObj.label}</strong></td>
      <td class="center ms-remark">${fmt.remarks[gradeObj.label]}</td>
    `;

    tr.querySelector(".ms-mid").addEventListener("input", (e) => {
      pupil.marks[entryIdx].mid = clampScore(e.target.value);
      saveArchive();
    });

    tr.querySelector(".ms-end").addEventListener("input", (e) => {
      const val = clampScore(e.target.value);
      pupil.marks[entryIdx].end = val;
      const g = getPrimaryGrade(val);
      tr.querySelector(".ms-grade").innerHTML = `<strong>${g.label}</strong>`;
      tr.querySelector(".ms-remark").textContent = fmt.remarks[g.label];
      saveArchive();
    });

    tbody.appendChild(tr);
  });
}

function renderSchoolSubjectPerformance(bucket, pool, canViewRanks) {
  const perfBlock = document.getElementById("schoolSubjectPerfBlock");
  const tbody = document.getElementById("schoolSubjectPerfBody");
  if (!perfBlock || !tbody) return;

  tbody.innerHTML = "";

  if (!canViewRanks || !pool.length) {
    perfBlock.style.display = "none";
    return;
  }

  perfBlock.style.display = "block";
  const subjects = getSummarySubjects(pool);

  subjects.forEach((subj) => {
    const matchingPool = pool.filter((p) => p.marks.some((m) => m.subject === subj));
    const targetPool = matchingPool.length ? matchingPool : pool;
    const perf = computeSubjectPerformanceMetrics(targetPool, subj);

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${subj}</strong></td>
      <td class="center">${perf.count}</td>
      <td class="center">${perf.schoolMidAvg}%</td>
      <td class="center"><strong>${perf.schoolEndAvg}%</strong></td>
      <td class="center">${perf.highest}%</td>
      <td class="center">${perf.distinctions} / ${perf.count}</td>
      <td class="center">${perf.passRate}%</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderClassRankSheet() {
  const bucket = getBucket();
  const isHead = currentRole === "headteacher";
  const isSecretary = currentRole === "secretary";
  const canViewRanks = Boolean(bucket.approved) || isHead;

  const cardEl = document.getElementById("reportCard");
  const sheetEl = document.getElementById("classRankSheet");
  const markSheetEl = document.getElementById("subjectMarkSheet");
  const isSheetMode = currentViewMode === "ranksheet";
  const isMarkSheetMode = currentViewMode === "marksheet";

  cardEl.style.display = (!isSheetMode && !isMarkSheetMode) ? "block" : "none";
  sheetEl.style.display = isSheetMode ? "block" : "none";
  if (markSheetEl) markSheetEl.style.display = isMarkSheetMode ? "block" : "none";

  if (isMarkSheetMode) {
    renderSubjectMarkSheet();
    return;
  }
  if (!isSheetMode) return;

  document.getElementById("sheetSchoolTitle").textContent =
    document.getElementById("schoolNameHeading").textContent;
  document.getElementById("sheetContactLine").textContent =
    document.getElementById("schoolContactLine").textContent;

  const mainBadgeSrc = document.getElementById("badgeImg").getAttribute("src");
  const sheetBadgeImg = document.getElementById("sheetBadgeImg");
  const sheetBadgePlaceholder = document.getElementById("sheetBadgePlaceholder");
  if (mainBadgeSrc) {
    sheetBadgeImg.src = mainBadgeSrc;
    sheetBadgePlaceholder.style.display = "none";
  } else {
    sheetBadgeImg.removeAttribute("src");
    sheetBadgePlaceholder.style.display = "inline";
  }

  document.getElementById("sheetSubtitle").textContent = currentClassFilter === "ALL"
    ? "CLASS RANK SHEET — ALL CLASSES (P.1–P.7)"
    : `CLASS RANK SHEET — ${currentClassFilter}`;

  document.getElementById("sheetTrackLabel").textContent = currentTrack === "secular"
    ? "Secular Report (English)"
    : "Islamic Theology Report (English + Arabic)";
  document.getElementById("sheetClassLabel").textContent = currentClassFilter === "ALL"
    ? "All Classes (P.1–P.7)"
    : currentClassFilter;
  document.getElementById("sheetTermYearLabel").textContent = `${currentTerm} - ${currentYear}`;

  const pool = getFilteredPupils(bucket);
  const canExportCsv = (isHead || isSecretary) && canViewRanks && pool.length > 0;
  document.getElementById("downloadCsvBtn").disabled = !canExportCsv;

  const lockedBanner = document.getElementById("rankSheetLockedBanner");
  const tbody = document.getElementById("rankSheetBody");
  tbody.innerHTML = "";

  if (!canViewRanks) {
    lockedBanner.style.display = "block";
    renderSchoolSubjectPerformance(bucket, pool, false);
    return;
  }
  lockedBanner.style.display = "none";

  if (!pool.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="8" class="center">No pupils found for this selection.</td>`;
    tbody.appendChild(tr);
    renderSchoolSubjectPerformance(bucket, pool, true);
    return;
  }

  const rankedList = [...pool].sort((a, b) => {
    const sa = computePupilStats(a);
    const sb = computePupilStats(b);
    if (sb.endTotal !== sa.endTotal) return sb.endTotal - sa.endTotal;
    return sa.agg - sb.agg;
  });

  rankedList.forEach((p, idx) => {
    const stats = computePupilStats(p);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="center"><strong>${idx + 1}</strong></td>
      <td>${p.name}</td>
      <td>${p.className}</td>
      <td class="center">${stats.midTotal} / ${stats.maxMarks}</td>
      <td class="center">${stats.endTotal} / ${stats.maxMarks}</td>
      <td class="center">${stats.finalAvg.toFixed(1)}%</td>
      <td class="center"><strong>${stats.agg}</strong></td>
      <td class="center">${stats.division}</td>
    `;
    tbody.appendChild(tr);
  });

  renderSchoolSubjectPerformance(bucket, pool, true);
}

function renderActiveReport() {
  renderPupilDropdown();
  applyReportLanguageFormat();

  const bucket = getBucket();
  const pupil = getActivePupil();
  const fmt = reportFormats[currentTrack];

  document.getElementById("secularPanel").style.display = currentTrack === "secular" ? "block" : "none";
  document.getElementById("theologyPanel").style.display = currentTrack === "theology" ? "block" : "none";

  const tbody = document.getElementById(currentTrack === "secular" ? "secularBody" : "theologyBody");
  tbody.innerHTML = "";

  if (!pupil) {
    renderBilingualStudentInfo(null);
    document.getElementById("midTotalDisplay").textContent = "0 / 0";
    document.getElementById("endTotalDisplay").textContent = "0 / 0";
    document.getElementById("finalAvgDisplay").textContent = "0%";
    document.getElementById("aggDisplay").textContent = "0";
    document.getElementById("divDisplay").textContent = "-";
    document.getElementById("rankUnlockedDisplay").textContent = "0 / 0";
    document.getElementById("teacherComment").value = "";
    document.getElementById("headComment").value = "";
    renderClassRankSheet();
    applyPermissions();
    return;
  }

  renderBilingualStudentInfo(pupil);

  if (currentTrack === "secular") {
    const tierLabel = isLowerPrimaryClass(pupil.className)
      ? "LOWER PRIMARY (P.1–P.3)"
      : "UPPER PRIMARY (P.4–P.7)";
    document.getElementById("secularHeading").textContent =
      `SECULAR SUBJECTS — ${tierLabel} END-OF-TERM RESULTS`;
  }

  const canEditMarks = currentRole === "teacher";
  const canViewRanks = isPupilApproved(bucket, pupil) || currentRole === "headteacher";

  pupil.marks.forEach((m, index) => {
    const mid = clampScore(m.mid);
    const end = clampScore(m.end);
    const gradeObj = getPrimaryGrade(end);
    const subjRankText = computeSubjectRank(bucket, pupil, m.subject);
    const subjRankCellHtml = canViewRanks
      ? `<span class="subj-rank-value">${subjRankText}</span>`
      : `<span class="subj-rank-locked">Locked</span>`;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${m.subject}</td>
      <td class="center"><input type="number" class="mark-input mid-mark" min="0" max="100" value="${mid}" ${canEditMarks ? "" : "disabled"}></td>
      <td class="center"><input type="number" class="mark-input end-mark" min="0" max="100" value="${end}" ${canEditMarks ? "" : "disabled"}></td>
      <td class="center avg-cell">${end.toFixed(1)}</td>
      <td class="center grade-cell">${gradeObj.label}</td>
      <td class="center subj-rank-cell">${subjRankCellHtml}</td>
      <td class="remark-cell">${fmt.remarks[gradeObj.label]}</td>
    `;

    tr.querySelector(".mid-mark").addEventListener("input", (e) => {
      pupil.marks[index].mid = clampScore(e.target.value);
      saveArchive();
      renderActiveReport();
    });

    tr.querySelector(".end-mark").addEventListener("input", (e) => {
      pupil.marks[index].end = clampScore(e.target.value);
      saveArchive();
      renderActiveReport();
    });

    tbody.appendChild(tr);
  });

  const stats = computePupilStats(pupil);
  document.getElementById("midTotalDisplay").textContent = `${stats.midTotal} / ${stats.maxMarks}`;
  document.getElementById("endTotalDisplay").textContent = `${stats.endTotal} / ${stats.maxMarks}`;
  document.getElementById("finalAvgDisplay").textContent = `${stats.finalAvg.toFixed(1)}%`;
  document.getElementById("aggDisplay").textContent = stats.agg;
  document.getElementById("divDisplay").textContent = stats.division;
  document.getElementById("rankUnlockedDisplay").textContent = computeClassRank(bucket, pupil);

  document.getElementById("teacherComment").value = pupil.teacherComment || "";
  document.getElementById("headComment").value = pupil.headComment || "";

  renderClassRankSheet();
  applyPermissions();
}

function applyPermissions() {
  if (!currentRole) return;
  const bucket = getBucket();
  const activePupil = getActivePupil();
  const isApproved = isPupilApproved(bucket, activePupil);

  const isTeacher = currentRole === "teacher";
  const isSecretary = currentRole === "secretary";
  const isHead = currentRole === "headteacher";

  const roleLabels = {
    teacher: "Role: Teacher",
    secretary: "Role: Secretary",
    headteacher: "Role: Admin / Headteacher"
  };
  document.getElementById("activeRoleBadge").textContent = roleLabels[currentRole];

  document.getElementById("headApprovalPanel").style.display = isHead ? "flex" : "none";
  document.getElementById("passwordManagerPanel").style.display = isHead ? "flex" : "none";
  document.getElementById("backupManagerPanel").style.display = isHead ? "flex" : "none";

  const badge = document.getElementById("approvalStatusBadge");
  if (activePupil) {
    badge.textContent = isApproved
      ? `Status: Approved (${activePupil.name})`
      : `Status: Held / Pending Approval (${activePupil.name})`;
  } else {
    badge.textContent = "Status: No Pupil Selected";
  }
  badge.classList.toggle("approved", isApproved);
  badge.classList.toggle("held", Boolean(activePupil) && !isApproved);

  const toggleBtn = document.getElementById("togglePupilApproveBtn");
  if (toggleBtn) {
    toggleBtn.disabled = !activePupil;
    toggleBtn.textContent = isApproved ? "Hold This Pupil (Fees)" : "Approve This Pupil";
  }

  const canViewRanks = isApproved || isHead;
  document.getElementById("rankUnlockedDisplay").style.display = canViewRanks ? "inline" : "none";
  document.getElementById("rankLockedText").style.display = canViewRanks ? "none" : "inline";

  const canManageRoster = isTeacher || isHead;
  document.getElementById("addPupilBtn").disabled = !canManageRoster;
  document.getElementById("removePupilBtn").disabled = !canManageRoster || !activePupil;
  document.getElementById("carryOverBtn").disabled = !canManageRoster || !bucket.pupils.length;
  document.getElementById("promoteClassesCheckbox").disabled = !canManageRoster;

  const canEditDates = isHead || isSecretary;
  document.getElementById("termEndDateInput").disabled = !canEditDates;
  document.getElementById("nextTermBeginInput").disabled = !canEditDates;

  document.getElementById("teacherComment").disabled = !isTeacher;
  document.getElementById("headComment").disabled = !isHead;

  document.getElementById("teacherSigWrap").style.display = isTeacher ? "inline-block" : "none";
  document.getElementById("headSigWrap").style.display = isHead ? "inline-block" : "none";
  document.getElementById("stampWrap").style.display = (isHead || isSecretary) ? "inline-block" : "none";
  document.getElementById("badgeUploadWrap").style.display = (isHead || isSecretary) ? "inline-block" : "none";

  const canPrint = isSecretary && isApproved;
  document.getElementById("printBtn").disabled = !canPrint;
  document.body.classList.toggle("print-blocked", !canPrint);

  renderClassRankSheet();
}

function getNextYearAndTerm(year, term) {
  const years = ["2026", "2027", "2028", "2029", "2030"];
  const yIdx = years.indexOf(String(year));

  if (term === "Term 1") return { nextYear: years[yIdx], nextTerm: "Term 2" };
  if (term === "Term 2") return { nextYear: years[yIdx], nextTerm: "Term 3" };
  if (term === "Term 3") {
    if (yIdx < years.length - 1) {
      return { nextYear: years[yIdx + 1], nextTerm: "Term 1" };
    }
    return null;
  }
  return null;
}

function promotePrimaryClass(className) {
  const trimmed = (className || "").trim();

  const numMatch = trimmed.match(/\bP\.?\s*([1-7])\b/i);
  if (numMatch) {
    const currentNum = parseInt(numMatch[1], 10);
    const nextNum = Math.min(7, currentNum + 1);
    return trimmed.replace(/\b(P\.?\s*)([1-7])\b/i, `$1${nextNum}`);
  }

  const wordMap = {
    one: { nextWord: "Two", nextShort: "P.2" },
    two: { nextWord: "Three", nextShort: "P.3" },
    three: { nextWord: "Four", nextShort: "P.4" },
    four: { nextWord: "Five", nextShort: "P.5" },
    five: { nextWord: "Six", nextShort: "P.6" },
    six: { nextWord: "Seven", nextShort: "P.7" },
    seven: { nextWord: "Seven", nextShort: "P.7" }
  };

  const lower = trimmed.toLowerCase();
  for (const key of Object.keys(wordMap)) {
    if (new RegExp(`\\bprimary\\s+${key}\\b`, "i").test(lower)) {
      const { nextWord, nextShort } = wordMap[key];
      return `Primary ${nextWord} (${nextShort})`;
    }
  }

  return trimmed;
}

// ADD PUPIL HANDLER
document.getElementById("addPupilBtn").addEventListener("click", () => {
  if (currentRole !== "teacher" && currentRole !== "headteacher") return;

  const nameInput = document.getElementById("newPupilName");
  const nameArInput = document.getElementById("newPupilNameAr");
  const classInput = document.getElementById("newPupilClass");
  const regInput = document.getElementById("newPupilReg");

  const name = nameInput.value.trim();
  if (!name) {
    alert("Please enter the pupil's name.");
    return;
  }

  const defaultClass = currentClassFilter !== "ALL" ? currentClassFilter : "Primary Seven (P.7)";
  const className = classInput.value.trim() || defaultClass;
  const regNo = regInput.value.trim() || `${currentYear}-${Math.floor(100 + Math.random() * 900)}`;
  const subjects = getSubjectsForClass(currentTrack, className);

  const newPupil = {
    id: `p-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name,
    nameAr: nameArInput ? nameArInput.value.trim() : "",
    className,
    regNo,
    approved: false,
    marks: subjects.map((subject) => ({ subject, mid: 0, end: 0 })),
    teacherComment: "",
    headComment: ""
  };

  const bucket = getBucket();
  bucket.pupils.push(newPupil);
  selectedPupilId = newPupil.id;

  nameInput.value = "";
  if (nameArInput) nameArInput.value = "";
  classInput.value = "";
  regInput.value = "";

  saveArchive();
  renderActiveReport();
});

// REMOVE PUPIL HANDLER
document.getElementById("removePupilBtn").addEventListener("click", () => {
  if (currentRole !== "teacher" && currentRole !== "headteacher") return;
  const pupil = getActivePupil();
  if (!pupil) return;

  const confirmed = confirm(`Remove "${pupil.name}" from ${currentTerm} (${currentYear})?`);
  if (!confirmed) return;

  const bucket = getBucket();
  bucket.pupils = bucket.pupils.filter((p) => p.id !== pupil.id);
  selectedPupilId = bucket.pupils.length ? bucket.pupils[0].id : null;

  saveArchive();
  renderActiveReport();
});

// CARRY OVER RETURNING PUPILS TO NEXT TERM HANDLER
document.getElementById("carryOverBtn").addEventListener("click", () => {
  if (currentRole !== "teacher" && currentRole !== "headteacher") return;

  const sourceBucket = getBucket();
  if (!sourceBucket.pupils.length) return;

  const next = getNextYearAndTerm(currentYear, currentTerm);
  if (!next) {
    alert("Already at Term 3 of 2030 (the final term in the 2026–2030 archive).");
    return;
  }

  const isNewYearRollover = currentTerm === "Term 3" && next.nextTerm === "Term 1";
  const shouldPromote = isNewYearRollover && document.getElementById("promoteClassesCheckbox").checked;

  const confirmed = confirm(
    `Carry over ${sourceBucket.pupils.length} active pupil(s) from ${currentTerm} (${currentYear}) to ${next.nextTerm} (${next.nextYear})${shouldPromote ? " with automatic class promotion" : ""}?`
  );
  if (!confirmed) return;

  const savedYear = currentYear;
  const savedTerm = currentTerm;
  currentYear = next.nextYear;
  currentTerm = next.nextTerm;
  const destBucket = getBucket();
  currentYear = savedYear;
  currentTerm = savedTerm;

  let addedCount = 0;

  sourceBucket.pupils.forEach((pupil) => {
    const promotedClass = shouldPromote
      ? promotePrimaryClass(pupil.className)
      : pupil.className;

    const destSubjects = getSubjectsForClass(currentTrack, promotedClass);

    const alreadyExists = destBucket.pupils.some(
      (existing) =>
        existing.regNo.trim().toLowerCase() === pupil.regNo.trim().toLowerCase() &&
        existing.name.trim().toLowerCase() === pupil.name.trim().toLowerCase()
    );

    if (!alreadyExists) {
      destBucket.pupils.push({
        id: `p-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
        name: pupil.name,
        nameAr: pupil.nameAr || "",
        className: promotedClass,
        regNo: pupil.regNo,
        approved: false,
        marks: destSubjects.map((subject) => ({ subject, mid: 0, end: 0 })),
        teacherComment: "",
        headComment: ""
      });
      addedCount++;
    }
  });

  saveArchive();

  currentYear = next.nextYear;
  currentTerm = next.nextTerm;
  document.getElementById("yearSelect").value = currentYear;
  document.getElementById("termSelect").value = currentTerm;
  selectedPupilId = destBucket.pupils.length ? destBucket.pupils[0].id : null;

  renderActiveReport();
  alert(
    `Carried over ${addedCount} pupil(s) into ${currentTerm} (${currentYear})${shouldPromote ? " and promoted classes" : ""}.`
  );
});

// SELECTORS, SUBJECT MARK SHEET & TERM DATES
document.getElementById("classFilterSelect").addEventListener("change", (e) => {
  currentClassFilter = e.target.value;
  selectedPupilId = null;
  renderActiveReport();
});

document.getElementById("viewModeSelect").addEventListener("change", (e) => {
  currentViewMode = e.target.value;
  renderClassRankSheet();
});

document.getElementById("markSheetSubjectSelect").addEventListener("change", (e) => {
  currentMarkSheetSubject = e.target.value;
  renderSubjectMarkSheet();
});

document.getElementById("pupilSelect").addEventListener("change", (e) => {
  selectedPupilId = e.target.value;
  renderActiveReport();
});

document.getElementById("trackSelect").addEventListener("change", (e) => {
  currentTrack = e.target.value;
  selectedPupilId = null;
  renderActiveReport();
});

document.getElementById("yearSelect").addEventListener("change", (e) => {
  currentYear = e.target.value;
  selectedPupilId = null;
  renderActiveReport();
});

document.getElementById("termSelect").addEventListener("change", (e) => {
  currentTerm = e.target.value;
  selectedPupilId = null;
  renderActiveReport();
});

document.getElementById("termEndDateInput").addEventListener("change", (e) => {
  const bucket = getBucket();
  bucket.termEndDate = e.target.value;
  saveArchive();
  renderTermDates();
});

document.getElementById("nextTermBeginInput").addEventListener("change", (e) => {
  const bucket = getBucket();
  bucket.nextTermBeginDate = e.target.value;
  saveArchive();
  renderTermDates();
});

// SAVE COMMENTS AS TYPED
document.getElementById("teacherComment").addEventListener("input", (e) => {
  const pupil = getActivePupil();
  if (!pupil) return;
  pupil.teacherComment = e.target.value;
  saveArchive();
});

document.getElementById("headComment").addEventListener("input", (e) => {
  const pupil = getActivePupil();
  if (!pupil) return;
  pupil.headComment = e.target.value;
  saveArchive();
});

// LOGIN & LOGOUT
document.getElementById("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const selectedRole = document.getElementById("loginRole").value;
  const enteredPassword = document.getElementById("loginPassword").value;
  const errorEl = document.getElementById("loginError");

  if (enteredPassword === ROLE_PASSWORDS[selectedRole]) {
    currentRole = selectedRole;
    errorEl.textContent = "";
    document.getElementById("loginPassword").value = "";
    document.getElementById("loginScreen").style.display = "none";
    document.getElementById("appContainer").style.display = "block";
    renderActiveReport();
  } else {
    errorEl.textContent = "Access Denied: Incorrect password. Please contact the Headteacher for assistance or a password reset.";
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  currentRole = null;
  document.getElementById("appContainer").style.display = "none";
  document.getElementById("loginScreen").style.display = "flex";
  document.body.classList.add("print-blocked");
});

// APPROVE ALL IN ACTIVE FILTER
document.getElementById("approveAllBtn").addEventListener("click", () => {
  if (currentRole !== "headteacher") return;
  const bucket = getBucket();
  const pool = getFilteredPupils(bucket);
  if (!pool.length) return;

  pool.forEach((p) => { p.approved = true; });
  bucket.approved = bucket.pupils.every((p) => p.approved === true);
  saveArchive();
  renderActiveReport();
});

// HOLD OR APPROVE THE CURRENTLY SELECTED PUPIL
document.getElementById("togglePupilApproveBtn").addEventListener("click", () => {
  if (currentRole !== "headteacher") return;
  const bucket = getBucket();
  const pupil = getActivePupil();
  if (!pupil) return;

  pupil.approved = !isPupilApproved(bucket, pupil);
  bucket.approved = bucket.pupils.every((p) => p.approved === true);
  saveArchive();
  renderActiveReport();
});

// OPEN "APPROVE ALL EXCEPT..." MODAL FOR SCHOOL FEES HOLDS
document.getElementById("approveExceptBtn").addEventListener("click", () => {
  if (currentRole !== "headteacher") return;
  const bucket = getBucket();
  const pool = getFilteredPupils(bucket);
  if (!pool.length) {
    alert("No pupils in this class filter to approve.");
    return;
  }

  const list = document.getElementById("exceptChecklist");
  list.innerHTML = "";

  pool.forEach((p) => {
    const isCurrentlyHeld = !isPupilApproved(bucket, p);
    const row = document.createElement("div");
    row.className = "except-item";
    row.innerHTML = `
      <label>
        <input type="checkbox" class="except-checkbox" value="${p.id}" ${isCurrentlyHeld ? "checked" : ""}>
        <span><strong>${p.name}</strong> (${p.className})</span>
      </label>
      <span style="font-size:11px; color:${isCurrentlyHeld ? "#b91c1c" : "#15803d"}; font-weight:700;">
        ${isCurrentlyHeld ? "Held" : "Approved"}
      </span>
    `;
    list.appendChild(row);
  });

  document.getElementById("approveExceptModal").style.display = "flex";
});

document.getElementById("cancelExceptBtn").addEventListener("click", () => {
  document.getElementById("approveExceptModal").style.display = "none";
});

document.getElementById("applyExceptBtn").addEventListener("click", () => {
  if (currentRole !== "headteacher") return;
  const bucket = getBucket();
  const pool = getFilteredPupils(bucket);
  const heldIds = new Set(
    Array.from(document.querySelectorAll(".except-checkbox:checked")).map((cb) => cb.value)
  );

  pool.forEach((p) => {
    p.approved = !heldIds.has(p.id);
  });
  bucket.approved = bucket.pupils.every((p) => p.approved === true);

  document.getElementById("approveExceptModal").style.display = "none";
  saveArchive();
  renderActiveReport();
});

// ADMIN PASSWORD UPDATE
document.getElementById("savePasswordBtn").addEventListener("click", () => {
  if (currentRole !== "headteacher") return;

  const targetRole = document.getElementById("targetRoleSelect").value;
  const newPw = document.getElementById("newRolePassword").value.trim();
  const feedback = document.getElementById("pwFeedback");

  if (newPw.length < 4) {
    feedback.style.color = "#dc2626";
    feedback.textContent = "Minimum 4 characters required.";
    return;
  }

  ROLE_PASSWORDS[targetRole] = newPw;
  localStorage.setItem(PW_STORAGE_KEY, JSON.stringify(ROLE_PASSWORDS));

  document.getElementById("newRolePassword").value = "";
  feedback.style.color = "#15803d";
  feedback.textContent = "Password updated!";
  setTimeout(() => { feedback.textContent = ""; }, 3000);
});

// ADMIN BACKUP 5-YEAR DATA (2026–2030) TO JSON FILE
document.getElementById("backupDataBtn").addEventListener("click", () => {
  if (currentRole !== "headteacher") return;

  const feedback = document.getElementById("backupFeedback");
  const payload = {
    app: "Al-Hidaayah Nursery & Primary School — Report Card PWA",
    archiveRange: "2026-2030",
    exportedAt: new Date().toISOString(),
    archive,
    rolePasswords: ROLE_PASSWORDS
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);

  const link = document.createElement("a");
  link.href = url;
  link.download = `al-hidaayah-report-archive-2026-2030-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  feedback.style.color = "#15803d";
  feedback.textContent = "Backup downloaded!";
  setTimeout(() => { feedback.textContent = ""; }, 3000);
});

// ADMIN RESTORE BACKUP FROM JSON FILE
document.getElementById("restoreDataInput").addEventListener("change", (e) => {
  if (currentRole !== "headteacher") return;

  const file = e.target.files[0];
  const feedback = document.getElementById("backupFeedback");
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const restoredArchive = parsed.archive && typeof parsed.archive === "object"
        ? parsed.archive
        : parsed;

      if (!restoredArchive || typeof restoredArchive !== "object" || !restoredArchive["2026"]) {
        throw new Error("Invalid archive structure");
      }

      const confirmed = confirm(
        "Restore this backup? This will overwrite current 2026–2030 pupil records in this browser."
      );
      if (!confirmed) {
        e.target.value = "";
        return;
      }

      archive = restoredArchive;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(archive));

      if (parsed.rolePasswords && typeof parsed.rolePasswords === "object") {
        ROLE_PASSWORDS = { ...DEFAULT_PASSWORDS, ...parsed.rolePasswords };
        localStorage.setItem(PW_STORAGE_KEY, JSON.stringify(ROLE_PASSWORDS));
      }

      selectedPupilId = null;
      renderActiveReport();

      feedback.style.color = "#15803d";
      feedback.textContent = "Backup restored successfully!";
      setTimeout(() => { feedback.textContent = ""; }, 3500);
    } catch (_) {
      feedback.style.color = "#dc2626";
      feedback.textContent = "Invalid backup JSON file.";
    } finally {
      e.target.value = "";
    }
  };
  reader.readAsText(file);
});

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// DOWNLOAD RANK SHEET CSV WITH PUPIL ROWS + SUBJECT PERFORMANCE SUMMARY AT BOTTOM
document.getElementById("downloadCsvBtn").addEventListener("click", () => {
  const bucket = getBucket();
  const isHead = currentRole === "headteacher";
  const isSecretary = currentRole === "secretary";
  const canViewRanks = Boolean(bucket.approved) || isHead;
  const feedback = document.getElementById("csvFeedback");

  if ((!isHead && !isSecretary) || !canViewRanks) {
    alert("CSV export requires Admin rank approval and Admin or Secretary access.");
    return;
  }

  const pool = getFilteredPupils(bucket);
  if (!pool.length) return;

  const subjects = getSummarySubjects(pool);

  const rankedList = [...pool].sort((a, b) => {
    const sa = computePupilStats(a);
    const sb = computePupilStats(b);
    if (sb.endTotal !== sa.endTotal) return sb.endTotal - sa.endTotal;
    return sa.agg - sb.agg;
  });

  const subjectHeaders = subjects.flatMap((subj) => [
    `${subj} - Mid`,
    `${subj} - End`,
    `${subj} - Grade`
  ]);

  const headers = [
    "Rank",
    "Pupil Name",
    "Class",
    "Reg / Index No",
    "Track",
    "Term",
    "Year",
    ...subjectHeaders,
    "Mid-Term Total",
    "End-of-Term Total",
    "End-Term Average (%)",
    "Aggregate",
    "Division"
  ];

  const pupilRows = rankedList.map((p, idx) => {
    const stats = computePupilStats(p);

    const subjectCells = subjects.flatMap((subj) => {
      const entry = p.marks.find((m) => m.subject === subj);
      if (!entry) return ["-", "-", "-"];
      const mid = clampScore(entry.mid);
      const end = clampScore(entry.end);
      const grade = getPrimaryGrade(end).label;
      return [mid, end, grade];
    });

    return [
      idx + 1,
      p.name,
      p.className,
      p.regNo,
      currentTrack === "secular" ? "Secular (English)" : "Islamic Theology (English + Arabic)",
      currentTerm,
      currentYear,
      ...subjectCells,
      `${stats.midTotal} / ${stats.maxMarks}`,
      `${stats.endTotal} / ${stats.maxMarks}`,
      stats.finalAvg.toFixed(1),
      stats.agg,
      stats.division
    ].map(escapeCsvCell).join(",");
  });

  const summaryTitleRow = ["OVERALL SCHOOL PERFORMANCE BY SUBJECT"].map(escapeCsvCell).join(",");
  const summaryHeadersRow = [
    "Subject",
    "Pupils",
    "School Mid Avg (%)",
    "School End Avg (%)",
    "Highest End Score (%)",
    "Distinctions (D1-D2)",
    "Pass Rate (>=40%)"
  ].map(escapeCsvCell).join(",");

  const summaryRows = subjects.map((subj) => {
    const matchingPool = pool.filter((p) => p.marks.some((m) => m.subject === subj));
    const targetPool = matchingPool.length ? matchingPool : pool;
    const perf = computeSubjectPerformanceMetrics(targetPool, subj);
    return [
      subj,
      perf.count,
      `${perf.schoolMidAvg}%`,
      `${perf.schoolEndAvg}%`,
      `${perf.highest}%`,
      `${perf.distinctions} / ${perf.count}`,
      `${perf.passRate}%`
    ].map(escapeCsvCell).join(",");
  });

  const allLines = [
    headers.map(escapeCsvCell).join(","),
    ...pupilRows,
    "",
    summaryTitleRow,
    summaryHeadersRow,
    ...summaryRows
  ];

  const csvContent = "\uFEFF" + allLines.join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const classSlug = currentClassFilter === "ALL" ? "all-classes" : currentClassFilter.toLowerCase();
  const trackSlug = currentTrack;
  const termSlug = currentTerm.toLowerCase().replace(/\s+/g, "-");

  const link = document.createElement("a");
  link.href = url;
  link.download = `al-hidaayah-rank-sheet-${trackSlug}-${classSlug}-${termSlug}-${currentYear}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  if (feedback) {
    feedback.textContent = "CSV with rankings & subject performance downloaded!";
    setTimeout(() => { feedback.textContent = ""; }, 3000);
  }
});

// PRINT HANDLER (PER-PUPIL FEES HOLD)
function handlePrint() {
  const bucket = getBucket();
  const pupil = getActivePupil();
  if (currentRole !== "secretary" || !isPupilApproved(bucket, pupil)) {
    alert("Printing blocked: This pupil's report card has not been approved by the Admin / Headteacher (possible school fees hold).");
    return;
  }
  window.print();
}

// IMAGE UPLOADS
function bindImageUpload(inputId, imgId, placeholderId = null) {
  document.getElementById(inputId).addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      document.getElementById(imgId).src = reader.result;
      if (placeholderId) document.getElementById(placeholderId).style.display = "none";
      if (imgId === "badgeImg") renderClassRankSheet();
    };
    reader.readAsDataURL(file);
  });
}

bindImageUpload("badgeInput", "badgeImg", "badgePlaceholder");
bindImageUpload("teacherSigInput", "teacherSigImg");
bindImageUpload("headSigInput", "headSigImg");
bindImageUpload("stampInput", "stampImg");

// INITIALIZE
renderActiveReport();
document.body.classList.add("print-blocked");