
## Editing content

All portfolio text lives in `js/content.js`. Edit it by hand, or use `/admin.html`
(sign in, edit, preview the draft, then publish to GitHub or download the updated
`js/content.js`). The CV source is `cv/cv.html`; regenerate the PDF with Chrome's
print-to-PDF into `files/CV_Shafal_Bhatta.pdf`.

## Admin with live editing (Cloudflare Worker, free)

`worker/` is a Cloudflare Worker + KV store that holds the content, admin login and uploaded pictures.
See `worker/README.md` for setup, then set `window.PORTFOLIO_API` in `js/config.js`.
