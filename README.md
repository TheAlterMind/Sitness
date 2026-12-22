# Sitness

A movement-break reminder for Android. Every hour it tells you to stand up,
runs a five-minute break with one exercise, asks whether you drank, and scores
the result.

Everything is local. There is no network permission in the manifest at all — the
app physically cannot phone home. History lives in SharedPreferences on the device.

---

## Building the APK

You need **Android Studio** (free, Windows / macOS / Linux) and **Node.js 18 or newer**
(the screens are a web page that Gradle builds for you). No Mac required.

1. **File → Open**, select this `Sitness` folder, wait for Gradle to sync.
   Android Studio downloads the SDK and Gradle itself on first run. If it offers
   to upgrade the Android Gradle Plugin or Kotlin, accept.
2. **Build → Build Bundle(s) / APK(s) → Build APK(s)**. The first build also runs
   `npm install` and `npm run build` in `web/`, which needs internet once; later
   builds skip the web step unless something under `web/` changed.
3. The file appears at `app/build/outputs/apk/debug/app-debug.apk`

No Node on this machine? Build with `-PskipWeb` to reuse the bundle already in
`app/src/main/assets/web`. The bundle is generated and not checked in, so a fresh
clone needs Node for its first build.

**Onto the phone:** enable Developer options (Settings → About phone → tap Build
number seven times), turn on USB debugging, plug in, press Run. Or copy the APK
to the phone, tap it, and allow installation from unknown sources.

---

## First run

Android will delay or drop reminders unless you grant two things. The home screen
shows a banner when they are missing, and **Settings → Reliability** links straight
to them:

- **Alarms and reminders** — lets breaks fire on the exact minute
- **Battery optimisation** — stops Android sleeping the app

Notification permission is requested automatically.

---

## The three screens of a break

**Home** — a header with your level and title, and a large ring filling toward the next
break, with the countdown in the middle and a contextual line beneath it that says whatever
matters most: your combo, how close the next level is, or how many breaks are left to protect
your streak. Outside your hours the ring reads "Off hours" and the line gives the next break
time. Under the ring, a needle meter (styled after an audio level meter) shows breaks today: the
scale runs from 0 to the daily goal (one per break time in your schedule), with a numbered long
tick per break, and the needle and a violet band sit at the count. The ring and the meter come in six
matching pairs, chosen with one setting, Settings → Appearance → Dial style (Minimal, Framed,
Classic (default), Studio, Precision, Instrument), all drawn without panels or frames. Ring designs
3–6 carry a scale numbered from the reminder interval (60 min → 0/15/30/45). The browser preview
shows them side by side at `?gallery=rings` and `?gallery=meters`. Two buttons at the bottom: Break now, and Pause. Pause opens a sheet:
30 minutes, 1 hour, 2 hours, rest of today, or Turn off reminders (nothing until you turn them
back on). While paused the ring says Paused with when it ends ("until 14:30", or "until
tomorrow"), and the button reads Resume; while off, it reads Turn on.

**Moving between screens.** Stats sits to the left of Home and Settings to the right, in the
same order as the header icons (Stats, then Settings). There is no bottom menu. Every switch follows that layout: the screen slides in from
the side where it sits (Settings from the right, Stats from the left) and the old one leaves
the opposite way.

- On Home, **swipe left** for Settings and **swipe right** for Stats.
- The way back is the opposite swipe (swipe right on Settings, swipe left on Stats), the back
  arrow, a tap anywhere on the pinned title bar, or the system Back gesture.
- Swipes starting within 24px of a screen edge are left to Android's own back gesture, and a drag
  that starts on a slider, a selector or inside a sheet is never taken for a screen swipe.
- The header icons stay, so every screen is reachable without swiping. With "reduce motion" on,
  screens switch without sliding.

**Break** — one screen in two states. First you choose: swipeable cards, one per exercise. Then a vessel fills with
water over the break length (five minutes by default) while you do the exercise and drink a glass of water; the
countdown reads inside it, and there is no pause. The break opens on whichever exercise you
have done least today (the same one the reminder named); swipe left or right to pick a different one.
Each card has an illustration of its exercise (`web/src/assets/exercises/`), coloured to match the accent:
`<id>.jpg` is the violet original and `<id>-teal.jpg`, `<id>-amber.jpg`, `<id>-coral.jpg` are recoloured copies
(a missing copy falls back to the violet one). Each also has a `-light` version (`<id>-light.jpg`,
`<id>-teal-light.jpg`, …) with a white ground and soft grey skin, used in the light theme. Skip is an icon at the top. The button
reads "Let's go!": tapping it locks in the exercise, the cards give way to the vessel with its countdown and the
exercise name, and from then on everything is automatic. When the vessel is full the break counts by itself and the reward
appears. There is no Done button, no minimum time and no water screen: a glass of water is part of every break.

**Reward** — XP counts up from zero, an itemised breakdown shows where it came
from, the level bar animates, and any badge tier the break reached is listed with its XP.
Done then shows a full-screen splash for each new tier (the medallion, "Getting Loose II",
what it took, the XP, and the next target), and Nice moves on. The medal lands, confetti
bursts out from behind it, the lines rise in one after another and the XP counts up (about
1 s; none of it under reduced motion).

**Stats** — a hero card with the current streak (and your best), your level and title, and the
XP to the next level; six tiles (breaks done, average per active day, 30-day rate, best combo,
minutes, active days); exercise balance; the last seven days; and the badges, each with its
medallion, tier, and progress to the next target (dimmed until earned). Below are Export (a JSON copy) and Reset, which uses the same confirmation
as the one in Settings. A **?** on the hero card opens a short "How it works" sheet
that explains the rings, XP and levels, combo and streak. The same sheet opens by itself once,
the first time Home is shown.

---

## Exercises

Six, one per break:

| Exercise | Category | In the rotation |
|---|---|---|
| 10 squats | strength | yes |
| 250 steps | cardio | yes |
| Wall sit for a minute | strength | yes |
| Lie on a hard flat surface | recovery | **no — swipe only** |
| 10 kickbacks | strength | yes |
| Assorted stretches | mobility | yes |

The floor exercise is never suggested automatically but is always reachable by
swiping. Counts reset daily by default, so the rotation rebalances each morning;
turn off **Reset the rotation daily** to weigh all-time totals instead.

---

## Scoring

```
base 10   break completed
   +5     exercised
   +5     a glass of water (every break includes one)
   x      combo: +0.1 per consecutive break, capped at 2.0
   x      difficulty: casual 0.8 / standard 1.0 / hardcore 1.3
  +50     daily goal reached
  +5/day  streak bonus on top of it, per day of the streak, up to +100 (a 20-day streak)
  +100    streak milestone: 7 days     +300: 30 days     +1000: 100 days
```

The streak bonus and milestones are paid when the day's goal is reached, are not multiplied by
combo or difficulty, and are never taken back: a broken streak only resets the bonus to its start.

Every finished break counts, however quick: there is no minimum time. Only skipping or ignoring a
break costs you.

**Levels** cost `50 × (L-1) × L` cumulative XP — 100, 300, 600, 1000, 1500 — each
with a title from Desk Dweller up to Perpetual. **Streaks** count days you hit the
goal, with grace days so one bad day does not wipe the slate. Only days the schedule
runs can be missed, so a weekend off does not break a streak. **Combos** reset when
you skip or ignore a break. Snoozing does not.

**Badges** climb tiers. Each target reached is a tier, shown as a Roman numeral after the name,
and pays `50 × 2^(tier−1)` XP (50, 100, 200, 400, 800, 1600); the two one-offs pay 50.

| Badge | Counts | Tiers |
|---|---|---|
| Ice Breaker | your first break | one-off |
| Getting Loose | breaks finished | 10, 20, 50, 100, 500, 1000 |
| On a Roll | best combo | 5, 10, 20, 50 |
| On Track | longest goal streak, days | 3, 7, 14, 30, 100 |
| Clean Sheet | days with every break taken, none skipped or missed | 1, 5, 10, 30, 100 |
| In Motion | minutes of breaks (time on the break screen, at most the break length each) | 60, 300, 600, 1500, 3000 |
| Well Rounded | all six exercises tried | one-off |
| Flat Out | times on the floor | 10, 20, 50, 100 |

The medallion frame gains detail per tier: notches, a second ring, laurels, then a wreath and a star.
When tiers first arrived, tiers already passed were granted quietly (no splash, no XP), and past
perfect days were counted from the history against the goals of that day the app first
ran them. The Well Watered badge was retired when water stopped being tracked separately; anything it paid stays. In the browser preview, `?demo=tiers` fills the counts to show every frame, and `?gallery=splash` shows every splash
side by side (tap one to play it full screen).

---

## Defaults

60-minute interval, 5-minute break, 09:55–17:55, Monday to Friday, 8 breaks a day,
standard scoring, violet accent, system theme.

**Limits the sliders enforce** (the app enforces them too, and a value saved under older limits
is brought back inside when it is read): remind every 15–60 minutes in steps of 5, break length
1–15 minutes, snooze length 1–30 minutes. A start of day equal to the end of day means all day,
and Settings then shows "All day" instead of a range.

**Dark theme colours.** Both follow the accent (computed in `web/src/theme.ts`; light mode is unchanged):

- *Page background* = 90% black + 10% accent.
- *Track grey* (empty progress bars, borders, dots) = 95% of `#383838` + 5% accent (violet `#3C3B41`).
- *Text* = `#EEEEEE` + 5% accent; *small text* = `#999999` + 5% accent (violet `#E9E8EE` and `#98979D`).
- *Well* (icon buttons, tonal buttons, time-wheel band) = `#131313` + 5% accent (violet `#19181E`).
- *Control grey* (Home ring track, Pause button, cards) = 90% of `#1A1A1A` + 10% accent.

| Accent | Hex | Background | Control grey |
|--------|---------|-----------|-----------|
| Violet | #8E71E6 | `#0E0B17` | `#26232E` |
| Teal   | #2FB6A0 | `#051210` | `#1C2A27` |
| Amber  | #D89C46 | `#161007` | `#2D271E` |
| Coral  | #EA6A50 | `#170B08` | `#2F221F` |

**Breaks happen at fixed times.** The day starts at **Start of day** and a break is due every
*Remind me every* minutes from then, so the defaults (09:55 and 60 minutes) give 09:55, 10:55,
11:55 … 17:55. A different setup works the same way: start 09:00 with 55 minutes gives 09:00,
09:55, 10:50 … 16:20. The times are the same every day and **Settings → Your break times**
lists them. They depend only on your settings and the calendar, never on when you last
finished, snoozed or paused:

- **Pause** skips the slots inside the pause; the first slot after it is still on the grid.
- **Snooze** brings the same break back later and leaves every later slot where it was.
- Opening the app, leaving Settings, a reboot or an update never shifts anything.

**What happens when a break is due.** If the app is open in front of you, the break simply starts
(you are moved to the break screen at once). Otherwise you get a
notification that names an exercise and reminds you to drink a glass of water; tap it to open the break screen, or the full-screen takeover if **Take over the screen** is on. If you are still
on a Reward screen, the break waits behind a notification rather than replacing it.

The default 09:55–17:55 at 60 minutes gives nine breaks a day (09:55 … 17:55). The daily
goal follows the schedule: it is the number of break times in the day (nine here), and each break
includes a glass of water, so there is no separate water goal. Change the interval or the hours and the goal
changes with it; there is no goal slider.

Settings are in collapsible groups (Rhythm, How it alerts you, During the break, Goals and
scoring, Appearance, Reliability, Data; one open at a time, Rhythm first). Opening a group keeps
its header at the top of the screen, so it always shows from its first setting. Choices (accent
colour, theme, dial style, interface size, font and the rest) open a list from the bottom: tap an
option and it is saved and the list closes, with no wheel or Confirm; Cancel or a tap outside closes
it unchanged. Accent colours show a colour dot and fonts are shown in themselves. Only the start
and end of day keep a time wheel. A "Your break times" card
above them lists the times the interval and the day's hours produce, as you change them, and a row that
depends on another says which setting to turn on. Sliders follow your finger smoothly and show
the nearest step as a live number; on release the thumb glides to that step and the value is
saved. Appearance also holds Interface size and Font.
Where a setting is off, the rows that depend on it are dimmed, marked disabled for screen
readers and switched off, but still readable.

---

## Project layout

The app is split in two. **Kotlin owns everything that must work with the app closed or
that holds your data**: alarms, notifications, scoring, streaks, stats, settings storage and
the break in progress. **A React page built with [Ant Design Mobile](https://mobile.ant.design/)
draws every screen**, inside one WebView. The page can load nothing from the network (the
WebView blocks it, and the built page carries a Content-Security-Policy with
`connect-src 'none'`), and the only way it reaches the app is the `Native` bridge below.

```
app/src/main/java/com/sitness/app/
  MainActivity.kt        Hosts the WebView; reminder taps open straight into a break
  NativeBridge.kt        The one door the page uses: call(method, argsJson) -> JSON
  BreakSession.kt        The break in progress (break -> reward), persisted
  SettingsSpec.kt        Every setting the page may change, with enforced limits
  SitnessApp.kt          Application: applies the theme
  Scoring.kt             Turns a finished break into XP and badges
  Gamification.kt        Levels, titles, badge catalogue
  Exercises.kt           The six exercises and the rotation
  Prefs.kt               Every setting and its default, one place
  StatsStore.kt          JSON history, streaks, per-exercise counters
  ScheduleMath.kt        Pure timing and day arithmetic (unit-tested, no Android)
  AlarmScheduler.kt      Alarms, snooze, pause; keeps the schedule across app opens
  AlarmReceiver.kt       Fires the reminder, chains the next
  ActionReceiver.kt      Notification snooze and skip
  BootReceiver.kt        Restores the schedule after reboot, update or clock change
  NotificationHelper.kt  Channels, sound, vibration, full-screen intent
  ThemeUtil.kt           Light / dark / system

web/src/
  App.tsx                Picks the screen from the app's state; Back handling; the slide between
                         Stats, Home and Settings (one order for taps, swipes and Back)
  bridge.ts              Typed wrapper over the Native bridge (mock in a browser)
  mock.ts                Stand-in for the app so the UI runs in a plain browser
  screens/               Home, Break, Reward, Stats, Settings
  settingsSchema.ts      The settings screen, described as data
  swipe.ts               Horizontal screen swipes (edge guard, ignores sliders and sheets)
  errors.ts              Plain-language messages for failed calls; the raw error goes to the console
  resetStats.ts          The one "reset statistics" flow, shared by Stats and Settings
  fonts.ts, scale.ts     Font and interface-size preferences (kept on the page, per device)
  components/            Ring, Vessel (animated), BarChart, BreakMeter, ChipCounter, HelpSheet, icons
  theme.ts, styles.css   Accent colours, light/dark tokens
```

### Layout at different sizes

The UI adapts to the space it gets, which matters for tablets, landscape phones and the browser
preview:

- **Phone portrait** is the base layout.
- **Wide windows** (tablet, desktop): the app is a centred column; Home, Break and Reward
  stay phone-width, Settings is one comfortable column, Stats uses two columns from 880px, and
  bottom sheets stay phone-width instead of stretching across the window.
- **Landscape phones and other short screens**: Home puts the ring on the left and the status and
  buttons on the right; Break puts the vessel on the left and the exercise and Done on the right.
- **Small phones**: the ring and vessel shrink to fit the height instead of overlapping.

All of it is in `web/src/styles.css`, mostly the `html.lw`, `html.lwide` and `html.lshort` rules at
the end (see "Scaling" below for what those classes mean).

### Scaling with the screen

Everything is sized in `rem`, including Ant Design Mobile's own components (a build step,
`postcss-pxtorem`, converts their pixels), so the whole interface scales together: text, icons,
spacing, the ring and the vessel. `web/src/scale.ts` sets the root font size from the window:

- 16px up to an 800px-tall window, so a phone looks exactly as designed;
- above that it grows with the window (2% of its height, limited by 4.4% of its width, at most
  96px), so a 1440p screen gets about 1.8× and a 4K screen about 2.7×.

**Settings → Appearance → Interface size** (Smaller, Automatic, Larger, Largest) multiplies the automatic
size, for example on a 4K screen that already has its own scaling. It is remembered on that device only.

The page also follows **Android's own font size** (Settings → Display → Font size). Kotlin sends the
system scale through the bridge (`fontScale`, clamped to 0.85-2) and `scale.ts` multiplies it into the
root size, on top of the Interface size choice. The Home header cancels it and stays at its normal
size, so the level title and three icons keep fitting on one line. In a browser, `?fs=1.2` on the
address stands in for the system setting.

The window is edge-to-edge: it runs under the status and navigation bars, `MainActivity` pads the page
by the system-bar and cutout insets, and the bars take the page colour. Header icons and Break
buttons are 48px touch targets. Predictive Back is enabled in the manifest.

The layout switches (`lw` framed column, `lwide` two-column Stats, `lshort` side-by-side Home and
Break) are decided from the window measured in the same scaled units, not raw pixels. So a large
interface in a small window goes compact instead of overflowing. If you add CSS, write sizes in `px`
(they are converted) and avoid `@media` width and height rules; use those classes instead.

### Working on the UI

```
cd web
npm install
npm run dev        # http://localhost:5173, runs against the mock, no phone needed
npm run build      # type-checks, then writes the bundle into app/src/main/assets/web
```

In a browser the page talks to `mock.ts`; on the phone it talks to the real app. When you
add a bridge method, add it in three places: `NativeBridge.kt`, `bridge.ts`, and `mock.ts`.

---

## Tests

Scheduling, day and level arithmetic, and the setting limits have plain JVM unit tests in `app/src/test`. The
web side is type-checked by `npm run build` (or `npm run typecheck`).
From Android Studio, right-click the `test` folder and choose Run, or from a terminal:

```
gradlew :app:testDebugUnitTest
```

(if there is no `gradlew` yet, open the project in Android Studio once and let it
generate the wrapper.)

---

## Known limits

- Aggressive OEM battery managers (Xiaomi, Huawei, Samsung, OnePlus) can still
  kill background apps. If reminders stop, whitelist Sitness in the phone's own
  battery settings, not just Android's.
- The break screen appears over the lock screen only when **Take over the screen**
  is enabled; otherwise you get a notification to tap. On Android 14 and later the
  system can withhold the full-screen permission, in which case you still get the
  notification but not the takeover.
- If notifications are switched off for the app, reminders cannot reach you at all.
  The home screen shows a banner when that happens.
- Statistics are on-device only. Export writes a JSON copy to share, but there is no
  import yet. Android's own backup (`allowBackup`) may restore statistics after a
  reinstall or on a new phone; uninstalling by itself does not guarantee they are erased.
- Screen swipes are for touch only. With a mouse, use the header icons and the back arrow; mouse
  and pen drags on a slider thumb work as usual.
- The vessel animates only while the page is visible; the WebView is paused whenever the
  app is in the background, so it costs nothing when you are not looking at it.
- The screens need Android System WebView (present on every normal Android phone). Very
  old or disabled WebView versions may render the page badly; keep it updated in Play.
