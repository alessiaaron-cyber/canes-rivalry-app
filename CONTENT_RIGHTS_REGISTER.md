# Canes Rivalry PWA rights register

Scope is the personal, noncommercial two-player PWA. Creation history comes from the creator. File references identify current use.

| Material | Source and review status |
| --- | --- |
| Application and interface | The creator developed the original HTML, CSS, JavaScript, interface and graphics with ChatGPT assistance. See the [code rights statement](README.md#rights-and-licensing). AI assistance alone establishes neither exclusive rights nor clearance. |
| Artwork | The creator reports original, ChatGPT-assisted artwork for `assets/app-icon.png`, used for installation and sign-in. Retain source artwork and creation records. |
| Branding | Canes Rivalry, its colors and hockey references are independent fan branding. NHL and Carolina Hurricanes names identify the league and team. No affiliation, endorsement or definitive trademark clearance is claimed. Review potential confusion before broader use. |
| Interface icons | Verified against `lucide-static` 0.468.0 — plus, pencil, trash-2 (trash) and arrow-left. Lucide ISC and Feather MIT permit use, modification and redistribution with notices retained in `js/manage/manage-render-utils.js` and [third-party notices](THIRD_PARTY_NOTICES.md), which links the source archives. |
| Fonts | The CSS uses -apple-system, BlinkMacSystemFont, SF Pro Display and sans-serif via device fallback. No font files are bundled. Check licensing before embedding fonts. |
| Software | See [third-party notices](THIRD_PARTY_NOTICES.md) for Supabase JS, Web Push and Manage icons. Recheck floating versions and any redistributed bundles. |

## NHL data access

**Authorization for automated NHL data access remains unresolved.** Public reachability and private use do not establish permission. No authorization is claimed.

Under `supabase/functions/`, `import-nhl-schedule`, `auto-sync-current-game` and `sync-nhl-game` collectively use `https://api-web.nhle.com/v1` for club season schedules, daily schedules, game box scores and play-by-play, including player and scoring details. This inventory records existing behavior. Review applicable terms for automation, storage, display and redistribution before expanding use. Record any verified permission and its limits here.
