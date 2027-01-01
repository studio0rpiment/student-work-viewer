# Moving the class sites from Supabase to Neon

Prepared 31 December 2026. **The live sites have used Neon since 1 January 2027.** Supabase is unchanged and is the way back.

This repo is public: this file names no private course, student, code or key.

## What moves

| | On Supabase | On Neon |
| --- | --- | --- |
| Rows | 27 tables, and a private class list | the same tables, database `classes` |
| Files | 4 buckets, 989 files, 233 MB | the same buckets |
| Sign-in at `/edit` | Supabase Auth | this site's own server (`server/session.ts`) |
| Who asks the database | the visitor's browser | only the servers of the two apps |

Neon project: `class-sites` (`long-unit-24108509`), organisation `studio0rpiment`, region `aws-us-east-1`, beside the Vercel functions (`iad1`). Branch `main` holds the verified copy. Branch `test` holds made-up accounts for testing. No existing Neon project was touched.

Three Vercel projects are involved: `student-work-viewer`, `assessment-forms` (Experimental Tools F26) and `assessment-forms-prototyping` (Prototyping SP27).

## The design, and why

**Database: the apps' servers connect directly.** The viewer's browser code calls `/api/…` on its own site (`server/app.ts`), and that server asks Neon. The forms app already worked this way.

**The rules stay in the database.** `is_admin()` and `is_owner()` keep their meaning, and row level security still decides who sees a row. Each app has its own database role: `viewer_app` cannot read the forms' tables, and `forms_app` cannot read the viewer's, including the private course.

**Sign-in: one account, one code.** The code is stored as a scrypt hash. A sign-in lasts 30 days in a cookie that scripts on the page cannot read. The emailed link remains as the backup. The Course Grades page reads the same cookie.

**Files: Neon Object Storage.** Private files open with signed addresses that expire: 10 minutes for the private course, 24 hours for midterm scans and final project media, as now. Public pictures have an address on this site (`/files/…`), so a later move would not change saved rows.

### Choices not taken

| Choice | Why not |
| --- | --- |
| Neon Data API | The browser would ask the database directly, so privacy would rest on row level security alone. It also needs a sign-in service. |
| Neon Auth | Made for many users. For one account it adds a browser library, trusted domains, its own mail settings and token checks in both apps. |
| Vercel Blob | It has private files and signed addresses, and would work. It adds a second service and bill, and its files do not branch with the database for testing. |

### Limits to know

- Neon's storage credentials open every bucket, not one. The forms app's credential could therefore read the private course's images. Supabase's service key has the same reach today, and more.
- Neon Object Storage has no content delivery network. Pictures come from Virginia; browsers keep them for a year.
- `vercel.json` names the bucket of the Neon branch `main`, so a preview on another branch shows `main`'s pictures.
- Neon's current documentation does not mark Object Storage as beta.

## The signing secret

Three things are calculated from the Supabase service role key: Kevin's admin key (in saved links), the calendar script's key, and the ids of the calendar events. They now come from their own setting, `SIGNING_SECRET`, whose value is today's service role key. **It must never change**, even after the Supabase project is closed.

Checked: a key calculated from the local value is accepted by both live forms deployments, and a wrong key is refused. A test in the forms app (`tests/calendar.test.ts`) holds the calculation in place.

## Cost each month

Prices are Neon's for the `launch` plan, December 2026.

| | Amount | Cost |
| --- | --- | --- |
| Database storage, $0.35 per GB | under 0.05 GB | $0.02 |
| 7 days of history, $0.20 per GB | under 0.05 GB | $0.01 |
| Files, $0.023 per GB | 0.23 GB | $0.01 |
| Data sent, 500 GB included | a few GB | $0 |
| Compute, $0.106 per CU-hour, 10 to 40 wake-ups a day | 6 to 25 CU-hours | $0.70 to $2.70 |
| **Total** | | **about $1 to $3** |

The compute is an estimate, not a measurement: each visit after a quiet spell wakes the database at 0.25 CU, and it sleeps after 5 quiet minutes.

**The calendar script would have cost about $19 a month.** It asks the site every 5 minutes, which would never let the database sleep. The meetings ended on 15 December, so the site now answers the script without the database. If a later term uses meetings, expect about $19 for each month the script runs, or let it ask once an hour.

The first visit after a quiet spell waits for the database to wake.

## What was tested

On local servers against the Neon `test` branch, with made-up accounts and students. The viewer was also tested on a Vercel preview, since removed with its settings. Both forms projects build on Vercel. No email was sent, no calendar event made, and nothing was written to Supabase, Notion or the live sites.

- **Copy:** every table matches by row count and checksum, every file by SHA-256, size and type. Supabase calculated its own checksums as a second check.
- **Same answers:** for the midterm grader, final grader, course grades, meeting board and meeting overview, the new code on Neon gave exactly the same answer as the live code on Supabase. All 137 scans and media files opened.
- **Viewer:** course pages, galleries, stored pictures, admin editing, image upload, release form, sign-in by code and by link, sign-out, the private course.
- **Forms, both deployments:** code sign-in, drafts, midterm and final feedback before and after release, both graders, course grades, class list loading. Meeting booking, moving, cancelling, a taken slot and the calendar feed were tested for F26; SP27 has no meetings.
- **Privacy, by direct request:** visitors, forged cookies and ordinary accounts get no releases, grades, private course or signed addresses. An admin who is not the owner gets no private course. No bucket can be listed, and private files refuse unsigned requests. Neither JavaScript bundle holds a key or database address.

- **Vercel:** `/api` and `/files` work, the sign-in cookie reaches the forms app through the forwarded addresses, and a visitor cannot fake their address to escape the limit on wrong codes.

**Not tested:** real email (sign-in link, draft links, codes, booking mail), a real form submission to Notion, and the real calendar script. The code for mail and Notion did not change, except the viewer's sign-in link, which is new.

## The switch

**Done on 1 January 2027.** The steps below are kept as the record. Steps 12 to 14 (Kevin signed in, an emailed link, the calendar script) are Kevin's to check.

The deployments before the switch, for Instant Rollback:

| Project | Deployment |
| --- | --- |
| `student-work-viewer` | `dpl_F9nW7A8n4BbjrSewpVBMspTXpYVZ` (commit `959c292`) |
| `assessment-forms` | `dpl_8kUciovoMZEoRx4fUhoKyFbiYW3W` (commit `b7c1221`) |
| `assessment-forms-prototyping` | `dpl_EXwZeQG11M2LfbqQRijeDZNMy69b` (commit `b7c1221`) |

About 30 minutes, most of it checking. The sites stay up.

**Kevin, before**

1. Say yes, and pick a time when no one is submitting or grading.
2. Set a sign-in code. In a terminal, in this branch's folder: `npm run set-code`. It asks for the code without showing it. The old Supabase password was not read or copied, and cannot be.

**Prepare (nothing live changes)**

3. Replace the credentials used for testing, since they appeared in the working session: reset the password of `classes_owner`, make two storage credentials without an end date (one per app), and revoke "migration test (expires)".
4. Add these to **Production** in Vercel. Leave every `SUPABASE` setting in place: going back needs them.
   - `student-work-viewer`: `DATABASE_URL` (`viewer_app`, pooled), `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `RESEND_API_KEY`, `MAIL_FROM`.
   - `assessment-forms` and `assessment-forms-prototyping`: `DATABASE_URL` (`forms_app`, pooled), the four `S3_` settings, `SIGNING_SECRET`.
5. Update both branches from `main`. If anything changed there, test again before going on.

**Pause, copy, deploy (about 5 minutes)**

6. The pause: Kevin makes no edits or grades from here to step 9. There is no lock on students; step 9 finds anything they save in between.
7. `npm run neon:copy`. It must end with "Neon matches Supabase". Then compare the class list, which the copy derives because Supabase does not serve it. Run on both databases:
   `select md5(string_agg(lower(email), ',' order by lower(email))), count(*) from private.roster;`
8. Merge the forms branch, then the viewer branch. Each merge deploys. Until both are live, only the Course Grades sign-in is interrupted.
9. `npm run neon:copy -- --check`. It lists any table that differs. `meeting_sync` may differ: the calendar script writes to it. Copy any other new row by hand. **Do not run a full copy again**, as it would overwrite new work on Neon.
10. `npm run neon:copy -- --went-live`. It copies nothing: it marks Neon as live, and the script then only runs with `--check`.

**Check the live site**

11. Signed out: `/classes`, a gallery with pictures, the release form. `/api/private-courses` returns `[]`; `/api/releases` returns `[]`; Course Grades refuses.
12. Kevin, signed in: `/edit`, the private course with its images, Course Grades, both graders, a saved admin link, one small edit undone again.
13. Send one emailed sign-in link.
14. The calendar script's next run succeeds (script.google.com → Executions).

## Going back

In Vercel, roll all three projects back to the deployment before the switch (Deployments → Instant Rollback). They use Supabase again within a minute, with their old settings and Kevin's old code. Then revert the two merges, so the next push does not switch again.

Work saved on Neon after the switch is **not** in Supabase. Before going back, run `npm run neon:copy -- --check` to see which tables differ, and copy those rows by hand. For that reason, decide within the first days.

Supabase stays as it is until Kevin says otherwise. A free project pauses after a week without use, which would end the way back until it is restored.

## After Kevin is satisfied

- Save a last export of Supabase, then close the project.
- Remove the `SUPABASE` settings from Vercel. Keep `SIGNING_SECRET`.
- Delete both `supabase/` folders, `neon/copy.mjs`, and the Neon branch `test`.
