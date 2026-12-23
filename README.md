# Hassen Mohamed, portfolio

A multi-page portfolio in plain HTML, CSS and JavaScript, with no build step. GitHub Pages serves it; Supabase stores the content, videos and visits.

| Path | What it does |
|---|---|
| `js/config.js` | Supabase address and publishable key. Empty values run a local preview |
| `js/content.js` | Starting content, used until the first save from the admin page |
| `js/store.js` | Reads and saves data |
| `js/stage.js` | The staff, the music and the colours |
| `js/pages.js`, `js/admin.js`, `js/app.js` | Pages, admin area and navigation |
| `media/Hassen_Mohamed_CV.pdf` | The CV behind the Download CV button. Replace the file to update it |
| `supabase/schema.sql` | Tables and access rules |

The database rules protect the data. The publishable key is meant to be public.

Music: an arrangement made for this site from the score of Beethoven's Symphony No. 9 (public domain), rendered with the FluidR3 GM soundfont (MIT). Font licences are in `fonts/LICENSES.txt`.
