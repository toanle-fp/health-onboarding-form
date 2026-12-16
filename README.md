# Health Onboarding Form

A multi-step gym membership sign-up form built with React 19 and TypeScript.
The original challenge brief is in [docs/CHALLENGE.md](docs/CHALLENGE.md).

## How to run

Requires Node 24 (see `.nvmrc`).

```bash
npm ci
npm run dev        # start the dev server
npm run test:run   # run the test suite once (npm test for watch mode)
npm run lint       # oxlint
npm run typecheck  # tsc
npm run format     # prettier
npm run build      # production build
```

Trying the mock behaviours:

- **Failed submit:** use an email that ends in `@fail.test` (for example `jane@fail.test`). Submit shows an error, keeps everything you entered, and lets you try again.
- **Medical clearance:** pick a condition such as Heart Disease. The form asks you to confirm you will bring a clearance, and the success screen reminds you.
- **Sign in:** any email with any non-empty password signs you in (the mock in `assets/auth.ts`). The form starts with the mock account's name (always Jane Doe) and the email you entered. The password `error` makes sign-in fail. Log out asks first if you have entered answers, then clears the token and the draft.
- **Refresh:** reload the page on any step. You land on the same step with your answers back. Two things are deliberately not restored: the terms agreement (consent is never stored), and the Monthly/Annual toggle when no membership is chosen yet.

**Troubleshooting (Windows):** run npm from a path with an upper-case drive letter (`C:\...`). With a lower-case `c:\...` working directory, Vitest loads the test files twice and fails with "failed to find the current suite".

## How this solution answers the brief

### What information needs to be collected?

| Step              | Fields                                                     | Why                                                                              |
| ----------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------- |
| About you         | First name, last name, email, phone, date of birth         | To identify and contact the member. Date of birth enforces the minimum age (16). |
| Emergency contact | Name, relationship, phone                                  | Who staff call if something happens while the member trains.                     |
| Your health       | Conditions from the list, clearance acknowledgement, notes | So trainers can keep the member safe; some conditions need a doctor's clearance. |
| Membership        | Billing period and one tier                                | What the member is buying.                                                       |
| Review and submit | Agreement to the terms                                     | Consent, and a last check before anything is sent.                               |

Health conditions and tiers come from [assets/](assets/) and are parsed with zod at start-up in [src/data/catalog.ts](src/data/catalog.ts), so a malformed file fails loudly instead of rendering broken options.

### How should the form be broken into steps?

Five steps, one topic each, each short enough to fit on a phone screen: About you → Emergency contact → Your health → Choose a membership → Review and submit (D1). The steps are listed once in [steps.ts](src/features/onboarding/steps.ts), with the fields each step owns, so the wizard can find the step that holds an error.

### How will you manage state across steps?

One react-hook-form instance holds the whole registration, so going Back never loses data and there is no second store to keep in sync (D2). The step index lives in React state ([useWizardNavigation.ts](src/features/onboarding/useWizardNavigation.ts)). A draft is saved to sessionStorage so a refresh never loses progress: debounced on every change, and straight away on a step change, on `pagehide` and on unmount ([useDraftPersistence.ts](src/features/onboarding/useDraftPersistence.ts)). The draft is cleared after a successful submit, on Start over and on Log out, and the terms agreement is never saved (D8).

### How will you validate user input?

[schema.ts](src/features/onboarding/schema.ts) holds one zod schema per step, plus the full schema. The resolver always validates the step on screen, so a step only checks its own fields. Values are cleaned before they are sent: names are trimmed, email is trimmed and lower-cased, and phone numbers become `0XXXXXXXXX` (D13).

Some rules link two steps (see the table below). Jumping forward in the stepper validates the current step first (D11), and the final submit validates everything and opens the first step with an error, with that field focused (D12).

| Depends on                    | Used in                                 | Behaviour                                                                                  |
| ----------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `phone` (step 1)              | `emergencyContact.phone` (step 2)       | Must be a different number; `+61 4…` and `04…` count as the same                           |
| `healthConditionIds` (step 3) | `medicalClearanceAcknowledged` (step 3) | Shown and required only while a selected condition needs clearance; reset when none do     |
| `healthConditionIds` (step 3) | Success screen                          | Adds the clearance reminder                                                                |
| `membershipTierId` (step 4)   | Billing toggle (step 4)                 | Starts on the selected tier's period; switching period clears a tier from the other period |
| `firstName` (step 1)          | Success screen                          | `Welcome, {firstName}!`                                                                    |
| All steps                     | Review (step 5)                         | Read-only summary with an Edit button per step                                             |

### How should users navigate between steps?

Next (or Enter) validates the current step and moves on, one step at a time even on a double click; Back never validates and never loses data. The stepper lets the member jump to any step they have already reached, and Review has an Edit button for each step. On every step change focus moves to the new step's heading, which reads "Step N of 5: Title", so screen-reader users hear where they are.

Next uses `trigger()` rather than `handleSubmit()`. `handleSubmit()` marks the form as submitted for good, after which every field on later steps would show errors on each keystroke; `trigger()` validates the step without that, and still clears an error as soon as it is fixed.

### What happens when the form is submitted?

1. The full schema runs. If a rule fails on an earlier step, that step opens with the error showing and the field focused.
2. The cleaned data goes to a mock API ([registration.ts](src/api/registration.ts)) that waits 0.8–1.5 seconds.
3. While it waits, the button reads "Submitting…" and everything that could change or leave the form (Back, Edit, the stepper, Start over, the terms checkbox and Log out) is disabled. A ref also blocks a second submit from a double click or Enter.
4. On failure an alert shows the message, and the form and draft are kept so the member can retry. Unexpected errors also go to `reportError`.
5. On success the draft is deleted, and a success screen shows the reference number and, when needed, the medical clearance reminder.

## Architecture

```
src/
  api/registration.ts          mock submit
  components/form/             TextField, SelectField, CheckboxField, FieldError, FormAlert
  components/ui/Button.tsx
  components/ErrorBoundary.tsx
  data/catalog.ts              typed, validated access to assets/
  domain/                      age, phone, name and health rules (plain functions)
  lib/reportError.ts           the one place errors leave the app
  features/auth/               LoginPage (mock sign-in), session.ts (token storage), prefill from the account
  features/onboarding/
    schema.ts                  zod schemas, types, defaults
    steps.ts, stepTitles.ts    step list
    OnboardingWizard.tsx       form, navigation, submit
    Stepper.tsx, RestoredNotice.tsx, SuccessScreen.tsx
    useWizardNavigation.ts, useDraftPersistence.ts, draftStorage.ts
    steps/                     one component per step
  test/                        setup, fixtures, render helpers
```

- **Step-scoped resolver:** the wizard passes `zodResolver(getStepSchema(step.id))` to `useForm` on every render. react-hook-form reads its options on each render, so the resolver always matches the step on screen, with a single form for all the data.
- **Domain helpers outside React:** age, phone and health rules are plain functions in [src/domain/](src/domain/). They are tested without rendering anything, and the zod schemas and the components share them, so a rule is written once.

## Decisions and trade-offs

| #   | Decision                                                                                                                      | Why / trade-off                                                                                                           |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| D1  | Five steps: About you, Emergency contact, Your health, Choose a membership, Review and submit                                 | One topic per step, short enough for a phone screen.                                                                      |
| D2  | One react-hook-form form for the whole wizard, step-scoped zod resolver                                                       | One source of truth, no extra state library; Back never loses data.                                                       |
| D3  | Step index in React state, not the URL                                                                                        | Less code. Downside: the browser Back button leaves the page.                                                             |
| D4  | Minimum age 16, maximum 120                                                                                                   | 120 catches typos. No guardian flow for younger members.                                                                  |
| D5  | Australian phone numbers only; `+61` and `0` count as the same                                                                | The business is Australian; prices use `en-AU` and AUD.                                                                   |
| D6  | A condition that needs clearance shows a notice and a required acknowledgement                                                | Uses the asset's flag. Sign-up is not blocked; the success screen reminds the member.                                     |
| D7  | "None of the above" cannot be combined with a condition                                                                       | Prevents contradictory answers.                                                                                           |
| D8  | Draft in sessionStorage, restored after a refresh with a notice; cleared on submit, Start over and Log out; terms never saved | A refresh loses nothing. Health data is gone when the tab closes. Trade-off: a new tab starts empty.                      |
| D9  | Mock login gates the form and pre-fills name and email                                                                        | Uses the provided `assets/auth.ts`. Built last as the lowest priority.                                                    |
| D10 | Tailwind CSS v4 with design tokens in `@theme`, no UI kit                                                                     | Fast to style and no CSS files to maintain; our own markup keeps accessibility in our hands. Trade-off: long class lists. |
| D11 | Jumping forward in the stepper validates the current step first; going back does not                                          | Otherwise a member could edit a step from Review and skip its rules.                                                      |
| D12 | The final submit validates everything and opens the first step with an error                                                  | Catches a change in one step that breaks a rule tied to another step.                                                     |
| D13 | Names allow letters in any language, spaces, `'`, `’`, `-` and `.`, starting with a letter; email and phone are normalised    | Blocks junk like `123` without rejecting `O'Brien` or `Nguyễn Văn An`; the API always gets one format.                    |

Other calls worth knowing: oxlint replaces ESLint (the current Vite template ships it, with React, TypeScript and jsx-a11y rules), and the clearance acknowledgement is reset whenever no selected condition needs it.

## Accessibility

- Every input has a visible `<label>`. Checkbox and radio groups use `<fieldset>` and `<legend>`.
- Errors are linked with `aria-invalid` and `aria-describedby`, so they are read with the field. A failed sign-in or registration shows a `role="alert"` message.
- Focus moves to the step heading on every step change, to the first invalid field when Next fails, to the field with the error when the final submit sends the member back, to the error message when sign-in or the registration fails (the pressed button is disabled while the request runs), and to the heading of the success screen.
- The whole flow works with the keyboard: Tab, Space on checkboxes and radios, arrow keys inside radio groups, Enter to go Next.
- The stepper marks the current step with `aria-current="step"`, and its buttons are named "Step N: Title", with "(not started)" for steps not yet reached. Visually, steps the member has moved past show a tick, the furthest step reached shows an outlined number, and lines between the steps fill in as the member goes.

## Production considerations

- **Validate again on the server.** Client validation is for the member's convenience only. The zod schema can be shared with a TypeScript backend so both sides apply the same rules.
- **Health data is sensitive.** Send it only over HTTPS and never put it in logs or analytics. [reportError](src/lib/reportError.ts) is the single place errors leave the app (plug Sentry or similar in there) and is never given form values.
- **Draft storage** uses sessionStorage, so the data is gone when the tab closes. localStorage would outlive the session on a shared computer.
- **Crashes:** an [ErrorBoundary](src/components/ErrorBoundary.tsx) shows a fallback with Start over, which also clears the draft so a draft that crashes the page cannot trap the member in a loop.
- **Configuration:** a real API base URL would come from `import.meta.env` (for example `VITE_API_URL`).
- **Analytics:** track drop-off by step index only, never field values.

## What I left out and next steps

- Steps in the URL, so the browser Back button moves between steps.
- A real API and authentication.
- Translations (i18n).
- End-to-end tests with Playwright.
- A "Back to review" shortcut after editing a step from Review.
- A parent or guardian flow for members under 16.
