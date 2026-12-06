"use strict";

function decodeEntities(s) {
  return String(s || "")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", "\"")
    .replaceAll("&#39;", "'")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&shy;", "")
    .replaceAll("&ndash;", "-")
    .replace(/\s+/g, " ")
    .trim();
}

function stripTags(html) {
  return decodeEntities(String(html || "").replace(/<[^>]+>/g, " "));
}

function toIsoDate(ddmmyyyy) {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(ddmmyyyy || "").trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

function extractRawHtmlFields(rawHtml) {
  const html = String(rawHtml || "");
  const titleMatch = /aria-label="\s*([\s\S]*?)\s*(?:pdf)?\s*"/i.exec(html);
  const partiesStrong = /<strong>\s*([\s\S]*?)<span class=['"]fst-italic['"]>\s*versus\s*<\/span>\s*([\s\S]*?)<\/strong>/i.exec(html);
  const citMatch = /<span class=['"]escrText['"]>([\s\S]*?)<\/span>/i.exec(html);
  const cnrMatch = /id=['"]cnr['"]\s+value=['"]?([A-Z0-9]+)['"]?/i.exec(html);
  const coramMatch = /<strong>\s*Coram\s*:\s*([\s\S]*?)<\/strong>/i.exec(html);
  const authorMatch = coramMatch ? /([^,<>]+)<sup[^>]*data-tooltip=["']Author["']/i.exec(coramMatch[1]) : null;
  const dateMatch = /Decision Date\s*:\s*<\/span>\s*<font[^>]*>([\s\S]*?)<\/font>/i.exec(html);
  const caseNoMatch = /Case No\s*:\s*<\/span>\s*<font[^>]*>([\s\S]*?)<\/font>/i.exec(html);
  const dispMatch = /Disposal Nature\s*:\s*<\/span>\s*<font[^>]*>([\s\S]*?)<\/font>/i.exec(html);
  const benchMatch = /Bench\s*:\s*<\/span>\s*<font[^>]*>([\s\S]*?)<\/font>/i.exec(html);

  const langs = ["ENG"];
  const langSelect = /<select[^>]*id=['"]language[^>]*>([\s\S]*?)<\/select>/i.exec(html);
  if (langSelect) {
    for (const opt of langSelect[1].matchAll(/<option value=['"]([A-Z]+)['"]/gi)) {
      if (opt[1] && !langs.includes(opt[1])) langs.push(opt[1]);
    }
  }

  return {
    title: partiesStrong ? `${stripTags(partiesStrong[1])} versus ${stripTags(partiesStrong[2])}` : titleMatch ? stripTags(titleMatch[1]) : null,
    petitioner: partiesStrong ? stripTags(partiesStrong[1]) : null,
    respondent: partiesStrong ? stripTags(partiesStrong[2]) : null,
    coram: coramMatch ? stripTags(coramMatch[1].replace(/<sup[\s\S]*?<\/sup>/gi, "")) : null,
    author_judge: authorMatch ? stripTags(authorMatch[1]) : null,
    citation: citMatch ? stripTags(citMatch[1]) : null,
    cnr: cnrMatch ? cnrMatch[1].trim() : null,
    decision_date: dateMatch ? stripTags(dateMatch[1]) : null,
    case_number: caseNoMatch ? stripTags(caseNoMatch[1]) : null,
    disposal_nature: dispMatch ? stripTags(dispMatch[1]) : null,
    bench_size: benchMatch ? stripTags(benchMatch[1]) : null,
    available_languages: langs,
  };
}

function parseJudgmentMetadata(raw, sourceKey = "") {
  const extracted = raw.raw_html ? extractRawHtmlFields(raw.raw_html) : {};
  const id = String(raw.path || "").trim();
  const reportedYear = Number(raw.year || raw.citation_year || (/(\d{4})/.exec(id)?.[1] ?? 0)) || null;
  const rawDate = raw.decision_date || extracted.decision_date || null;
  const decisionDate = toIsoDate(rawDate) || rawDate;
  const year = Number(/^(\d{4})-/.exec(decisionDate || "")?.[1]) || reportedYear;
  const languagesRaw = raw.available_languages
    ? String(raw.available_languages).split(",").map((s) => s.trim()).filter(Boolean)
    : extracted.available_languages || ["ENG"];

  return {
    id: id || null,
    nc_display: raw.nc_display || (raw.case_id ? String(raw.case_id).replace(/\s+/g, "") : null),
    case_id: raw.case_id || raw.nc_display || null,
    cnr: raw.cnr || extracted.cnr || null,
    year,
    reported_year: reportedYear,
    decision_date: decisionDate,
    decision_date_raw: rawDate,
    case_number: extracted.case_number || null,
    title: raw.title || extracted.title || null,
    petitioner: raw.petitioner || extracted.petitioner || null,
    respondent: raw.respondent || extracted.respondent || null,
    // The source's `judge` column holds only the first name; the page lists the whole bench.
    coram: extracted.coram || raw.judge || null,
    author_judge: raw.author_judge || extracted.author_judge || null,
    bench_size: extracted.bench_size || null,
    citation: raw.citation || extracted.citation || null,
    disposal_nature: raw.disposal_nature || extracted.disposal_nature || null,
    available_languages: languagesRaw,
    source_url: reportedYear && id
      ? `https://indian-supreme-court-judgments.s3.ap-south-1.amazonaws.com/data/pdf/year=${reportedYear}/english/${id}_EN.pdf`
      : null,
    official_portal_url: "https://scr.sci.gov.in/scrsearch/",
    attribution: "Data: Indian Supreme Court Judgments (Dattam Labs, AWS Open Data, CC-BY-4.0), from eCourts.",
    _source_key: sourceKey || undefined,
  };
}

module.exports = { parseJudgmentMetadata, extractRawHtmlFields, toIsoDate };
