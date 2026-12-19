export interface EngineeringCase {
  num: string;
  title: string;
  challenge: string;
  solution: string;
}

export const engineeringCases: Record<string, EngineeringCase[]> = {
  "workshift-mobile": [
    {
      num: "01",
      title: "Silent Session Auto-Healing",
      challenge: "Background session expiry kicked users back to login mid-shift.",
      solution:
        "Implemented a resilient request interceptor in lib/api.ts that silently re-authenticates expiring sessions and retries requests transparently.",
    },
    {
      num: "02",
      title: "Haversine Geofence Validation",
      challenge: "Ensuring shift punches only happen within authorized company premises.",
      solution:
        "Integrated client-side GPS distance calculation against branch lat/long bounds with configurable tolerance radii.",
    },
    {
      num: "03",
      title: "Airy 2-Column Shift History",
      challenge: "Dense 4-column punch tables caused timestamp wrapping on narrow phones.",
      solution:
        "Restructured into spacious hh:mm A cards with contextual break badges, expandable GPS trays, and infinite-scroll FlatList pagination.",
    },
    {
      num: "04",
      title: "Automated CI/CD Releases",
      challenge: "Manual Android APK compilation was slow and error-prone.",
      solution:
        "Built a GitHub Actions pipeline that automatically compiles signed release APKs and packages versioned artifacts on commit.",
    },
  ],
  "usintellix-patient-portal": [
    {
      num: "01",
      title: "Cutting Android APK Size to ~16 MB",
      challenge:
        "Default builds bundled x86/x86_64 emulator ABIs (~45+ MB) and uncompressed .so libraries.",
      solution:
        "Restricted reactNativeArchitectures to ARM ABIs and enabled expo.useLegacyPackaging=true in android/gradle.properties, avoiding AGP 8 manifest merger conflicts while keeping Hermes and New Architecture.",
    },
    {
      num: "02",
      title: "Zero-Bloat Web Preview via esbuild",
      challenge:
        "Webpack dev-server socket bugs and polyfill errors slowed down browser QA.",
      solution:
        "Built dev-server.js using esbuild + Node HTTP with targeted platform shims (ReactNativeWebShim, LocalAuthWebShim, SecureStoreWebShim) for instant 390 × 844 rebuilds.",
    },
    {
      num: "03",
      title: "Cross-Platform SVG Icon Parity",
      challenge:
        "react-native-svg primitives required native-to-DOM mapping in react-native-web.",
      solution:
        "Implemented SvgWebShim.js mapping Svg, Path, Rect, Circle, Line, Polyline, and G to standard browser <svg> elements for 100% visual parity.",
    },
    {
      num: "04",
      title: "Notch & Edge-to-Edge Inset Handling",
      challenge:
        "edgeToEdgeEnabled=true in Android Gradle caused top headers and modals to overlap camera cutouts.",
      solution:
        "Applied consistent StatusBar.currentHeight top inset handling across screens and modal containers for clean headers on notched devices.",
    },
  ],
  "better-rosales": [
    {
      num: "01",
      title: "Lossless Trilingual (EN / FIL / ILO) Translation",
      challenge:
        "Sections without data-i18n attributes or with multi-line HTML whitespace stayed in English when switching languages.",
      solution:
        "Built a WeakMap-backed phraseTranslations engine paired with a MutationObserver that normalizes whitespace and restores original English text nodes losslessly.",
    },
    {
      num: "02",
      title: "Cross-Page Highlight-to-Report Handoff",
      challenge:
        "Citizens needed a frictionless way to flag inaccurate municipal info from any page.",
      solution:
        "Built a viewport-clamped selection popover that infers the nearest semantic section and hands off { type, section, quote, url } to #feedback-form via sessionStorage + URL query fallback.",
    },
    {
      num: "03",
      title: "Service Worker Cache + cleanUrls Routing",
      challenge:
        "Vercel cleanUrls rejected /contact/index.html while sw.js (v10) served stale cached redirects.",
      solution:
        "Updated HTTP/HTTPS routing to contact/, added /(.*)/index.html rewrites in vercel.json, and bumped sw.js CACHE_VERSION to atomically purge stale precaches.",
    },
    {
      num: "04",
      title: "Defense-in-Depth Static Security",
      challenge:
        "Rendering JSON ordinances, resolutions, and feedback summaries via innerHTML risked DOM XSS.",
      solution:
        "Refactored dynamic renderers to use document.createElement + textContent and enforced matching CSP, X-Frame-Options, and nosniff headers.",
    },
  ],
  worksync: [
    {
      num: "01",
      title: "Atomic Shift State Machine",
      challenge:
        "Out-of-order punches, double clock-ins, or clocking out while on active break risked corrupted timesheets.",
      solution:
        "Built a deterministic state machine in api/attendance_shift.php using ACID MySQL transactions that automatically concludes open breaks when checking out.",
    },
    {
      num: "02",
      title: "Zero-Cost Server-Side Haversine Geofencing",
      challenge:
        "External geocoding APIs added latency and cost for 150m perimeter verification.",
      solution:
        "Computed geodesic distance via the Haversine formula directly in PHP (<10ms latency), injecting an interactive Leaflet.js violation map on out-of-bounds punches.",
    },
    {
      num: "03",
      title: "Zero-Flicker Dual-Layer Theme Hydration",
      challenge:
        "Switching between Light and Dark modes caused Flash of Unstyled Content (FOUC) on page loads.",
      solution:
        "Executed an inline <head> hydration script reading localStorage before CSS parsing and syncing preferences asynchronously to users.theme in MySQL.",
    },
    {
      num: "04",
      title: "Strict Multi-Tenant Isolation & Z-Index Layering",
      challenge:
        "Multi-branch SaaS required strict data boundaries and conflict-free modal overlays across 14 modules.",
      solution:
        "Enforced session-level acc_no and branch_id scoping across all prepared SQL queries and standardized z-50/z-40/z-[100] stacking contexts.",
    },
  ],
  "drv-mobile": [
    {
      num: "01",
      title: "Hardened POD Media Ingestion (receive.php)",
      challenge:
        "Base64 and multipart file uploads can carry spoofed extensions, oversized payloads, or ../ path sequences.",
      solution:
        "Enforced extension whitelisting (jpg/png/webp), binary @getimagesize() validation, regex path sanitization, and 10MB/2MB payload caps.",
    },
    {
      num: "02",
      title: "Real OSRM Road-Network Geometry",
      challenge:
        "Straight-line pins misled couriers on actual driving time and route sequence.",
      solution:
        "Integrated OSRM /route/v1/driving/ polylines with live ETA/mileage telemetry and adaptive CartoDB Voyager / Dark Matter tiles.",
    },
    {
      num: "03",
      title: "Dark Obsidian Contrast & Web Parity",
      challenge:
        "Onyx (#09090b) accents vanished on dark surfaces and Easing.sine / Linking crashed on Web preview.",
      solution:
        "Inverted Onyx dark tokens in ThemeContext.js, elevated route polylines to #38bdf8, and guarded Linking + animations for React Native Web.",
    },
    {
      num: "04",
      title: "Resilient History KPIs & Streak Sync",
      challenge:
        "Rolling API deployments omitted summary.total_with_proof and streak increments lagged until restart.",
      solution:
        "Added client-side proof derivation in HistoryScreen.js and immediate setStreak() state synchronization in GamificationContext.js.",
    },
  ],
  "conference-room-kiosk": [
    {
      num: "01",
      title: "Zero-Token-Leak WebSocket-to-SSE Bridge",
      challenge:
        "Direct browser-to-Directus WebSocket connections would expose DIRECTUS_STATIC_TOKEN on unattended hallway tablets.",
      solution:
        "Built a server-side Route Handler (/api/kiosk/rooms/[roomId]/stream) that authenticates to Directus WebSockets on the server and streams sanitized JSON updates via EventSource.",
    },
    {
      num: "02",
      title: "Hybrid Write Sync (Directus + Spring Boot + MySQL)",
      challenge:
        "External Spring Boot and direct MySQL writes bypass Directus's WebSocket event bus, risking stale signage.",
      solution:
        "Combined live Directus WebSocket subscriptions with 20s ping keep-alives, exponential backoff, and a 5s server-side signature delta check.",
    },
    {
      num: "03",
      title: "Multi-Company Host Resolution",
      challenge:
        "Centralized holdings credentials resolved via general_setting -> company_list could leave local-instance bookings missing.",
      solution:
        "Updated getRoomApprovedSchedule() to query both local and resolved host Directus instances in parallel via Promise.allSettled and deduplicate approved bookings.",
    },
    {
      num: "04",
      title: "Next.js 16 Cache Components & Offline Resilience",
      challenge:
        "cacheComponents: true rejected uncached params/cookies() reads, and Wi-Fi drops blanked out error screens.",
      solution:
        "Wrapped dynamic loaders in Suspense with await connection(), migrated auth to src/proxy.ts, and preserved last-known room state behind a subtle amber Reconnecting... pill.",
    },
  ],
  "ipasada-web": [
    {
      num: "01",
      title: "Terminal Queue Race Conditions & Stuck Bookings",
      challenge:
        "Concurrent ride dispatches competing for the same terminal Redis lock caused timeouts that left bookings stuck in PENDING.",
      solution:
        "Re-architected dispatch re-offering to skip contended terminals cleanly, cancel unfulfillable offers, and run a 10-second reconciliation sweep rotating skipped drivers.",
    },
    {
      num: "02",
      title: "Geofence Integrity & GPS Spoofing Prevention",
      challenge:
        "Drivers could attempt to join terminal queues remotely or submit mocked GPS coordinates.",
      solution:
        "Standardized on MySQL 8.4 LTS SRID 4326 spatial polygons drawn via Leaflet, paired with ST_Contains checks and mock-GPS rejection logged to system_activity_logs.",
    },
    {
      num: "03",
      title: "AI Document Verification Cost Control",
      challenge:
        "Running vision LLMs synchronously on high-res uploads and large PDFs can rapidly inflate API costs.",
      solution:
        "Integrated Anthropic Message Batches API (50% discount) collected every 5 minutes, resized images to <=1568px, capped output at 8,000 tokens, and enforced a daily quota.",
    },
    {
      num: "04",
      title: "RA 10173 Privacy & Multi-Tenant Isolation",
      challenge:
        "TODA Presidents needed operational visibility without exposing passenger PII or breaking financial/SOS audit history.",
      solution:
        "Enforced toda.scope middleware bound to users.toda_id, redacted passenger phones/risk scores, used 5-minute audited signed URLs, and enforced zero-DELETE soft deletion.",
    },
  ],
};
