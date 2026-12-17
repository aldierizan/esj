# Application document upload — setup V3

This version requires a CV and supports two optional attachments. Each file may be up to 5 MiB (5 × 1024 × 1024 bytes).

| Field | Required? | Formats | Drive folder | Sheet header |
| --- | --- | --- | --- | --- |
| Resume / CV | Yes | PDF | EJM Applicant Resumes | Resume URL |
| Recent 3 × 4 cm portrait photo | No | JPG, JPEG, PNG | EJM Applicant Photos | Photo URL |
| SKCK | No | PDF, JPG, JPEG, PNG | EJM Applicant SKCK | SKCK URL |

The photo size is an instruction for applicants, not an automated dimension or aspect-ratio check. File extensions, MIME types (when supplied by the browser), sizes and basic file signatures are checked. Basic signature checking is not a full document parser or malware scan.

## Upgrade your existing deployment

1. Back up the applicant Google Sheet. Open Extensions > Apps Script on the same Sheet.
2. Replace the script with `google-apps-script.gs` from this ZIP and save.
3. Run `setup()` manually, **even if you ran it for the earlier CV release**. Authorize Drive and Sheets if prompted. Setup retains the existing `EJM_RESUME_FOLDER_ID`, creates the missing photo and SKCK folders, and appends the new headers to `Sign Ups`. Existing applicant rows are not overwritten.
4. In Script Properties, the folder IDs are stored under `EJM_RESUME_FOLDER_ID`, `EJM_PHOTO_FOLDER_ID` and `EJM_SKCK_FOLDER_ID`. To use an existing restricted folder, set its corresponding property to the correct ID before running setup. Verify every folder and the Sheet are private and shared only with authorized staff. Newly created folders use the deploying owner's Drive; the script does not change sharing permissions on an existing folder.
5. Deploy > Manage deployments > Edit > New version > Deploy. Execute as the owner and allow the intended public signup audience where permitted. Editing the existing deployment retains its URL. The endpoint already present in the uploaded repo is preserved; change `data-endpoint` in `signup.html` only if the /exec URL changes.
6. Open the /exec URL and verify the JSON health response shows `schemaVersion: 4` and `validationVersion: 5`. The frontend checks this before sending a POST; the backend also rejects outdated frontend submissions. Upload the new `signup.html`, `style.css`, `signup.js`, and `language.js` together, or replace the website with the full repo. Refresh the browser cache if needed.
7. Use Live Server or the published site to submit a labelled, non-sensitive TEST application with a PDF CV only. Verify that the Resume URL is populated while Photo URL and SKCK URL are blank. Then test all three files and confirm each link points to its correct Drive folder and is accessible only to the authorized staff. Check missing CV, bad file types, oversized files, and both languages. Delete TEST rows and files after testing.

## How uploads work

All files remain local until registration is submitted. The browser sends URL-safe Base64 file data in one form-encoded request, with a maximum of 15 MiB across all three files before encoding. The backend checks required fields and all document formats before writing; it generates filenames using the submission ID, such as `CV_<id>.pdf`, `PHOTO_<id>.jpg`, and `SKCK_<id>.pdf`. Optional attachments may be omitted. The Sheet records URLs in separate columns. Retry with the same unchanged form reuses the same submission ID and existing document filenames. If a file write succeeds but the Sheet write fails, orphan files may remain; reconcile them using the submission ID. Upload sizes may also be affected by platform limits and internet connectivity, so test larger submissions in the live deployment.

## Privacy and testing

CVs, photos and especially SKCK contain sensitive applicant information. Do not make the folder or Sheet public. Restrict access to staff who need it (particularly the SKCK folder), disclose the purpose and retention of attachments, assess whether collecting SKCK at signup is necessary, and add abuse protection before public rollout. The existing honeypot is not strong anti-spam protection. Treat files as untrusted; use appropriate malware scanning before opening them.

Local browser checks in Chromium covered required CV, wrong extension/type, invalid signature, oversized file, drag-and-drop, removal, language switching, mobile display, all-three-document and CV-only submission, version mismatch and reset using a simulated backend. The browser was rendered from local HTML/CSS/JS in memory because direct navigation is blocked in this environment. No real applicant data was sent and no real Google Drive or Sheets deployment was tested.
