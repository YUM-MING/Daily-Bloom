# Daily Bloom - Planner for MBTI "J"

## Overview
A modern, minimalist daily planner web application designed for MBTI "J" types who value structure and planning. The app features schedule management, social interaction (friend comments/Blooms), and monthly goal tracking. It adheres to a clean White/Black/Pink color scheme and supports Dark Mode and English/Korean localization.

## Project Structure & Architecture
- **Framework:** Vanilla JavaScript with Web Components.
- **Styling:** CSS Variables, Flexbox/Grid, Modern CSS (Oklch/HSL).
- **Backend:** Firebase Auth (Google) & Firestore (Real-time sync).
- **Data Model:**
  - `users`: Profiles, nickname, photo, bloom (friend) list.
  - `tasks`: Daily tasks with support for `#d` (duration) and `#w` (weekly) tags.
  - `goals`: Monthly goals with completion status.
  - `comments`: Real-time "Bloom" interactions between friends.
  - `notifications`: Tag and comment alerts with direct navigation.

## Features
- [x] **Core Layout**: Responsive White/Black/Pink theme with Dark Mode support.
- [x] **Localization**: Full English and Korean translation toggle.
- [x] **Smart Task Entry**:
  - `#d{n}`: Multi-day events with connected visual bars.
  - `#w{n}`: Weekly repeating tasks.
  - `@name`: Friend tagging with shared visibility.
- [x] **Advanced Search**: Fuzzy search across all tasks with auto-navigation to the selected date and month.
- [x] **Quick Navigation**: Grid-based year/month jump picker and one-click home return via logo.
- [x] **Social (Bloom)**:
  - Friend search by email and mutual "Blooming".
  - Real-time "Bloom" (comment) section with inline edit/delete.
  - **Nested Replies**: Support for threaded conversations with visual indentation.
  - **Threaded Notifications**: Automatic alerts for all participants in a comment thread (original commenter + previous repliers).
  - Visiting friends' calendars with distinct UI (color banners, read-only mode).
- [x] **Holiday & Weekend Highlighting**:
  - Highlights Korean national holidays (2025-2026) with labels and red color.
  - Sundays are colored red, and Saturdays are colored blue for better visibility.
- [x] **Goal Tracking**: Monthly goal management with deletion and completion features.

## Technical Details
- **Nested Replies:** Implemented using a `parentId` field in the `comments` collection, allowing one level of threading for clear communication.
- **Threaded Notifications:** When a reply is added, the system queries for the `parentId` owner and all existing replies with the same `parentId` to notify all involved parties (excluding the current actor).
- **Fuzzy Search:** Implemented a scoring algorithm based on character order and string proximity.
- **Visual Continuity:** CSS trickery with negative margins and group ordering to ensure multi-day task bars appear seamless across the calendar grid.
- **Real-time UI:** Leveraged `onSnapshot` from Firestore for zero-refresh updates on tasks, comments, and notifications.

## Performance & UX Optimization
- **Flicker Prevention**: Inline script in `index.html` checks `localStorage` for login status to hide the landing page and show the loader immediately during boot.
- **Parallel Data Loading**: Authentication flow parallelizes user profile fetching and data collection (tasks, goals, blooms) to minimize time-to-interactive.
- **Batch Data Fetching**: Optimized `loadBlooms` to use `Promise.all` for parallel fetching of friend profiles, reducing linear delays.
- **Instant App Transition**: UI switches to the main application view as soon as the core user profile is available, with secondary data loading in the background.

## Current Plan: Global Expansion & SEO (2026-01-20)
- [ ] **SEO Overhaul**:
    - Update `index.html` meta tags to be bilingual or English-friendly.
    - Expand keywords to include global search terms (Planner, Schedule, MBTI J, etc.).
    - Enhance Open Graph and Twitter Card descriptions.
- [x] **Internationalization (i18n) Fixes**:
    - **Help Modal**: Move hardcoded Korean text to the `TRANSLATIONS` object.
    - **Alerts/Dialogs**: Replace hardcoded alert strings in `main.js` with dynamic translations.
    - **UI Consistency**: Ensure all buttons and placeholders update immediately upon language toggle.
    - **Notifications**: Implemented dynamic translation for new notifications (Tag, Bloom, Comment) using `messageKey` storage.
- [x] **AdSense Policy Compliance**:
    - **Legal Pages**: Created `privacy.html` and `terms.html` to meet strict policy requirements.
    - **Sitemap & Robots**: Updated `sitemap.xml` and `robots.txt` to ensure crawlers can find the new legal pages.
    - **Verification**: Added `google-adsense-account` meta tag to `index.html`.
    - **Accessibility**: Added `<noscript>` content with links to legal pages for better crawler visibility.
    - **Delayed Script Loading**: AdSense script now loads dynamically only after the main app content or enhanced login content is visible. This prevents ads from appearing on the "Loading..." screen.
    - **Enhanced Login Content**: Added a detailed "About Daily Bloom" section to the login page with feature descriptions in English and Korean to satisfy "publisher content" requirements.
    - **Empty State Improvements**: Added descriptive and encouraging text to empty task and goal lists to maintain content value.
- [x] **Feature Fixes**:
    - **Help Button**: The ♥ button in the daily panel re-opens the Help modal.
    - **UI Strings**: All in-app labels/alerts come from the `TRANSLATIONS` table (no hardcoded Korean/English left in components).

## Maintenance Pass (2026-12-18)
- Repo hygiene: `node_modules`, `.firebase`, `.idx` untracked; removed `temp_sdk_config.json` and the unused `login.js` / `AppLogin` component.
- Firestore rules: recipients can now delete notifications (the ✕ button used to fail silently); comment/goal creates must carry the caller's uid.
- Dates use local time (`toDateStr`) instead of `toISOString()`, which selected "yesterday" before 09:00 KST.
- Shadow DOM click-outside checks use `composedPath()` (search box, notification dropdown, year/month picker no longer close on inside clicks).
- iOS Safari: guarded `window.Notification` access (My Page used to throw).
- System notifications fire only for newly added documents (no re-notify on mark-read/delete) and fall back to the service worker on Android.
- User-generated text (tasks, comments, nicknames, goals) is HTML-escaped before rendering.
- Profile photos are resized to 256px before being stored inline in the user document.
- Removed the duplicate `renderApp` listener (every state change rendered each component twice) and the leaking document click listeners in the header.
- Korean public holidays extended through 2027, including 노동절·제헌절 (public holidays since 2026-05-11, 대통령령 제36290호). Cross-checked against 2027 holiday calendars on 2026-12-18.

## Growth Pass (2026-12-18)
- **PWA icons**: PNG icons (192/512/maskable 512/apple-touch 180) generated from `assets/logo.svg`; manifest lists them so Chrome's install prompt and Android home-screen icons work.
- **Share card**: "📸 오늘 기록 카드 저장" in the daily panel renders the day's (non-private) tasks to a 1080x1920 PNG via Canvas and uses the Web Share API on mobile (download fallback on desktop).
- **Push notifications (FCM)**: client registers an FCM token (`users/{uid}.fcmTokens`) once notification permission is granted; `functions/index.js` sends a web push for every new `notifications/*` document; `service-worker.js` displays it and `/?date=` deep-links back into the app.

### Push setup checklist (completed 2026-12-18: Blaze on, VAPID key set, function deployed to asia-northeast3 on Node 22)
1. Firebase Console → 프로젝트 설정 → 사용량 및 결제 → **Blaze 요금제**로 업그레이드 (Cloud Functions 배포에 필요, 소규모 사용은 사실상 무료).
2. Firebase Console → 프로젝트 설정 → **클라우드 메시징** → 웹 푸시 인증서 → "키 쌍 생성" → 공개 키를 `firebase-config.js`의 `VAPID_KEY`에 붙여넣기.
3. `cd functions && npm install`, then `firebase deploy --only functions` (first deploy enables Cloud Build/Artifact Registry APIs automatically).
4. `firebase deploy --only hosting` so the new `firebase-config.js` ships.
5. Test: My Page → "🔔 푸시 알림 받기" on a phone, then have a friend tag you; close the app and check the system notification.


## Holiday auto-check (2026-12-18)
- `.github/workflows/holiday-check.yml` runs `scripts/check-holidays.js` on the 1st of every other month (and on demand via "Run workflow").
- Compares `HOLIDAYS` in main.js with Nager.Date (or 공공데이터포털 특일정보 when the `HOLIDAY_API_KEY` secret is set) for this year + 2 years ahead.
- Differences open/update a GitHub Issue labelled `holiday-check`; nothing is changed automatically. Fix the table, then `firebase deploy --only hosting`.

## SEO finishing pass (2026-12-18)
- `assets/og-image.png` (1200x630) for link previews; og:image width/height/alt, og:site_name, og:locale ko_KR (+ en_US alternate). Regenerate from `/tmp/og/og.html`-style HTML via Playwright if the brand changes.
- `<html lang="ko">` default (landing script still switches to en when the user picks English).
- `404.html` branded not-found page (Firebase Hosting serves it automatically).
- GA4 + Clarity are injected after `load` + `requestIdleCallback` instead of blocking in `<head>`; dataLayer/gtag queue is still set up synchronously so no events are lost.
- Google Fonts CSS is preloaded and swapped to a stylesheet on load (non-blocking); unused Noto Sans KR / Pretendard families removed from the font URLs.
- Contrast: new `--primary-text` (#c2185b) and `--primary-heading` (#e0457b) CSS vars for pink text on light backgrounds; landing/CTA/back buttons use `--on-primary` (#333) like the app buttons. Dark theme maps both vars to #f48fb1.
- Lighthouse (mobile, live) after pass: SEO 100, accessibility 92, best-practices 79, performance 61. Remaining perf cost is third-party (AdSense + analytics) and best-practices hits are AdSense cookies/console warnings — intentionally untouched while the AdSense review is pending.
