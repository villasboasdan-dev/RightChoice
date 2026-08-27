<!--
Sync Impact Report:
- Version change: [CONSTITUTION_VERSION] -> 1.1.0
- List of modified principles:
  - [PRINCIPLE_1_NAME] -> I. Low Cognitive Load & Mobile-First UX
  - [PRINCIPLE_2_NAME] -> II. Standardized Mobile PWA Layout
  - [PRINCIPLE_3_NAME] -> III. Tactile 3D Micro-interactions
  - [PRINCIPLE_4_NAME] -> IV. State Locking & Double-Action Protection
  - [PRINCIPLE_5_NAME] -> V. Conditional Media Rendering & Accessibility
- Added sections:
  - Tech Stack & Interface Constraints
  - Compliance & Interface Quality Gates
- Removed sections:
  - None
- Follow-up TODOs:
  - None (All placeholders successfully resolved)
-->

# RightChoice Constitution

## Core Principles

### I. Low Cognitive Load & Mobile-First UX
The user interface MUST prioritize a mobile-first PWA design that minimizes cognitive load during high-repetition practice. Backgrounds MUST remain neutral (e.g., `bg-gray-50`), with vibrant high-contrast colors (green and red) reserved exclusively for correct/incorrect feedback states. Typography MUST prioritize clean, readable geometric fonts.

### II. Standardized Mobile PWA Layout
The simulator layout MUST feature a header with a close button (`✕`), progress indicator, and timer. Below the header, a horizontal progress bar (`rounded-full`) MUST show advancement. The main body MUST use a vertical flexbox to organize the question text and stack the five multiple-choice options.

### III. Tactile 3D Micro-interactions
Selection buttons MUST simulate physical depth (3D effect) using Tailwind thick bottom borders (e.g., `border-b-[6px]`). On tap, the buttons MUST visually sink (`active:translate-y-1 active:border-b-[2px]`) to provide immediate haptic/tactile feedback.

### IV. State Locking & Double-Action Protection
After the user clicks an option, the UI MUST immediately disable and lock all alternative buttons. This prevents double-clicks and concurrent state updates, changing the option colors (neutral to green/red) without triggering duplicate events or requests.

### V. Conditional Media Rendering & Accessibility
The layout MUST conditionally render media and texts when flags such as `possui_imagem` or `texto_apoio_id` are true. All user-interactive states, tactile transitions, and state locking behaviors MUST be validated via Jest and React Testing Library.

## Tech Stack & Interface Constraints
The interface is built using Next.js (Pages router) with React and TypeScript, styled with TailwindCSS, and tested via Jest and React Testing Library using SWC. No arbitrary style overrides or unapproved libraries are allowed.

## Compliance & Interface Quality Gates
All interface modifications must undergo automated testing and mobile viewport validation. Tactical states, button depth, and double-click protections must be covered by unit/integration tests before merging.

## Governance
All PRs and design reviews must verify compliance with mobile-first usability and state locking. Complexity must be fully justified. Developers should reference specs in `specs/` and `specs_frontend/` for UI conventions.

**Version**: 1.1.0 | **Ratified**: 2026-08-20 | **Last Amended**: 2026-08-20
