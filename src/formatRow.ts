// Turns the raw values of ORGANOID_DASHBOARD_INTERNAL into the cells of the internal table.
// Codes and labels are taken from https://github.com/samply/organoide_cxx_messprofile.

type Visit = Record<string, string | null> | null;

export type SiteRow = {
  project: "MetPredict" | "NeoMatch";
  visit_2b: Visit;
  visit_1: Visit;
  visit_1b: Visit;
};

function yesNo(code: string | null | undefined): string {
  if (code === "YES") return "Yes";
  if (code === "NO") return "No";
  return "N/A";
}

// " (label)" for a known regimen, the free text for "OTH" and nothing otherwise
function regimen(labels: Record<string, string>, code: string | null | undefined, other: string | null | undefined): string {
  if (code === "OTH") return ` (${other || "other"})`;
  return code && labels[code] ? ` (${labels[code]})` : "";
}

// Leaves out undocumented parts, so that e.g. "T3", "NA", "NA" becomes "T3"
function tnm(...parts: (string | null | undefined)[]): string {
  return parts.filter((part) => part && part !== "NA").join("");
}

const colonLabels: Record<string, string> = {
  COLON_ASCENDENS: "Colon ascendens",
  COLON_TRANSVERSUM: "Colon transversum",
  COLON_DESCENDENS: "Colon descendens",
  COLON_SIGMOIDEUM: "Colon sigmoideum / Sigma",
};

const metPredictRctxRegimens: Record<string, string> = {
  "5-FU_FOLINIC-ACID": "5-Fu (+/- Folinic acid)",
  CAPECITABIN: "Capecitabin",
};

const metPredictTntRegimens: Record<string, string> = {
  CAPOX: "CAPOX",
  FOLFOX: "FOLFOX",
  FOLFIRI: "FOLFIRI",
  FOLFOXIRI: "FOLFOXIRI",
};

const metPredictCtxRegimens: Record<string, string> = {
  "5-FU_FOLINIC-ACID": "5-Fu (+ Folinic acid)",
  CAPECITABIN: "Capecitabin",
  CAPOX: "CAPOX",
  FOLFOX: "FOLFOX",
  FOLFIRI: "FOLFIRI",
  FOLFOXIRI: "FOLFOXIRI",
};

const antibodyLabels: Record<string, string> = {
  NON: "No",
  CETUXIMAB: "Yes (Cetuximab)",
  BEVACIZUMAB: "Yes (Bevacizumab)",
  PANITUMUMAB: "Yes (Panitumumab)",
  OTH: "Yes",
};

const neoMatchRegimens: Record<string, string> = {
  FOLFIRINOX: "FOLFIRINOX",
  FOLFOXIRI: "FOLFOXIRI",
  GEMCITABIN_CISPLATIN: "Gemcitabin / Cisplatin",
  "GEMCITABIN_NAB-PACLITAXEL": "Gemcitabin / Nab-Paclitaxel",
  "NAL-IRIFOX": "Nal-IRIFOX",
};

const pancreasLabels: Record<string, string> = {
  PANCREASHEAD: "Head of pancreas",
  PANCREASTAIL: "Tail of pancreas",
  PANCREASBODY: "Body of pancreas",
};

const sampleCollectionLabels: Record<string, string> = {
  EUS: "Endoscopic ultrasound (EUS)",
  OP: "Exploration / resection (surgery)",
};

// The NeoMatch CRFs have no sample pseudonym, so it is built from the collection method
const neoMatchTimepoints: Record<string, string> = {
  EUS: "-t1-T1",
  OP: "-t2-T1",
};

function metPredictLocalisation(v1: Visit): string {
  const localisation = v1?.localisation_primary_tumor;
  if (localisation === "COLON") return colonLabels[v1?.localisation_primary_tumor_colon ?? ""] ?? "Colon";
  if (localisation === "RECTUM") return "Rectum";
  return "not documented";
}

function neoMatchLocalisation(v2b: Visit): string {
  const localisation = v2b?.sample_localisation;
  if (localisation === "OTH") return v2b?.sample_localisation_other || "other";
  return pancreasLabels[localisation ?? ""] ?? "not documented";
}

function neoMatchSampleType(v2b: Visit): string {
  const collection = v2b?.sample_collection;
  if (collection === "OTH") return `Primary tumor: ${v2b?.sample_collection_other || "other"}`;
  return `Primary tumor: ${sampleCollectionLabels[collection ?? ""] ?? "not documented"}`;
}

// Returns the cells after "Site" in the order of the table columns
export function formatRow(row: SiteRow): string[] {
  const v2b = row.visit_2b;
  const v1 = row.visit_1;
  const v1b = row.visit_1b;
  const patient = v2b?.patient_pseudonym ?? "";
  const date = v2b?.date_of_visite?.split("T")[0] ?? "";

  if (row.project === "MetPredict") {
    return [
      "MetPredict",
      patient,
      date,
      v2b?.sample_pseudonym ?? "",
      tnm(v1?.tnm_ct, v1?.tnm_cn),
      metPredictLocalisation(v1),
      "C78.7",
      "Metastasis: resection",
      `RCTx: ${yesNo(v1?.neoadj_rctx_rt_long_course)}${regimen(metPredictRctxRegimens, v1?.neoadj_rctx_ct_regimen, v1?.neoadj_rctx_ct_regimen_other)}` +
        `, RTx: ${yesNo(v1?.neoadj_rtx_rt_short_course)}` +
        `, TNT: ${yesNo(v1?.neoadj_tnt)}${regimen(metPredictTntRegimens, v1?.neoadj_tnt_ct_regimen, v1?.neoadj_tnt_ct_regimen_other)}`,
      `CTX: ${yesNo(v1?.neoadj_ctx_met)}${regimen(metPredictCtxRegimens, v1?.neoadj_ctx_regimen_metpredict, v1?.neoadj_ctx_regimen_other)}` +
        `, Antibodies: ${antibodyLabels[v1?.neoadj_ctx_antibodies ?? ""] ?? "N/A"}`,
    ];
  }

  const timepoint = neoMatchTimepoints[v2b?.sample_collection ?? ""];
  return [
    "NeoMatch",
    patient,
    date,
    timepoint ? patient + timepoint : "",
    tnm(v1?.tnm_ct, v1?.tnm_cn, v1?.tnm_cm),
    neoMatchLocalisation(v2b),
    v1?.diagnosis_icd_o_3?.replaceAll("-", ".") ?? "",
    neoMatchSampleType(v2b),
    `CTX: ${yesNo(v1?.neoadj_ctx)}${regimen(neoMatchRegimens, v1b?.neoadj_ctx_regimen, v1b?.neoadj_ctx_regimen_other)}` +
      `, RTx: ${yesNo(v1b?.neoadj_ctx_additional_rt)}`,
    "",
  ];
}
