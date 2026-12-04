# Church events calendar

The **Events** page on the website is built from the files in this folder. There is one file per year, named after the year: `2026.txt`, `2027.txt` and so on.

## How an event is written

Each event is one line: **date | event name | local or district**

```
JANUARY
7 | Ministers' Council | district
18 | Career Exhibition | local
19 - 25 | Prayer & Fasting | local
30 - 1 Feb | Youth Camp | local
```

- **Month:** write the month name on its own line. The events below it belong to that month.
- **Date:** the day number. For more than one day, write the first and last day with a dash: `19 - 25`. If it runs into the next month, add that month: `30 - 1 Feb`.
- **Event name:** shown on the calendar exactly as you type it.
- **Last word:** `local` shows in gold. `district` or `national` shows in navy (District & National). If you leave it out, the event shows as local.
- The `|` symbol separates the three parts. On a phone keyboard it is under the symbols (`#+=`) key.
- Lines starting with `#` are notes for yourselves. They don't show on the website.
- The order of the lines doesn't matter. The website sorts each month by date.

## Add next year's calendar

1. Open the `calendar` folder on GitHub.
2. Click **Add file** → **Create new file**.
3. Name it with the year, for example `2027.txt`.
4. Type or paste the events, month by month, as shown above. Tip: open `2026.txt`, copy it, and change the dates and names.
5. Click the green **Commit changes** button.

The website updates by itself in about 1–2 minutes. Visitors can then click through to the new year with the arrows on the Events page.

## Change or remove an event

1. Open the year's file (for example `2027.txt`).
2. Click the **pencil** icon (top right) to edit.
3. Change the line, or delete the whole line to remove the event.
4. Click **Commit changes**.

## Remove a whole year

When an old year is no longer needed, open its file, click **⋯** (top right) → **Delete file**, then **Commit changes**. The calendar then starts from the next year on file.

## Check it worked

Open the **Actions** tab. A green tick means the website is live. If a line couldn't be read (for example a date typed as `7th` or a missing `|`), that event is skipped and the rest of the calendar still updates. Click the latest run in **Actions** to see a yellow warning that names the file and line to fix.
