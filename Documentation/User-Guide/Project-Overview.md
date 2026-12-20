# Studyline 2.0 project overview

Studyline 2.0 is a personal, local-first command centre for the supplied CBSE Class X 2026–27 study plan. The initial plan spans 22 November 2026 to 15 February 2027 and contains 516 subject tasks with exactly 500 focused hours.

## Main sections

- **Today:** date, planned and timer-recorded hours, time-weighted task completion, syllabus mastery, first examination countdown, unfinished work, upcoming tasks and plan checkpoints.
- **Calendar / My Schedule:** date navigation, daily milestones, task details and filters.
- **Catch-up / Backlog:** unfinished work retains its original due date and reschedule history. Suggestions do not move work until accepted.
- **Subjects / Syllabus:** chapter stage and topic confidence. Task completion alone never marks a chapter mastered.
- **Revision:** D+1, D+3, D+7 and D+21 retrieval reminders are created from the actual completion date and tracked independently.
- **Study Timer:** focus time can be started, paused, resumed and saved to a subject, chapter and optional scheduled task. Paused and closed-app time is excluded.
- **Analytics:** recorded daily and weekly focus hours, subject actual time, plan allocation, chapter mastery and revision completion.
- **Mistake notebook:** record unresolved errors and revisit corrections.
- **Settings:** local JSON backup and restore, validated schedule import/export, CSV export, exam dates, revision interval edits and appearance.

## Schedule notes

The complete source wording and milestones are in `schedule.json`; `schedule-data.js` provides the runtime data. The pasted schedule links to a CSV and browser tracker that were not separate attachments. No missing task or milestone time was invented.

The plan confirms that exams begin on 16 February 2027, but does not give the student's subject order. Studyline therefore uses that first-exam date for the countdown and leaves subject-specific dates editable. The source's 15-hour final day conflicts with its daily timing example and its final-consolidation note; the plan is preserved and the inconsistency is called out in the schedule audit.

## Local storage

All study records live in the active browser or Electron profile, with JSON export for backups. There is no mandatory account, cloud service or external database. Browser and desktop storage are separate profiles; export a backup in one and restore it in the other when moving devices.
