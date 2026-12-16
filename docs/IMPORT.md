# Importing Data

Navjeevan Smart provides a 4-step **Import** wizard across Skill Development, Setup, and Education modules with strict role-based access, client-side parsing, and server-side validation.

## Where Import Appears & Role Rules

| Module | Allowed Roles | Matching Key | Duplicate Modes |
| --- | --- | --- | --- |
| **Mobilization** | Admin, Center Head (own center only) | Phone | Skip duplicates |
| **Enrollment** | Admin, Center Head (own center only) | Contact No (Interested = Yes candidate) | Skip, Update existing |
| **Training** | Admin, Center Head, Trainer (own batches only) | Enrollment No + Batch No | Skip, Update existing |
| **Placement** | Admin, Placement Officer | Enrollment No (Training = Completed) | Skip, Update existing |
| **Setup: Centers** | Admin | Code / Name | Skip, Update existing |
| **Setup: Courses** | Admin | Code / Name | Skip, Update existing |
| **Setup: Funders** | Admin | Name | Skip, Update existing |
| **Setup: Users** | Admin | Email (Google sign-in confirmation required) | Skip, Update existing |
| **Education Students** | Center Head only (guardian consent required; no photos) | GR No / Aadhaar | Skip duplicates |

## Templates & Normalisation Rules

- Click **Download template** inside Step 1 of the wizard to get a CSV with the exact field headers and a fake sample row derived from the module's form definitions.
- Click **Show field guide** to inspect every column's required/optional flag, format, and allowed dropdown values.
- **Dates**: accepts `DD-MM-YYYY`, `DD/MM/YYYY`, `YYYY-MM-DD`, `DD-MMM-YYYY`, and Excel date serial numbers.
- **Phones**: strips `+91`, leading `0`, spaces, and dashes, retaining 10 digits.
- **Yes/No**: accepts `Yes`, `No`, `Y`, `N`, `1`, `0`, `true`, `false` (case-insensitive).
- **Dropdowns**: matched case-insensitively to the module's allowed options list.

## Limits & Security Controls

- **Supported formats**: `.csv` and `.xlsx` (first sheet only). Macro-enabled and legacy formats (`.xlsm`, `.xls`, VBA macro workbooks) are rejected.
- **Size & row caps**: maximum **2 MB** per file/request, **50 columns**, and **500 rows** (**100 rows** for Users).
- **Privacy**: files are parsed in the browser and never stored in `localStorage`; exported error/failed-row CSVs neutralise spreadsheet formula injection.
- **Rate limit**: maximum **5 imports per user per 10 minutes**.
- **Atomic chunks**: committed in chunks of **100 rows** inside a Postgres transaction (`exec_import_chunk`) so a failed chunk never leaves half-written rows.
- **Activity logs**: record only module, counts, actor, and timestamp (never row contents or personal data).

## Undo

- After an import completes, **Undo this import** is available for **24 hours** (for the importing user or an Admin).
- Undo soft-deletes **only** the new records created by that import (`import_batch_id`), leaving any pre-existing updated records intact.
