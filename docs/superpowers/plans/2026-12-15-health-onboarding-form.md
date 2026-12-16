# Health Onboarding Form Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A multi-step gym membership sign-up form (React + TypeScript) that collects personal details, an emergency
contact, health conditions and a membership choice, validates each step, and submits to a mocked API.

**Architecture:** Vite single-page app. One `react-hook-form` instance owns all form state for the whole wizard; its
resolver validates only the **current step's** zod schema, so "Next" is just `handleSubmit` (which also makes Enter in
a field act as Next). The final step validates the full `registrationSchema`. Pure domain helpers (age, phone, health
rules) sit outside React and are unit-tested on their own.

**Tech Stack:** Node 24 LTS, npm, Vite, React 19, TypeScript (strict), react-hook-form 7, zod 4, @hookform/resolvers,
Tailwind CSS v4, Vitest + React Testing Library, ESLint (flat config) + Prettier, GitHub Actions.

**Spec:** `README.md` (the challenge brief; Task 1 moves it to `docs/CHALLENGE.md`) and the files in `assets/`. There is
no separate design spec: the decisions are in "Design decisions" below, so review that section first.

## Design decisions (confirm when reviewing)

| #   | Decision                                                                                                                                                                                                                                                            | Why / trade-off                                                                                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | 5 steps: **About you → Emergency contact → Health → Membership → Review & submit**                                                                                                                                                                                  | Each step is one topic and short enough to fit on a phone screen.                                                                                                                                                                                                   |
| D2  | One RHF form for the whole wizard, step-scoped zod resolver                                                                                                                                                                                                         | One source of truth and no extra state library. Back never loses data. The alternative (a Zustand store plus a form per step) means syncing state twice.                                                                                                            |
| D3  | Step index lives in React state, not in the URL                                                                                                                                                                                                                     | Less code. Downside: the browser Back button leaves the page. Listed under "Next steps" in the README.                                                                                                                                                              |
| D4  | Minimum age **16**, maximum 120 (catches typos)                                                                                                                                                                                                                     | No guardian flow (YAGNI).                                                                                                                                                                                                                                           |
| D5  | Australian phone numbers only; `+61` and `0` treated as the same                                                                                                                                                                                                    | The company is Australian; prices are formatted in AUD with the `en-AU` locale.                                                                                                                                                                                     |
| D6  | Selecting any condition with `requiresMedicalClearance: true` shows a notice plus a required acknowledgement checkbox                                                                                                                                               | Uses the asset flag directly. Signing up is not blocked; the success screen shows a reminder.                                                                                                                                                                       |
| D7  | "None of the above" cannot be selected together with any other condition                                                                                                                                                                                            | Prevents contradictory answers.                                                                                                                                                                                                                                     |
| D8  | Draft saved to **sessionStorage** (not localStorage) on every change and on `pagehide`, then restored after a refresh to the same step with a "restored" notice. Cleared after submit, on Start over and on logout; `termsAccepted` is never saved                  | A refresh at step 3 or 4 loses nothing. Health data is sensitive, so the draft is gone when the tab closes. Trade-off: a new tab or a closed tab starts empty.                                                                                                      |
| D9  | Mock login (from `assets/auth.ts`) gates the form; it pre-fills email and name                                                                                                                                                                                      | Uses the provided asset. Built last because it is the lowest priority.                                                                                                                                                                                              |
| D10 | Tailwind CSS v4 (utility classes, design tokens in `@theme`), no UI kit                                                                                                                                                                                             | Fastest way to style within the 2-hour budget and no separate CSS files to maintain; we still write our own markup, so accessibility stays in our hands. Trade-off: long class lists in JSX, handled by `clsx` and by extracting repeated patterns into components. |
| D11 | Clicking a **later** step in the stepper validates the current step first; clicking an earlier step does not                                                                                                                                                        | Otherwise a user could edit a step from Review and jump straight back, skipping that step's rules.                                                                                                                                                                  |
| D12 | The final submit validates the full schema; an error on an earlier step's field opens that step                                                                                                                                                                     | This catches data that changed in one step and broke a rule tied to another step (see below).                                                                                                                                                                       |
| D13 | Names (member and emergency contact) allow letters in any language, spaces, `'`, `-` and `.`, and must start with a letter; digits and other symbols are rejected. Email is trimmed and lower-cased, and phone numbers are normalised to `0XXXXXXXXX` before submit | Blocks junk such as `123` or `!!!` without rejecting real names like `O'Brien` or `Nguyễn Văn An`. The API always gets one format, so data stays easy to compare.                                                                                                   |

## Data that depends on earlier steps

| Depends on                    | Used in                                 | Behaviour                                                                                        | Pinned by       |
| ----------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------- |
| `phone` (step 1)              | `emergencyContact.phone` (step 2)       | Must be a different number (`isSamePhone`, so `+61` and `0` count as the same)                   | Task 3, Task 10 |
| `healthConditionIds` (step 3) | `medicalClearanceAcknowledged` (step 3) | Shown and required only when a selected condition needs clearance; reset to `false` when none do | Task 7          |
| `healthConditionIds` (step 3) | Success screen                          | `requiresMedicalClearance` from the API adds the clearance reminder                              | Task 10         |
| `membershipTierId` (step 4)   | Billing toggle (step 4)                 | Starts on the selected tier's period; switching period clears a tier from the other period       | Task 8          |
| `firstName` (step 1)          | Success screen                          | `Welcome, {firstName}!`                                                                          | Task 10         |
| All steps                     | Review (step 5)                         | Read-only summary with an Edit button per step                                                   | Task 10         |
| Logged-in user                | Step 1                                  | Pre-fills first name, last name and email, only when there is no draft                           | Task 13         |

**Cases where going back breaks a rule tied to another step:**

1. The user edits step 1 and changes `phone` to the emergency contact's number. Step 1's schema does not check that rule, so step 1 passes. The final submit (D12) catches it and opens Emergency contact with `Use a different number from your own`.
2. The user edits Health from Review, adds `Heart Disease`, then clicks Review in the stepper. D11 validates Health first, so the user stays on Health until they tick the acknowledgement.

Nothing in later steps depends on age (no guardian flow, see D4), and the membership list is not filtered by health conditions; both are left out on purpose.

## Libraries

Install versions current at install time; `package-lock.json` pins them.

**Runtime (`dependencies`)**

| Package               | Purpose                                                                       |
| --------------------- | ----------------------------------------------------------------------------- |
| `react`, `react-dom`  | UI                                                                            |
| `react-hook-form`     | Form state across steps, field registration, focusing the first invalid field |
| `zod`                 | Validation schemas; form types are inferred from them                         |
| `@hookform/resolvers` | `zodResolver` connects zod to RHF                                             |
| `clsx`                | Builds conditional class lists (error, selected and disabled states)          |

**Dev (`devDependencies`)**

| Package                                                                                                            | Purpose                                                                 |
| ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `vite`, `@vitejs/plugin-react`                                                                                     | Dev server and build                                                    |
| `tailwindcss`, `@tailwindcss/vite`                                                                                 | Styling (Tailwind v4 through its Vite plugin; no PostCSS config needed) |
| `typescript`, `@types/react`, `@types/react-dom`                                                                   | Types                                                                   |
| `vitest`, `jsdom`                                                                                                  | Test runner and DOM environment                                         |
| `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`                               | Component tests                                                         |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals` | Linting (Vite template set)                                             |
| `eslint-plugin-jsx-a11y`                                                                                           | Accessibility lint rules                                                |
| `prettier`, `eslint-config-prettier`                                                                               | Formatting                                                              |
| `prettier-plugin-tailwindcss`                                                                                      | Sorts Tailwind classes in a consistent order                            |

**Deliberately not used:** react-router (one screen at a time, see D3), Zustand/Redux (see D2), a component library such
as MUI or shadcn/ui (see D10), `@tailwindcss/forms` (only a few input types, styled by hand), date-fns (the only date
maths is `getAge`).

## PR order

Each PR is its own branch off `main`, merged before the next one starts (or stacked if the previous one is still in
review). **PR 1–7 are the core**: if the 2-hour budget runs out, stop after PR 7 and write PR 8 (README). The draft
(PR 4) comes before the remaining steps so that losing data on refresh is never what gets cut.

| PR  | Branch                   | Tasks     | Content                                                                                    | Review rule            |
| --- | ------------------------ | --------- | ------------------------------------------------------------------------------------------ | ---------------------- |
| 1   | `chore/scaffold`         | 1         | Vite + TS + lint/format + Vitest + CI                                                      | config only, no review |
| 2   | `feat/domain-validation` | 2, 3      | Typed catalogue, age/phone/health helpers, zod schemas                                     | review                 |
| 3   | `feat/wizard-shell`      | 4, 5      | Field components, wizard navigation, stepper, steps 1–2                                    | review                 |
| 4   | `feat/draft-persistence` | 6         | sessionStorage draft, restore after refresh, Start over                                    | review                 |
| 5   | `feat/health-step`       | 7         | Health conditions step                                                                     | review                 |
| 6   | `feat/membership-step`   | 8         | Membership step                                                                            | review                 |
| 7   | `feat/review-submit`     | 9, 10, 11 | Mock API, review step, submit, success/error, error boundary                               | review                 |
| 8   | `docs/readme`            | 12        | README: run, answers to the 6 Requirements questions, decisions, production considerations | docs only, no review   |
| 9   | `feat/auth-gate`         | 13        | Mock login, pre-fill, logout                                                               | review                 |

## Global Constraints

- React + TypeScript, `"strict": true`; no `any` in `src/` (a lint error).
- Node 24 LTS, npm. **Node is not installed on this machine yet**: install it first (`winget install OpenJS.NodeJS.LTS`, then reopen the terminal).
- Files in `assets/` stay exactly as provided; the app imports them. Exclude `assets/` from ESLint and Prettier.
- Locale `en-AU`; prices are formatted with `Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' })`.
- Styling uses Tailwind utility classes only: no `*.module.css` files, no inline `style`, and no `@apply` (a repeated pattern becomes a component instead). Conditional classes go through `clsx`. Colours, radius and font come from the `@theme` tokens in `src/styles/global.css`, never hard-coded hex values. Every interactive element has a `focus-visible:` ring.
- Every input has a visible `<label>`. Errors use `aria-invalid` plus `aria-describedby` pointing to an element with id `${name}-error`.
- Repo rule (`CLAUDE.md`): before any commit that touches UI/UX logic, run `/superpowers:requesting-code-review` and fix every Critical and Important finding. Config-only and docs-only commits skip this.
- Commit messages use Conventional Commits (`feat:`, `chore:`, `test:`, `docs:`). **No AI attribution** of any kind in commits, PRs, docs or comments.
- Pushing from this environment: plain `git push` fails here; use `git -c credential.helper= -c "credential.helper=!gh auth git-credential" push -u origin <branch>`. Open PRs with `gh pr create`.
- Copy is fixed where this plan quotes it (error messages, button labels); tests assert on it.

## Review Focus

1. **"None of the above" plus another condition**: selecting either one clears the other (D7). Pinned by Task 7.
2. **Back navigation**: Back never validates and never loses values, including on the Health and Membership steps. Pinned by Task 5.
3. **Refresh in the middle of the form** (step 3 or 4, or within 300 ms of typing): the user lands on the same step with every value back, including half-finished fields. Pinned by Tasks 6 and 8.
4. **Double submit** (double-click, or Enter while submitting): the API is called exactly once. Pinned by Task 10.
5. **Going back and changing data that another step's rule depends on**: the user must never get past Review with data that breaks a rule tied to another step (see "Data that depends on earlier steps"). Pinned by Tasks 5 and 10.

Also tested, though less likely to bite: Enter in a text field acts as Next and never submits early (Task 5), and a corrupted draft (invalid JSON in sessionStorage) is ignored (Task 6).

---

## Target file structure

```
.github/workflows/ci.yml
docs/CHALLENGE.md                      # original brief (moved from README.md)
assets/                                # untouched
src/
  main.tsx, App.tsx
  styles/global.css                    # @import "tailwindcss"; @theme tokens; base layer
  data/catalog.ts                      # typed access to assets JSON
  domain/age.ts, phone.ts, healthConditions.ts (+ .test.ts)
  api/registration.ts (+ .test.ts)     # mock submit
  components/form/TextField.tsx, SelectField.tsx, CheckboxField.tsx, FieldError.tsx, fieldStyles.ts
  components/ui/Button.tsx             # primary / secondary variants
  components/ErrorBoundary.tsx (+ .test.tsx)
  lib/reportError.ts                   # single hook point for error reporting
  features/onboarding/
    schema.ts (+ .test.ts)             # zod schemas, types, defaults
    steps.ts                           # step definitions
    useWizardNavigation.ts (+ .test.ts)
    OnboardingWizard.tsx (+ .test.tsx), Stepper.tsx
    steps/PersonalDetailsStep.tsx, EmergencyContactStep.tsx, HealthStep.tsx, MembershipStep.tsx, ReviewStep.tsx (+ tests)
    SuccessScreen.tsx
    draftStorage.ts (+ .test.ts), useDraftPersistence.ts (+ .test.tsx), RestoredNotice.tsx
  features/auth/LoginPage.tsx (+ .test.tsx)
  test/setup.ts, fixtures.ts, renderStep.tsx
```

---

## PR 1 — `chore/scaffold`

### Task 1: Project scaffold and tooling

**Files:**

- Move: `README.md` → `docs/CHALLENGE.md`
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `eslint.config.js`, `.prettierrc` (with `plugins: ["prettier-plugin-tailwindcss"]`), `.prettierignore`, `.gitattributes`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles/global.css`, `src/test/setup.ts`, `src/App.test.tsx`, `.github/workflows/ci.yml`, `README.md` (short placeholder: "How to run")

**Interfaces:**

- Produces: npm scripts `dev`, `build` (`tsc -b && vite build`), `preview`, `typecheck` (`tsc -b`), `lint` (`eslint .`), `format`, `format:check`, `test` (`vitest`), `test:run` (`vitest run`).

- [ ] **Step 1:** `git checkout -b chore/scaffold`. Run `npm create vite@latest` with the `react-ts` template in a scratch folder, then copy the generated files into the repo root (the root is not empty, so do not scaffold in place). `git mv README.md docs/CHALLENGE.md`.
- [ ] **Step 2:** Install the dependencies listed in the "Libraries" section.
- [ ] **Step 3:** Configure:
  - `tsconfig.app.json`: `"include": ["src", "assets"]`, `"resolveJsonModule": true`, `"strict": true`.
  - `vite.config.ts`: `plugins: [react(), tailwindcss()]` (from `@tailwindcss/vite`); `test: { environment: 'jsdom', setupFiles: './src/test/setup.ts' }`.
  - `src/styles/global.css`: `@import "tailwindcss";`, then an `@theme` block with the tokens `--color-brand`, `--color-brand-dark`, `--color-danger`, `--color-surface`, `--color-ink`, `--color-muted`, `--radius-card` and `--font-sans`; base styles for `body` in `@layer base`. Imported once in `src/main.tsx`.
  - `src/test/setup.ts`: imports `@testing-library/jest-dom/vitest`; runs RTL `cleanup()` and `sessionStorage.clear()` / `localStorage.clear()` in `afterEach`.
  - ESLint: add `jsx-a11y` recommended rules and `eslint-config-prettier`; ignore `dist`, `assets`, `coverage`.
  - `.prettierignore`: `assets`, `dist`, `coverage`, `package-lock.json`.
  - `.gitattributes`: `* text=auto eol=lf`.
- [ ] **Step 4:** Write `src/App.test.tsx`: `it('renders the sign-up heading')` checks `getByRole('heading', { level: 1, name: 'Join the gym' })`. Run `npm run test:run`: expected FAIL (template text).
- [ ] **Step 5:** Replace the template `App.tsx` with a `<main className="mx-auto max-w-xl px-4 py-8">` containing `<h1>Join the gym</h1>`. Delete the template's demo assets, `App.css` and `index.css`.
- [ ] **Step 6:** Add `ci.yml`: on `push` to `main` and on `pull_request`, Node 24, `npm ci` → `npm run lint` → `npm run typecheck` → `npm run test:run` → `npm run build`.
- [ ] **Step 7:** Verify that all of these pass locally: `npm run lint && npm run typecheck && npm run test:run && npm run build`.
- [ ] **Step 8:** Commit (config only, so no review): `chore: scaffold Vite React TS app with lint, test and CI`. Push and open PR 1.

---

## PR 2 — `feat/domain-validation`

### Task 2: Typed catalogue and domain helpers

**Files:**

- Create: `src/data/catalog.ts`, `src/domain/age.ts`, `src/domain/phone.ts`, `src/domain/name.ts`, `src/domain/healthConditions.ts`
- Test: `src/domain/age.test.ts`, `src/domain/phone.test.ts`, `src/domain/name.test.ts`, `src/domain/healthConditions.test.ts`

**Interfaces:**

- Produces (`src/data/catalog.ts`):
  - `interface MembershipTier { id: string; name: string; price: number; billingPeriod: 'month' | 'year'; features: string[]; accessHours: string; popular?: boolean }`
  - `interface HealthCondition { id: string; name: string; category: string; requiresMedicalClearance: boolean }`
  - `const MEMBERSHIP_TIERS: readonly MembershipTier[]`, `const HEALTH_CONDITIONS: readonly HealthCondition[]`, imported from `../../assets/*.json`
  - `const NONE_CONDITION_ID = 'none'`
  - `findTier(id: string): MembershipTier | undefined`
  - `formatPrice(tier: MembershipTier): string` returns `"$49.99 / month"` or `"$299.99 / year"`
- Produces (`src/domain/age.ts`): `const MIN_MEMBER_AGE = 16`, `const MAX_MEMBER_AGE = 120`, `getAge(dateOfBirth: string, today: Date): number | null`
- Produces (`src/domain/phone.ts`): `normalizeAuPhone(input: string): string`, `isValidAuPhone(input: string): boolean`, `isSamePhone(a: string, b: string): boolean`
- Produces (`src/domain/name.ts`): `isValidPersonName(input: string): boolean`. After trimming, the name must start with a letter, and every character must be a letter in any language (`\p{L}`), a combining accent (`\p{M}`, so Vietnamese typed as decomposed characters still passes), a space, an apostrophe (`'` or `’`), a hyphen or a full stop. Names made only of digits or symbols, or containing any digit or symbol, are rejected.
- Produces (`src/domain/healthConditions.ts`): `toggleCondition(selected: readonly string[], id: string, checked: boolean): string[]`, `needsMedicalClearance(selectedIds: readonly string[]): boolean`, `groupConditionsByCategory(): { category: string; label: string; conditions: HealthCondition[] }[]` (excludes `none`; categories in first-appearance order; labels such as `cardiovascular` → `"Heart and circulation"`; unknown categories are title-cased)

- [ ] **Step 1: Write failing tests**

```ts
// age.test.ts (local dates only, never new Date('YYYY-MM-DD'), which parses as UTC)
expect(getAge('2000-12-15', new Date(2026, 11, 15))).toBe(26) // birthday today
expect(getAge('2000-12-16', new Date(2026, 11, 15))).toBe(25)
expect(getAge('2008-02-29', new Date(2026, 1, 28))).toBe(17) // leap-day birthday
expect(getAge('2008-02-29', new Date(2026, 2, 1))).toBe(18)
expect(getAge('2026-02-30', new Date(2026, 11, 15))).toBeNull()
expect(getAge('', new Date())).toBeNull()

// phone.test.ts
expect(normalizeAuPhone('+61 412 345 678')).toBe('0412345678')
expect(normalizeAuPhone('(02) 9876-5432')).toBe('0298765432')
expect(isValidAuPhone('0412 345 678')).toBe(true)
expect(isValidAuPhone('0112345678')).toBe(false) // area code 1 is invalid
expect(isValidAuPhone('041234567')).toBe(false) // 9 digits
expect(isSamePhone('0412 345 678', '+61412345678')).toBe(true)

// name.test.ts
for (const ok of [
  'Jane',
  "O'Brien",
  'O’Brien',
  'Mary-Jane',
  'Nguyễn Văn An',
  'José',
  'J. R.',
  '  Jane  ',
])
  expect(isValidPersonName(ok)).toBe(true)
expect(isValidPersonName('Nguyễn'.normalize('NFD'))).toBe(true) // decomposed accents
for (const bad of ['', '   ', '123', '!!!', '---', "'Jane", 'Jane2', 'J@ne', 'Jane_Doe'])
  expect(isValidPersonName(bad)).toBe(false)

// healthConditions.test.ts
expect(toggleCondition(['asthma'], 'none', true)).toEqual(['none'])
expect(toggleCondition(['none'], 'asthma', true)).toEqual(['asthma'])
expect(toggleCondition(['asthma', 'arthritis'], 'asthma', false)).toEqual(['arthritis'])
expect(needsMedicalClearance(['asthma'])).toBe(false)
expect(needsMedicalClearance(['asthma', 'pregnancy'])).toBe(true)
expect(
  groupConditionsByCategory()
    .flatMap((g) => g.conditions)
    .some((c) => c.id === 'none'),
).toBe(false)
expect(formatPrice(findTier('premium')!)).toBe('$49.99 / month')
```

- [ ] **Step 2:** Run `npm run test:run -- src/domain`: expected FAIL (modules missing).
- [ ] **Step 3:** Implement. `getAge` splits `YYYY-MM-DD` by hand and rejects dates that do not round-trip through `new Date(y, m - 1, d)`. `normalizeAuPhone` strips `\s()-`, then turns a leading `+61` into `0`. `isValidAuPhone` tests the normalized value against `/^0[23478]\d{8}$/`. `isValidPersonName` tests the trimmed value against `/^\p{L}[\p{L}\p{M} '’.-]*$/u`.
- [ ] **Step 4:** Run `npm run test:run -- src/domain`: expected PASS.
- [ ] **Step 5:** Commit `feat: add membership catalogue and age, phone, name, health helpers`.

### Task 3: Registration schemas

**Files:**

- Create: `src/features/onboarding/schema.ts`, `src/test/fixtures.ts`
- Test: `src/features/onboarding/schema.test.ts`

**Interfaces:**

- Consumes: everything from Task 2.
- Produces:
  - `type StepId = 'personal' | 'emergency' | 'health' | 'membership' | 'review'`
  - `const RELATIONSHIPS = ['Parent', 'Partner', 'Sibling', 'Friend', 'Other'] as const`
  - `const registrationSchema` (all fields) and `getStepSchema(step: StepId): z.ZodType`
  - `type RegistrationFormValues = z.input<typeof registrationSchema>`, `type RegistrationData = z.output<typeof registrationSchema>`
  - `const EMPTY_REGISTRATION: RegistrationFormValues`
  - Field shape:
    `{ firstName, lastName, email, phone, dateOfBirth: string; emergencyContact: { name: string; relationship: '' | Relationship; phone: string }; healthConditionIds: string[]; medicalClearanceAcknowledged: boolean; healthNotes: string; membershipTierId: string; termsAccepted: boolean }`
  - `src/test/fixtures.ts`: `validRegistration: RegistrationFormValues` (`firstName: 'Jane'`, `lastName: 'Doe'`, `email: 'jane@example.com'`, `phone: '0412345678'`, DOB 30 years before today, `emergencyContact: { name: 'Sam Doe', relationship: 'Partner', phone: '0298765432' }`, `healthConditionIds: ['asthma']`, `membershipTierId: 'premium'`, `termsAccepted: true`).

Build schemas from **plain shapes plus separate refinement functions**, because zod 4 refuses to `.extend()` a refined object:
`personalShape`, `emergencyShape`, `healthShape`, `membershipShape`, `reviewShape`; `refineEmergencyPhone(v, ctx)` and `refineMedicalClearance(v, ctx)`.

- `getStepSchema('personal')` = `z.object(personalShape)`
- `getStepSchema('emergency')` = `z.object({ phone: z.string(), ...emergencyShape }).superRefine(refineEmergencyPhone)`
- `getStepSchema('health')` = `z.object(healthShape).superRefine(refineMedicalClearance)`
- `getStepSchema('membership')` = `z.object(membershipShape)`
- `getStepSchema('review')` = `registrationSchema` (all shapes, both refinements)

Exact error copy. Rules for one field are checked in table order, and only the first failing message is shown:

| Field                         | Rule                                                                                                | Message                                                                                  |
| ----------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| firstName / lastName          | empty after trim                                                                                    | `Enter your first name` / `Enter your last name`                                         |
| firstName / lastName          | more than 50 chars after trim                                                                       | `First name must be 50 characters or fewer` / `Last name must be 50 characters or fewer` |
| firstName / lastName          | `isValidPersonName`                                                                                 | `Use letters only. Spaces, hyphens, apostrophes and full stops are fine.`                |
| email                         | trimmed and lower-cased **before** the check (`z.string().trim().toLowerCase().pipe(z.email(…))`)   | `Enter a valid email address`                                                            |
| phone, emergencyContact.phone | `isValidAuPhone`, then `.transform(normalizeAuPhone)` so the submitted value is always `0XXXXXXXXX` | `Enter a valid Australian phone number`                                                  |
| dateOfBirth                   | `getAge` null, negative or > 120                                                                    | `Enter a valid date of birth`                                                            |
| dateOfBirth                   | age < 16                                                                                            | `You must be at least 16 to join`                                                        |
| emergencyContact.name         | empty after trim                                                                                    | `Enter your emergency contact's name`                                                    |
| emergencyContact.name         | more than 100 chars after trim                                                                      | `Name must be 100 characters or fewer`                                                   |
| emergencyContact.name         | `isValidPersonName`                                                                                 | `Use letters only. Spaces, hyphens, apostrophes and full stops are fine.`                |
| emergencyContact.relationship | one of `RELATIONSHIPS`                                                                              | `Choose a relationship`                                                                  |
| emergencyContact.phone        | `isSamePhone` with `phone`                                                                          | `Use a different number from your own`                                                   |
| healthConditionIds            | min 1                                                                                               | `Select at least one option, or "None of the above"`                                     |
| medicalClearanceAcknowledged  | required when `needsMedicalClearance`                                                               | `Please confirm you will provide a medical clearance`                                    |
| healthNotes                   | max 500                                                                                             | `Keep notes under 500 characters`                                                        |
| membershipTierId              | `findTier(id)` exists                                                                               | `Choose a membership`                                                                    |
| termsAccepted                 | `true`                                                                                              | `You must accept the terms to continue`                                                  |

- [ ] **Step 1: Write failing tests** in `schema.test.ts`:
  - `registrationSchema.safeParse(validRegistration).success === true`
  - a DOB exactly 16 years ago today passes; one day short gives `You must be at least 16 to join`; a future DOB gives `Enter a valid date of birth`
  - `emergencyContact.phone: '+61 412 345 678'` with `phone: '0412345678'` gives an issue at path `['emergencyContact', 'phone']`
  - health `['heart-disease']` with acknowledgement `false` gives an issue at `['medicalClearanceAcknowledged']`; `['asthma']` with `false` passes
  - `membershipTierId: 'gold'` gives `Choose a membership`
  - names: `firstName: '123'`, `'!!!'` and `'J@ne'` each give `Use letters only. Spaces, hyphens, apostrophes and full stops are fine.`; `''` gives `Enter your first name` (not the letters message); 51 letters gives `First name must be 50 characters or fewer`; `"Nguyễn"`, `"O'Brien"` and `'Mary-Jane'` pass; the same rules apply to `lastName` and `emergencyContact.name`
  - normalisation: parsing `{ ...validRegistration, firstName: '  Jane ', email: '  Jane@Example.COM ', phone: '+61 412 345 678', emergencyContact: { ...validRegistration.emergencyContact, phone: '(02) 9876-5432' } }` succeeds, and the output has `firstName: 'Jane'`, `email: 'jane@example.com'`, `phone: '0412345678'`, `emergencyContact.phone: '0298765432'`
  - **step isolation:** `getStepSchema('emergency').safeParse({ ...EMPTY_REGISTRATION, phone: '0412345678', emergencyContact: { name: 'Sam', relationship: 'Friend', phone: '0298765432' } }).success === true`, which proves step validation ignores later steps.
- [ ] **Step 2:** Run `npm run test:run -- schema`: expected FAIL.
- [ ] **Step 3:** Implement `schema.ts` and `fixtures.ts` as specified.
- [ ] **Step 4:** Run `npm run test:run`: expected PASS.
- [ ] **Step 5:** Run `/superpowers:requesting-code-review` (validation schemas count as UI logic); fix Critical and Important findings. Commit `feat: add registration validation schemas`. Push and open PR 2.

---

## PR 3 — `feat/wizard-shell`

### Task 4: Accessible form field components

**Files:**

- Create: `src/components/form/TextField.tsx`, `SelectField.tsx`, `CheckboxField.tsx`, `FieldError.tsx`, `fieldStyles.ts`, `src/components/ui/Button.tsx`, `src/test/renderStep.tsx`
- Test: `src/components/form/TextField.test.tsx`

**Interfaces:**

- Consumes: `RegistrationFormValues`, `getStepSchema`, `EMPTY_REGISTRATION`.
- Produces:
  - `TextField(props: { name: FieldPath<RegistrationFormValues>; label: string; type?: 'text' | 'email' | 'tel' | 'date'; autoComplete?: string; hint?: string; max?: string; textarea?: boolean; maxLength?: number })`
  - `SelectField(props: { name; label; options: readonly string[]; placeholder: string })`
  - `CheckboxField(props: { name; label: ReactNode })`
  - `FieldError({ id, message }: { id: string; message?: string })` renders nothing when there is no message
  - `fieldStyles.ts`: `inputClass(hasError: boolean): string` (built with `clsx`; red border and ring when `hasError`), `labelClass`, `hintClass` as string constants, shared by every field and the login form
  - `Button(props: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' })`, defaulting to `type="button"` so only an explicit `type="submit"` submits the form
  - All of them read `useFormContext<RegistrationFormValues>()`. The input id equals `name`; the error id is `${name}-error`; the hint id is `${name}-hint`.
  - `renderStep(ui: ReactElement, opts?: { step?: StepId; defaultValues?: Partial<RegistrationFormValues> })` renders a `FormProvider` with the step resolver and a submit button `Next`; returns RTL utils plus `user` (userEvent) and `onValid: Mock`.

- [ ] **Step 1: Write failing tests** for `TextField` using `renderStep` with `step: 'personal'`:
  - `getByLabelText('First name')` exists
  - after clicking `Next` with an empty value: the input has `aria-invalid="true"`, and `aria-describedby` contains `firstName-error`, whose text is `Enter your first name`
  - after typing a valid value and blurring: the error is gone
- [ ] **Step 2:** Run: expected FAIL. **Step 3:** Implement (RHF `mode: 'onTouched'`, `reValidateMode: 'onChange'` live in `renderStep` and the wizard). **Step 4:** Run: expected PASS.
- [ ] **Step 5:** Review (`/superpowers:requesting-code-review`), fix, commit `feat: add accessible form field components`.

### Task 5: Wizard navigation, stepper, and steps 1–2

**Files:**

- Create: `src/features/onboarding/useWizardNavigation.ts`, `steps.ts`, `Stepper.tsx`, `OnboardingWizard.tsx`, `steps/PersonalDetailsStep.tsx`, `steps/EmergencyContactStep.tsx`; placeholder components for health, membership and review that render only their heading
- Modify: `src/App.tsx` (render `<OnboardingWizard />` under the h1)
- Test: `useWizardNavigation.test.ts`, `OnboardingWizard.test.tsx`

**Interfaces:**

- Produces:
  - `useWizardNavigation(stepCount: number, initial?: { index: number; maxVisitedIndex: number }): { index: number; maxVisitedIndex: number; isFirst: boolean; isLast: boolean; next(): void; back(): void; goTo(i: number): void }`. `goTo` ignores `i > maxVisitedIndex`; `next` raises `maxVisitedIndex`.
  - `interface StepDefinition { id: StepId; title: string; Component: ComponentType; fields: readonly FieldPath<RegistrationFormValues>[] }`; `const STEPS: readonly StepDefinition[]` with titles `About you`, `Emergency contact`, `Your health`, `Choose a membership`, `Review and submit`.
  - `Stepper(props: { steps: readonly StepDefinition[]; index: number; maxVisitedIndex: number; onSelect(i: number): void })` renders an `<ol>`: the current item has `aria-current="step"`, visited items are buttons, and later items are plain text. In the wizard, `onSelect(i)` calls `goTo(i)` directly when `i < index`; when `i > index` it runs `handleSubmit(() => goTo(i))()` so the current step is validated first (D11).
  - `OnboardingWizard()` holds one `useForm<RegistrationFormValues>`. Its resolver reads the current step from a ref: `(values, ctx, opts) => zodResolver(getStepSchema(STEPS[indexRef.current].id))(values, ctx, opts)`. The `<form noValidate onSubmit={handleSubmit(onStepValid)}>` advances on non-final steps. `Back` is `type="button"` and does not validate. When the step changes (not on first mount), focus moves to the step `<h2 tabIndex={-1}>`.
  - Step 1 fields: First name and Last name (`maxLength={50}`, `autoComplete` `given-name` / `family-name`), Email (`type="email"`, `autoComplete="email"`), Phone (`type="tel"`, `autoComplete="tel"`, hint `e.g. 0412 345 678`), Date of birth (`type="date"`, `max` = today, `autoComplete="bday"`). Step 2: Name (`maxLength={100}`), Relationship (select), Phone (`type="tel"`). `maxLength` stops typing past the limit; the schema's length message still covers pasted or restored values.

- [ ] **Step 1: Write failing tests**
  - `useWizardNavigation`: `next()` x2 → index 2, `maxVisitedIndex` 2; `back()` → 1; `goTo(2)` → 2; `goTo(4)` → stays; `back()` at 0 → stays.
  - `OnboardingWizard.test.tsx`:
    - `it('stays on step 1 and focuses the first invalid field')`: click `Next` with empty fields → heading `About you` is still shown, `Enter your first name` is visible, `document.activeElement` is the First name input
    - `it('Enter in a field acts as Next')`: fill step 1 validly, press `{Enter}` in Email → heading `Emergency contact`, and the `h2` has focus
    - `it('Back keeps values and does not validate')`: go to step 2, type a name, click `Back` → step 1 values are intact, no error messages, then `Next` → the step 2 name is intact
    - `it('stepper only allows visited steps')`: on step 2, the `About you` stepper item is a button and `Your health` is not a button; the current item has `aria-current="step"`
    - `it('jumping forward in the stepper validates the current step')`: complete step 1, `Next`, click stepper `About you`, clear First name, click stepper `Emergency contact` → heading is still `About you` and `Enter your first name` is visible
- [ ] **Step 2:** Run: expected FAIL. **Step 3:** Implement. **Step 4:** Run `npm run test:run`: expected PASS.
- [ ] **Step 5:** `npm run lint && npm run typecheck`. Review, fix, commit `feat: add onboarding wizard with personal and emergency contact steps`. Push and open PR 3.

---

## PR 4 — `feat/draft-persistence`

### Task 6: Draft saved in sessionStorage (survives refresh)

This task comes straight after the wizard shell so that every step built later is saved automatically: `form.watch`
covers all fields, not only those of steps 1–2.

**Files:**

- Create: `src/features/onboarding/draftStorage.ts`, `useDraftPersistence.ts`, `RestoredNotice.tsx`
- Modify: `OnboardingWizard.tsx` (restore on mount, restored notice, `Start over` button)
- Test: `draftStorage.test.ts`, `useDraftPersistence.test.tsx`, add cases to `OnboardingWizard.test.tsx`

**Interfaces:**

- Consumes: `useWizardNavigation(stepCount, initial)` from Task 5 (the `initial` argument exists for this task), `EMPTY_REGISTRATION`.
- Produces:
  - `const DRAFT_KEY = 'onboarding-draft:v1'`; `interface Draft { version: 1; stepIndex: number; maxVisitedIndex: number; values: Omit<RegistrationFormValues, 'termsAccepted'> }`
  - `loadDraft(storage: Storage): Draft | null`: validates with a zod `draftSchema` (shape only, not the field rules, so a half-filled step still loads). On invalid JSON, wrong version, wrong shape or a `stepIndex` outside `0..STEPS.length - 1` it calls `storage.removeItem(DRAFT_KEY)` and returns `null`.
  - `saveDraft(storage: Storage, draft: Draft): void` (swallows `QuotaExceededError` and `SecurityError`, e.g. storage disabled), `clearDraft(storage: Storage): void`
  - `useDraftPersistence(form: UseFormReturn<RegistrationFormValues>, nav: { index: number; maxVisitedIndex: number }, enabled = true): { flush(): void }`. While `enabled` is false it neither saves nor flushes (Task 10 turns it off after a successful submit). Otherwise it saves:
    - on every value change, debounced 300 ms (`form.watch`);
    - immediately on step change;
    - immediately on `window` `pagehide` (refresh, close, navigation), so the last keystrokes typed inside the debounce window are not lost;
    - immediately on unmount.
      When `index === 0` and the values equal `EMPTY_REGISTRATION`, it calls `clearDraft` instead of saving, so an untouched form never triggers the restored notice.
  - `OnboardingWizard` reads the draft once, before `useForm`, using `useState(() => loadDraft(sessionStorage))`. Then `defaultValues = { ...EMPTY_REGISTRATION, ...draft.values }`, the navigation starts at `{ index: draft.stepIndex, maxVisitedIndex: draft.maxVisitedIndex }`, no errors are shown, and focus does not move on this first render.
  - `RestoredNotice({ onDismiss }: { onDismiss(): void })`: a `role="status"` banner `We've restored your progress from earlier in this tab.` with a `Dismiss` button; shown only when a draft was loaded.
  - `Start over` (`type="button"`, always shown in the wizard header) asks `window.confirm('Clear everything you have entered and start again?')`; if confirmed it clears the draft, resets the form to `EMPTY_REGISTRATION`, goes to step 0 and hides the notice.

- [ ] **Step 1: Write failing tests**
  - round trip: `saveDraft` then `loadDraft` returns equal data, and the stored JSON has no `termsAccepted`
  - **corrupted-draft pin:** `sessionStorage.setItem(DRAFT_KEY, '{not json')` → `loadDraft` returns `null` and the key is removed; `{ version: 2, ... }` and `stepIndex: 99` also return `null`; rendering `OnboardingWizard` with corrupted storage shows `About you` without crashing
  - `saveDraft` with a storage whose `setItem` throws `QuotaExceededError` does not throw
  - **refresh pin (wizard):** fill step 1, `Next`, type `Sam` into the emergency contact Name (step 2 not finished), unmount, render again → heading `Emergency contact`, Name has value `Sam`, the `We've restored your progress…` status is visible, no error messages are shown, and `Back` shows the step 1 values
  - **last-keystroke pin:** type `Sa` into a field, dispatch `new Event('pagehide')` on `window` straight away (without waiting 300 ms) → the stored draft contains `Sa`
  - `Start over` with `confirm` stubbed to `true` → step 1 with empty fields, no notice, and `sessionStorage.getItem(DRAFT_KEY)` is `null`; with `confirm` stubbed to `false` nothing changes
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Review, fix, commit `feat: persist onboarding draft in session storage`. Push and open PR 4.

---

## PR 5 — `feat/health-step`

### Task 7: Health step

**Files:**

- Create: `src/features/onboarding/steps/HealthStep.tsx`
- Modify: `steps.ts` (replace the placeholder)
- Test: `steps/HealthStep.test.tsx` (via `renderStep` with `step: 'health'`)

**Interfaces:**

- Consumes: `groupConditionsByCategory`, `toggleCondition`, `needsMedicalClearance`, `NONE_CONDITION_ID`, `HEALTH_CONDITIONS`.
- Produces: `HealthStep()`. It renders a `<fieldset>` with legend `Do any of these apply to you?`, one nested fieldset per category, then a separate `None of the above` checkbox. Selection is controlled through `useController({ name: 'healthConditionIds' })` + `toggleCondition`. When the new selection no longer needs clearance, it calls `setValue('medicalClearanceAcknowledged', false)`. When it does need clearance, a `role="note"` panel appears: `Some of the conditions you selected need a medical clearance from your doctor before you start training.` Below the panel sits `CheckboxField` `medicalClearanceAcknowledged` labelled `I will provide a medical clearance before my first session`. Optional `healthNotes` textarea (`Anything else we should know? (optional)`) with a live counter `n / 500`.

- [ ] **Step 1: Write failing tests**
  - checking `Asthma` then `None of the above` → only `None of the above` is checked; then checking `Arthritis` → `None of the above` is unchecked
  - the clearance note and checkbox are absent for `Asthma`, present after checking `Pregnancy`, and absent again after unchecking it
  - `Next` with nothing selected shows `Select at least one option, or "None of the above"`
  - `Next` with `Heart Disease` and no acknowledgement shows `Please confirm you will provide a medical clearance`; after ticking it, `onValid` is called
  - **Back-navigation pin:** in `OnboardingWizard.test.tsx`, select `Asthma`, `Next`, then `Back` → `Asthma` is still checked
- [ ] **Step 2:** Run: FAIL. **Step 3:** Implement. **Step 4:** Run: PASS.
- [ ] **Step 5:** Review, fix, commit `feat: add health conditions step`. Push and open PR 5.

---

## PR 6 — `feat/membership-step`

### Task 8: Membership step

**Files:**

- Create: `steps/MembershipStep.tsx`
- Modify: `steps.ts`
- Test: `steps/MembershipStep.test.tsx`

**Interfaces:**

- Consumes: `MEMBERSHIP_TIERS`, `findTier`, `formatPrice`.
- Produces: `MembershipStep()`. A billing toggle (radio group `Billing`: `Monthly` / `Annual`, local state whose initial value is the selected tier's period or `month`). Below it, a radio group `Membership` with one card per tier in that period, showing name, `formatPrice`, `accessHours`, the features list, and a `Most popular` badge when `popular`. Switching the period clears `membershipTierId` if the selected tier belongs to the other period.

- [ ] **Step 1: Write failing tests**
  - by default 3 radio options (`Basic Membership`, `Premium Membership`, `Elite Membership`); after choosing `Annual` there are 2
  - the `Premium Membership` card contains `Most popular` and `$49.99 / month`
  - select `Premium Membership`, switch to `Annual` → no tier is selected; `Next` shows `Choose a membership`
  - select `Basic Annual` → `Next` calls `onValid`
  - **refresh pin for steps 3–4** (in `OnboardingWizard.test.tsx`): reach Health, tick `Asthma`, `Next`, select `Premium Membership`, unmount, render again → heading `Choose a membership` with `Premium Membership` checked and the billing toggle on `Monthly`; `Back` → `Asthma` still checked
- [ ] **Step 2:** FAIL. **Step 3:** Implement (native `<input type="radio" className="peer sr-only">` inside a `<label>` card styled with `peer-checked:` and `peer-focus-visible:` variants, so keyboard arrow keys still work). **Step 4:** PASS.
- [ ] **Step 5:** Review, fix, commit `feat: add membership selection step`. Push and open PR 6.

---

## PR 7 — `feat/review-submit`

### Task 9: Mock registration API

**Files:**

- Create: `src/api/registration.ts`
- Test: `src/api/registration.test.ts`

**Interfaces:**

- Produces: `interface RegistrationResult { referenceId: string; requiresMedicalClearance: boolean }`, `class RegistrationError extends Error`, `submitRegistration(data: RegistrationData): Promise<RegistrationResult>`. Random delay of 800–1500 ms. Throws `RegistrationError('We couldn't complete your registration. Please try again.')` when the email ends with `@fail.test`. `referenceId` matches `/^FP-[A-Z0-9]{8}$/`.

- [ ] **Step 1: Write failing tests** with `vi.useFakeTimers()`: resolves with a matching `referenceId`; `requiresMedicalClearance` is true for `['pregnancy']`; rejects with `RegistrationError` for `x@fail.test`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: add mock registration API` (no UI, so no review needed; it is reviewed together with Task 10 before the PR).

### Task 10: Review step, submit, success and error states

**Files:**

- Create: `steps/ReviewStep.tsx`, `SuccessScreen.tsx`
- Modify: `OnboardingWizard.tsx`, `steps.ts`
- Test: `steps/ReviewStep.test.tsx`, add cases to `OnboardingWizard.test.tsx`

**Interfaces:**

- Consumes: `submitRegistration`, `RegistrationError`, `registrationSchema`, `clearDraft`, `useDraftPersistence` (its `enabled` argument).
- Produces:
  - `ReviewStep({ onEdit }: { onEdit(step: StepId): void })` renders one `<section>` per earlier step: a heading, a `<dl>` of values (tier shown as name plus price; conditions as names; DOB formatted `en-AU`), and a button `Edit <step title>`. Ends with `CheckboxField` `termsAccepted`, labelled `I agree to the membership terms and conditions`.
  - `SuccessScreen({ result, firstName }: { result: RegistrationResult; firstName: string })` shows the heading `Welcome, {firstName}!`, the reference number, and (if `requiresMedicalClearance`) the clearance reminder.
  - On the last step the wizard's `onStepValid` awaits `submitRegistration(data)`. The submit button is labelled `Submit registration`, and while `formState.isSubmitting` it is disabled and labelled `Submitting…`. On `RegistrationError` a `role="alert"` banner shows the message, and both the form and the draft are kept for a retry. On success the wizard calls `clearDraft(sessionStorage)`, passes `enabled: false` to `useDraftPersistence` (so the `pagehide`/unmount flush cannot write the data back), and renders `SuccessScreen`.
  - If the final validation fails on fields of an earlier step (`onInvalid`), the wizard navigates to the first step whose `fields` contain an error.

- [ ] **Step 1: Write failing tests** (`vi.mock('../../api/registration')`)
  - review shows `Premium Membership` and `$49.99 / month` from `validRegistration`; `Edit Your health` calls `onEdit('health')`
  - submit without terms shows `You must accept the terms to continue`, and the API is not called
  - **double-submit pin:** with the API returning a pending promise, double-click `Submit registration` and press `{Enter}` → `submitRegistration` was called exactly once, and the button is disabled and shows `Submitting…`
  - API rejects → alert text `We couldn't complete your registration. Please try again.`; the review values are still shown; a second submit retries
  - API resolves `{ referenceId: 'FP-ABCD1234', requiresMedicalClearance: false }` → heading `Welcome, Jane!` and `FP-ABCD1234`
  - after a successful submit, dispatch `pagehide` and unmount → `sessionStorage.getItem(DRAFT_KEY)` is `null`; rendering again shows `About you` with empty fields and no restored notice
  - **cross-step pin (case 1):** fill every step from `validRegistration`, on Review click `Edit About you`, change Phone to `0298 765 432` (the emergency number), click stepper `Review and submit`, tick terms, `Submit registration` → heading `Emergency contact` with `Use a different number from your own`, and `submitRegistration` was not called
  - **cross-step pin (case 2):** on Review click `Edit Your health`, tick `Heart Disease`, click stepper `Review and submit` → heading stays `Your health` with `Please confirm you will provide a medical clearance`
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** Run the full suite: PASS.
- [ ] **Step 5:** Review (covers Tasks 9 and 10), fix, commit `feat: add review step and registration submit`.

### Task 11: Error boundary

**Files:**

- Create: `src/components/ErrorBoundary.tsx`, `src/lib/reportError.ts`
- Modify: `src/App.tsx` (wrap the wizard)
- Test: `src/components/ErrorBoundary.test.tsx`

**Interfaces:**

- Produces:
  - `reportError(error: unknown, context?: Record<string, unknown>): void` logs with `console.error`. It is the one place to plug in a real reporting service (e.g. Sentry) later, and must never be passed form values (health data).
  - `class ErrorBoundary extends Component<{ children: ReactNode; onReset?(): void }, { error: Error | null }>`: `componentDidCatch` calls `reportError(error, { componentStack })`. The fallback is a `role="alert"` panel with heading `Something went wrong` and text `Sorry, something went wrong on our side. You can start again.`, plus a `Start over` button that calls `onReset` and clears the error so the children render again.
  - `App` wraps the wizard in `<ErrorBoundary onReset={() => clearDraft(sessionStorage)}>`, so a draft that keeps crashing the page cannot trap the user in a loop.

- [ ] **Step 1: Write failing tests** (silence `console.error` with `vi.spyOn`)
  - a child that throws on render → `Something went wrong` is shown and `reportError` was called once
  - click `Start over` → `onReset` was called and the child renders again (the test child throws only on its first render)
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** Full suite: PASS.
- [ ] **Step 5:** Review, fix, commit `feat: add error boundary with reset`. Push and open PR 7.

---

## PR 8 — `docs/readme`

### Task 12: README

**Files:** Modify `README.md`

- [ ] **Step 1:** Write the README with these sections, in this order:
  1. **How to run:** Node 24, `npm ci`, `npm run dev`, `npm run test:run`, `npm run lint`, `npm run build`. How to trigger the mock behaviours: an email ending in `@fail.test` makes submit fail; the `error` password makes login fail (after PR 9).
  2. **How this solution answers the brief:** one heading per Requirements question, quoted word for word, each answered in 2–4 sentences with links to the code:
     - _What information needs to be collected?_ (the field table and why each field is needed)
     - _How should the form be broken into steps?_ (D1)
     - _How will you manage state across steps?_ (D2, D8)
     - _How will you validate user input?_ (zod per step, D11, D12, the data that depends on earlier steps)
     - _How should users navigate between steps?_ (Next/Back/Enter, stepper, focus handling)
     - _What happens when the form is submitted?_ (final validation, mock API, double-submit guard, error and retry, success screen, draft cleared)
  3. **Architecture:** file layout, the step-scoped resolver trick, and why domain helpers live outside React.
  4. **Decisions and trade-offs:** the D1–D13 table.
  5. **Accessibility:** labels, error announcement, focus management, keyboard-only flow.
  6. **Production considerations:** the server must validate again (share the zod schema with the backend); health data only over HTTPS and never in logs or analytics (see `reportError`); error boundary and where error reporting plugs in; API base URL from `import.meta.env`; analytics on step drop-off (step index only, no field values); privacy reason for sessionStorage.
  7. **What I left out and next steps:** URL-based steps, a real API, i18n, Playwright e2e tests, a "Back to review" shortcut after Edit, a guardian flow for under-18s.
- [ ] **Step 2:** Commit `docs: document approach, decisions and trade-offs` (docs only, so no review). Push and open PR 8.

---

## PR 9 — `feat/auth-gate`

### Task 13: Mock login, pre-fill, logout

**Files:**

- Create: `src/features/auth/LoginPage.tsx`
- Modify: `src/App.tsx`, `OnboardingWizard.tsx` (accept `prefill`)
- Test: `LoginPage.test.tsx`, `src/App.test.tsx`

**Interfaces:**

- Consumes: `login`, `getCurrentUser`, `logout`, `User` from `assets/auth.ts`; `clearDraft`.
- Produces:
  - `LoginPage({ onLogin }: { onLogin(user: User): void })`: its own small RHF + zod form (`Email`, `Password`, both required, copy `Enter your email` / `Enter your password`). On success it stores the token in `localStorage['auth_token']` (the key `getCurrentUser` reads) and calls `onLogin`. On failure it shows `role="alert"` with the error message. The button reads `Signing in…` and is disabled while pending.
  - `OnboardingWizard({ prefill }: { prefill?: Pick<RegistrationFormValues, 'firstName' | 'lastName' | 'email'> })`: applied only when there is no draft. The name is split on the first space (`'Jane Doe'` → `Jane` / `Doe`).
  - `App` holds `user` in state, initialised from `getCurrentUser()`; it shows `LoginPage` when `null`, otherwise the wizard plus a `Log out` button (calls `logout()`, removes `auth_token`, `clearDraft(sessionStorage)`, sets `user` to `null`).

- [ ] **Step 1: Write failing tests** (`vi.mock` the auth module so tests skip the 0.5–2 s delay)
  - empty submit shows both required messages and does not call `login`
  - `login` rejects `Invalid credentials` → alert shows `Invalid credentials`
  - success → `localStorage.getItem('auth_token')` is set and `onLogin` is called with the user
  - App: with no token → the `Sign in` heading; with a seeded token for `Jane Doe` / `jane@example.com` → the wizard with First name `Jane` and Email `jane@example.com`; `Log out` → back to sign-in and the draft cleared
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** Full suite plus `npm run lint && npm run typecheck && npm run build`: PASS.
- [ ] **Step 5:** Review, fix, commit `feat: gate onboarding behind mock login and prefill account details`. Update the README "How to run" section (the `error` password). Push and open PR 9.

---

## Final check (after the last merged PR)

- [ ] `npm ci && npm run lint && npm run typecheck && npm run test:run && npm run build`: all green; CI is green on `main`.
- [ ] Manual pass in the browser at 375 px and desktop width: keyboard-only run through all steps, press F5 on step 4 and check everything comes back, screen-reader labels spot-checked, and the error copy matches the table in Task 3.
- [ ] Make the repo public for submission: `gh repo edit toanle-fp/health-onboarding-form --visibility public --accept-visibility-change-consequences`.
