# portfolio-site

Source for **[portfolio.lean6.org](https://portfolio.lean6.org)**, the AI product management portfolio of Topaz Montague.

Plain static HTML and CSS, served by GitHub Pages with no build step.

> Independent portfolio project built with synthetic data. Not affiliated with or endorsed by any employer or client.

## Updating the site

1. Copy a project's `docs/case-study.md` to `content/<repo-name>.md` and its `docs/images/*` to `assets/<repo-name>/`.
2. Add or update the project's card in `PROJECTS` in `build.py`.
3. Run `python build.py` (needs `pip install markdown`) and commit the generated HTML.

Diagrams are Mermaid, rendered in the browser by `assets/mermaid.min.js`.
