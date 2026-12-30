# VRA Workspace

A standalone, fictional vendor risk assessment demonstration by Danny Tolbert. It converts an Excel vendor tracker into an operational SaaS-style workspace covering onboarding, assessment, evidence review, risk decision and completion.

## Run locally

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Download `sample-vendor-tracker.xlsx`, modify the sample rows, and import the XLSX or CSV. Open a vendor to edit lifecycle dates, evidence and reviewer-assigned risk tiers or scores. Dashboard metrics recalculate from the active register. Open an NSR questionnaire for any vendor to review Part A engagement intake and Part B security controls; No or Partial responses generate findings with severity, evidence, remediation owner, action, due date and disposition. The findings register links back to the exact source question. Export the updated register as CSV for Excel.

## Import contract

Use the first worksheet of the downloadable template, with the exact column names in `sample-data.js`. Header order is flexible. IDs must be unique, dates must be ISO `YYYY-MM-DD` or standard Excel dates, and status values must match the template. Document requirements accept `Received`, `Missing`, or `N/A`. Mark inapplicable W-8 or W-9 requirements as N/A. Completed assessments require a completion date and resolved applicable evidence. Vendor tiers are business impact classifications from Tier 1 (mission critical) to Tier 4 (limited impact), separate from current risk rating. Analyst names and dates are editable; the workload table reports open, completed, overdue and missing evidence by analyst. Scores are optional, reviewer-entered values from 0 to 100. The previous tracker remains importable, with legacy risk ratings used as provisional tier classifications and unnamed assignments shown as Unassigned. The workspace does not implement a proprietary scoring formula. NSR columns are optional for old tracker files. The exported tracker includes the response and finding fields for each question; existing files without those columns start with Not assessed responses. A questionnaire guide is included in the sample workbook. Files are limited to 5 MB and 2,000 vendors.

The dashboard uses today's UTC date to calculate overdue assessments. All figures are computed from fictional sample data or the imported file. Files are parsed locally, the register is held in browser memory, and no data is sent to a server. Refreshing restores the sample. Use fictional data only. This is a portfolio demonstration, not a production vendor-risk system.

## Files

- `index.html`, `style.css`: accessible, responsive workspace.
- `app.js`: metrics, filtering, record editor and CSV export.
- `import.js`: local XLSX/CSV reader and validation, including standard Excel shared strings and dates.
- `questionnaire.js`: generic intake questions, security-control questionnaire, validation, and finding derivation.
- `sample-data.js`, `sample-vendor-tracker.xlsx`: fictional, reproducible example with NSR records.

The demo has no build dependencies. It is compatible with standard static web servers.
