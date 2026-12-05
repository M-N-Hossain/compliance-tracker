# 007: Design for the landing page (what the app is and who it helps)

**Status:** approved

**Type:** design

**Depends on:** none

## Problem

The front page `/` is still the Next.js starter page ("To get started, edit the
page.tsx file", with a "Deploy Now" button), also on the live site. A visitor who
arrives there cannot tell what Compliance Tracker does, whether it is meant for
them, or how to get in.

The page speaks to someone at a small company who has certificates to keep track
of.

## User stories

- As a visitor from a small company, I want to understand quickly what the app
  does and whether it fits my kind of business, so that I can decide to try it.
- As a visitor, I want to see how it works and what the result looks like, so that
  I know what I would get before creating an account.
- As a visitor, I want to know what the AI does and does not decide, so that I can
  trust the values in my checklist.
- As a logged-in user, I want a direct way from the front page to my dashboard, so
  that I do not have to log in again.

## The question

What should the front page look like so that a first-time visitor understands what
the app is, whether it is for their business and what to do next?

Every version must contain:

- A header with the app name and "Log in".
- A headline and short explanation, with "Create an account" as the main button
  and "Log in" as the second.
- **Who it helps:** the four business types in the seed data (physical products,
  food and beverage, digital services, data collecting services), each with
  example certificates taken from that data.
- **How it works:** describe your business and confirm its type, get a checklist,
  upload PDFs, check and save what the AI read, watch the expiry dates.
- **Dashboard preview:** a checklist showing Covered, Expiring soon, Expired and
  Missing, with made-up data that is labelled as an example.
- **AI you stay in control of:** the AI only suggests, nothing it reads is saved
  until the user confirms it, and a certificate that matches nothing can go to an
  admin for review.

Every version must keep:

- The look of the other screens: the colour tokens in `app/globals.css` (brand
  teal, grey canvas, white cards, the status colours), IBM Plex Sans and Mono,
  rounded cards, buttons at least 44px high, light mode only.
- Only true claims. No testimonials, customer logos, user numbers or prices, and
  nothing the app does not do, such as email reminders.
- A layout that works at phone width, about 375px, without sideways scrolling.
- Readable contrast, one main heading, and status shown by text, not colour alone.

States:

- **Logged out:** the buttons above.
- **Logged in:** the same page, with the account buttons replaced by "Go to
  dashboard".
- **Session cannot be read:** the page still shows, in the logged-out state.
- **Empty and loading:** none. The page loads no company data.

The prototype builds three versions that differ in layout and order, not in
colours or fonts.

Page text is in English only.

No new package. Pictures are built with HTML, CSS and inline SVG, with no stock
photos.

Out of scope: dark mode, changes to other screens, a demo login, rate limiting
(issue #9), analytics, a contact form, pricing and a privacy notice.

## Versions tried

- Round 1, A (Classic story), B (Two paths) and C (Product first): replaced. The
  developer asked to drop the "How it was built" section and the GitHub link, and
  to try better ideas.
- Round 2, D (Timeline: a year of certificates as bars): not chosen.
- Round 2, E (Pick your business: choose a type, see its checklist): not chosen.
- Round 2, F (Paper to checklist: what happens to one PDF): chosen.

## Decision

**F, Paper to checklist.** The developer picked it. The code is
`app/_prototype/VariantF.tsx` on the prototype branch.

Sections, in order:

1. Header with the app name and "Log in".
2. Headline "From a certificate PDF to a clear answer: are we covered?", a short
   explanation and the account buttons.
3. One certificate in three stages: the PDF, "You check it" with the AI's
   suggestion, and the item on the list.
4. "A folder of files" next to "A checklist" with all four statuses.
5. **Who it helps:** one row per business type that opens to show its
   certificates.
6. **How it works:** five numbered steps.
7. **AI you stay in control of:** three points on a dark teal band.
8. A closing line, "Start with your first certificate", with the account buttons.

The build must keep:

- The wording of the prototype.
- On a narrow screen the three stages stack, and the arrows point down.
- Every picture with made-up data is labelled as an example, including the
  checklist in section 4, which has no label of its own in the prototype.
- The note that the checklist is a starting point, not legal advice or a complete
  list.
- IBM Plex Sans and Mono. The layout loads them but `app/globals.css` does not
  hand them to Tailwind, so the prototype applied them on the page itself.
- The states listed under "The question". The prototype does not handle a session
  that cannot be read.
- The prototype's switcher and the other versions are not carried over.

## Prototype branch

`proto/007-landing-page`. Never merged.

## Slices

None yet. One slice should be enough to build the chosen version.
