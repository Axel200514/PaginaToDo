CHANGELOG

[2026-07-25] QoL & Calendar Updates
- Built a custom, premium Javascript Calendar widget with dark glassmorphism styling to replace the native browser date picker.
- Implemented native browser notifications to remind users of pending tasks for the day.
- Solved a complex CSS stacking context issue that caused the calendar to render below mobile task list elements.
- Replaced single-line `<input>` fields with `<textarea>` for goals to allow text wrapping for long tasks without horizontal scrolling.
- Automatically clean up and delete completed tasks that are older than 1 hour upon loading the dashboard.
- Added animated, red-colored warnings encouraging users to export their backups at least ONCE A WEEK.
- Added breathing/pulsing CSS animations to priority indicators based on their severity (High = fast, Medium = moderate, Low = slow).
- Fixed a grid layout breaking bug on mobile when paginating or adding tasks by targeting `.scrollTo()` specifically on the `.task-list-container` instead of globally on the document.

[2026-07-25] Performance & Security
- Implemented smart pagination (max 5 tasks per page) to prevent DOM overloading and optimize rendering speed.
- Added anti-spam debounce logic for task completion: immediate visual feedback with a 0.6s delay before triggering heavy DOM re-renders.
- Upgraded stats card animations to use hardware-accelerated CSS properties (`transform`, `opacity`, `max-height`) instead of expensive layout recalculations (`height: auto`).

[2026-07-25] UI/UX & QoL
- Completely redesigned toast notifications with glowing borders, text pop animations, icon rotation, and a shorter 1-second timeout.
- Repositioned toast notifications to the top-left on mobile to prevent blocking the stats widget and bottom pagination controls.
- Added premium `cubic-bezier` easing transitions for all modal popups.
- Compacted task items on mobile by reducing internal padding and gap spacing to maximize screen real estate.
- Added a personalized copyright footer (Axel200514) positioned dynamically at the bottom of the task list.
- Fully translated the user interface and JavaScript logic from Spanish to English.

[2026-07-25] Core Fixes
- Fixed a major landscape mode breakage on mobile by introducing a `@media (max-height: 500px)` query that enables natural scrolling on short screens.
- Fixed the layout squish/stretching bug on the floating stats widget by replacing `height: auto` with explicit dimensions.
- Removed the default mobile tap highlight (blue/grey selection boxes) globally using `-webkit-tap-highlight-color: transparent` for a native app feel.
