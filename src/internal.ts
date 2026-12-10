import { querySpot } from "./spot";
import { Grid } from "gridjs";
import { siteNames } from "./siteNames";
import { formatRow, type SiteRow } from "./formatRow";

let rows: string[][] = [];
let loadedSites: string[] = [];

async function renderTable() {
  const oldTableElement = document.getElementById("table")!;
  const tableElement = document.createElement("div");
  tableElement.id = "table";
  oldTableElement.parentNode?.replaceChild(tableElement, oldTableElement);

  new Grid({
    className: {
      th: "!py-1 !px-1.5 text-sm",
      td: "!py-1 !px-1.5 text-sm",
    },
    columns: [
      "Site",
      "Project",
      "Patient Pseudonym",
      "Sample Collection Date",
      "Sample Pseudonym",
      "cTNM",
      "Localisation Primary Tumor",
      "ICD Code",
      "Sample Type",
      "Neoadj. Therapy of Primary Tumor",
      "Neoadj. Therapy of Metastases",
    ],
    data: rows,
    sort: true,
    search: true,
    pagination: {
      limit: 30,
      summary: true,
    },
  }).render(tableElement);
}

function updateDashboard(siteRows: SiteRow[], site: string) {
  const siteName = siteNames[site] || site;
  loadedSites.push(siteName);
  loadedSites.sort();
  document.getElementById("loaded-sites")!.innerText = loadedSites.join(", ");
  rows = rows.concat(siteRows.map((row) => [siteName, ...formatRow(row)]));
  renderTable();
}

let abortController = new AbortController();
function sendQuery() {
  abortController.abort();
  abortController = new AbortController();

  document.getElementById("loaded-sites")!.innerText = "";
  loadedSites = [];
  rows = [];
  renderTable();

  querySpot(
    window.SPOT_INTERNAL_URL || '/spot-internal/',
    btoa(JSON.stringify({ payload: "ORGANOID_DASHBOARD_INTERNAL" })),
    abortController.signal,
    (result) => {
      const site = result.from.split(".")[1];
      if (result.status === "claimed") {
      } else if (result.status === "succeeded") {
        console.log(`Received data from site ${site}`);
        const siteRows = JSON.parse(atob(result.body));
        updateDashboard(siteRows, site);
      } else {
        console.error(
          `Site ${site} failed with status ${result.status}:`,
          result.body,
        );
      }
    }
  );
}

sendQuery();
document.getElementById("rerun-query-button")?.addEventListener("click", () => {
  sendQuery();
});
