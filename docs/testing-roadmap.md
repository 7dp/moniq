# Moniq testing roadmap

## Goal

Keep current expense behavior reliable with focused unit and integration tests. Favor tests that can fail when real behavior changes. Do not add UI rendering tests.

## Working rules

- Use `// Arrange`, `// Act`, and `// Assert` in tests.
- Keep the project owner's database and repository tests as the starting point. Extend and simplify them as behavior requires.
- Prefer meaningful state changes over mocked outputs that merely repeat a configured value.
- Run `npm run test:ci`, `npm run typecheck`, and `npm run lint` before calling the suite complete.

## Coverage map

- [x] Database schema creation and migration decisions with an injected database.
- [x] Repository writes, reads, error translation, and reactive subscriptions.
- [x] Domain calculations, form conversion, grouping, and chat parsing.
- [x] Search state after repository updates, refetch, clear, and an old response arriving late.
- [x] List load, search, and refetch failures preserve visible data and recover on retry.
- [x] Day details initial load, repository update, and recovery after a failed read; total subscription and failed refresh recovery; action errors.
- [x] List edit and confirmed delete reach the repository with the selected expense; failures preserve the editor or list.
- [x] Chat message to valid draft to repository save, including failure and retry.
- [x] Month navigation updates both date boundaries across a shorter month.
- [x] Native SQLite FTS behavior on Pixel_8_2 after insert, update, and delete, using an isolated database created through op-sqlite.
- [x] Notification permission and two scheduled Android alarms checked on Pixel_8_2 for 09.00 and 21.00 WIB.
- [x] Confirm actual notification delivery in the Pixel_8_2 notification tray for both daily reminders.
- [x] Notification permission denied, blocked Android channel, daily scheduling decisions, and next reminder day boundary.
- [x] Full suite, typecheck, and lint pass. Current result is 56 tests across 11 files after removing a tautological migration mock test.

## Current status

The Jest rewrite excludes UI rendering tests, so the App bootstrap Retry screen and other native interactions are not asserted by Jest. Native FTS and alarm scheduling were checked on Pixel_8_2 on 19 December 2026. The FTS check used an isolated database that was removed afterward. A screenshot of the Pixel_8_2 notification tray on 20 December 2026 shows both the morning and evening Moniq reminders delivered.

## Pixel_8_2 flow check, 20 December 2026

- [x] App opens and two newly created expenses persist after relaunch.
- [x] Create from main list and day detail updates both lists, total, and chart.
- [x] Search filters the list; renaming a match removes it; clearing search restores the full list.
- [x] Navigate to an empty next month and return to the current month.
- [x] Confirmed delete removes the test expense and updates totals. Both temporary test expenses were removed afterward.
- [x] Chat draft on device: changed parsed amount from 12k to 15k, selected yesterday, saved, and verified the expense and monthly total in the main list. The temporary expense was removed afterward.
- [x] Bootstrap failure screen and Retry recovery on device, using a temporary one-time failure that was removed afterward.
- [x] Pull refresh on Pixel_8_2 with an active search keeps the list filtered; confirmed manually by the user.
