# Where every number and claim comes from

Titles, one-line descriptions, "is this you" sentences and reasons are in `guides.json`. They describe the Notion pages as read on 23 December 2026 without signing in. That reading kept the first 1,500 characters of each page, so a line only says what appears in that part. `/tiny-gpt` was added on 31 December 2026 and its page was read in full. The section headings quoted below are on the Notion pages, which are linked from `guides.json`, key `notion`.

| On the site | Source |
|---|---|
| Ten guides | The number of entries in `guides.json`. `lib/pages.mjs`, `homePage`, writes the word from that count |
| Free to read | All ten Notion pages opened in a browser that was not signed in to Notion. Each has `public` in `guides.json`, and `add.mjs` leaves the sentence out for a guide without it |
| Notion may show a sign-up bar | The first line of the Notion pages when signed out: "sign up to start building in Notion today". The guide can be read below it |
| `/python`: two free sites | Page introduction, "the two free sites" (CS50 Python and W3Schools Python) |
| `/python`: 10-week Harvard course, plan for the first week | Headings "What the 10 weeks cover" and "Your first week" |
| `/python`: starts from zero | "It starts from zero, so you don't need any coding background" |
| `/ai-roadmap`: order, one of ten fields | Contents list: Python, core libraries, maths, working with data, then ten entries under "Pick a field". The cover art has ten branches and four bands for the same reason |
| `/ai-roadmap`: four stages that build on each other | "Stages 1-4 build on each other" |
| `/deep-learning`: three levels | Headings LV 1, LV 2 and LV 3 |
| `/deep-learning`: when level 1 ends | "You're done with LV 1 when: you can train a small model on a toy dataset and watch the loss go down" |
| `/ml-projects`: five builds, steps, code, resume line | Introduction and "The 5 projects at a glance". Steps and "Code to follow" are listed under all five |
| `/ml-projects`: shortest take one weekend | Time column of the same table: 1 weekend for projects 01, 02 and 05 |
| `/read-papers`: three passes, five colours | "The Three Pass Method" and "Five colors, five jobs" |
| `/read-papers`: the method comes from Keshav's guide | "This approach comes from Keshav's classic guide on how to read a research paper" |
| `/read-papers`: first pass, 5 to 10 minutes | "Pass 1: 5 to 10 minutes" |
| `/claude-academy`: three free courses with a badge | "All three are free, and each one ends with a completion badge you can add to LinkedIn" |
| `/claude-academy`: sign in before lesson 1 | "Sign in before you start lesson 1. Claude Academy only saves your progress when you're signed in" |
| `/claude-academy`: what the first course covers | "It covers prompting, projects, artifacts and skills" |
| `/internships`: summer 2027, one table, direct links | Introduction. The page says "every"; this site does not repeat that, because it cannot be checked |
| `/internships`: most roles in the US and Canada | "Most roles are in the US and Canada, so check this column before you apply" |
| `/internships`: two minutes, roles from this week | "Your 2-minute routine", "Pick the roles from this week" |
| `/internships`: who maintains the list, and that it is on GitHub | "SimplifyJobs / Summer2027-Internships", "Maintained by Simplify and Pitt CSC", "Open the repo and scan the Age column" |
| `/kaust-vsrp`: fully funded, three steps, any time, one application | "It's fully funded, and you can apply any time of the year. Here's how to do it in three steps. You can only send one application at a time" |
| `/websites`: prompt, toolkit, galleries | The three numbered parts of the page: the screenshots and gallery list, the prompt in a code box, and the toolkit as a download |
| `/tiny-gpt`: three builds, in order, by Andrej Karpathy | The three numbered parts of the page: micrograd, makemore, then a small GPT, each with its video and its repo |
| `/tiny-gpt`: basic Python and some school calculus | What the page says you need before you start |
| "From my latest reel" and its start time | `highlight.json`, written by `add.mjs --highlight`. `highlight.js` shows it from that moment |
| Vercel Web Analytics uses no third-party cookies | https://vercel.com/docs/analytics/privacy-policy |

No page shows a date, because none of the Notion pages gave one in the part that was read.

The covers are drawings made by `lib/covers.mjs`. The Connect Four board shows a 5 because the title has a 5. No logo of Python, Harvard, Anthropic or KAUST is used.

Credits: Shrikhand by Jonny Pinhorn and Rethink Sans by The Rethink Sans Project Authors, both under the SIL Open Font License in `fonts/`. GSAP and Lenis, see `vendor/README.md`.
