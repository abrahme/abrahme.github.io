# abrahme.github.io

Personal academic website, built with [Jekyll](https://jekyllrb.com) and hosted on GitHub Pages.
It started from [Academic Pages](https://github.com/academicpages/academicpages.github.io) and keeps that template's content format. The theme was rewritten to be small, minimal and accessible:

- light and dark themes that follow the OS setting, plus a toggle that remembers your choice;
- WCAG AA colour contrast or better (body text and links reach AAA);
- keyboard-friendly, with a skip link and visible focus rings;
- no third-party requests (system fonts and inline SVG icons).

## Finding what to edit

Anything still missing is marked `TODO`. To list it all:

```sh
grep -rn TODO --exclude-dir={_site,markdown_generator,.git} --include='*.md' --include='*.yml' --include='*.html' --include='*.svg' .
```

| What | Where |
|---|---|
| Name, position, affiliation, profile links, photo | `author:` block in `_config.yml` (restart `jekyll serve` after editing) |
| Home page (bio, research interests) | `_pages/about.md` |
| News on the home page | `_data/news.yml` |
| Publications | one Markdown file each in `_publications/` |
| Talks and posters | one file each in `_talks/`; slides go in `files/talks/` |
| Teaching | `_teaching/` (each entry is shown in full on the Teaching and CV pages) |
| Projects and writing (e.g. Nylon Calculus) | `_data/projects.yml` |
| CV | `_pages/cv.md`; for a PDF, add `files/cv.pdf` and set `author.cv: "/files/cv.pdf"` |
| Header links | `_data/navigation.yml` |
| Photo | put e.g. `images/profile.jpg` in `images/` and set `author.avatar: "profile.jpg"` |
| Colours, fonts, spacing | `_sass/_tokens.scss` |

### Adding a publication

Copy one of the files in `_publications/` and rename it `YYYY-MM-DD-short-title.md`. Front-matter fields:

```yaml
title: "Paper title"
collection: publications
category: conferences        # manuscripts | conferences | books | preprints | inprep (order and names in _config.yml)
date: 2026-06-15             # used for sorting and the year shown
undated: true                # optional: hide the year (work in preparation)
venue: "Conference or journal name"
authors: "First Author, Abhijit Brahme, Last Author"   # your name is bolded automatically
selected: true               # also list it on the home page
paperurl: "/files/paper.pdf" # or a full URL; each link below is optional
arxivurl: "https://arxiv.org/abs/XXXX.XXXXX"
codeurl: "https://github.com/..."
slidesurl:
videourl:
citation: 'Formatted citation shown on the paper page.'
bibtex: |
  @inproceedings{key, ...}
```

Whatever you write below the front matter (for example the abstract) appears on the paper's own page. An entry with nothing below the front matter is listed without a link, since its page would add nothing.

### Adding a talk or poster

Copy one of the files in `_talks/`. Talks are grouped by `category` (`invited`, `contributed` or `poster`; titles and order in `talk_category` in `_config.yml`).

```yaml
title: "Talk title"
collection: talks
category: invited
type: "Invited talk"
venue: "Meeting name, session"
location: "City, State"
date: 2026-08-05
date_precision: year         # optional: year | month | day (e.g. year when only the year is known)
authors: "Abhijit Brahme, Coauthor"
slidesurl: "/files/talks/my-talk.pdf"          # "Slides" download link
slides_embed: "/files/talks/my-talk.html"      # optional: slides shown on the talk's page (e.g. a Quarto reveal.js deck rendered with embed-resources: true)
```

For embedded decks, give each plot alt text in the source (Quarto: `fig-alt`) so screen-reader users get the content too.

To generate many publication or talk files at once from a TSV or BibTeX export, use the scripts in `markdown_generator/`. They come from Academic Pages; see its README. The optional fields above (`authors`, `selected`, `arxivurl`, `codeurl`, `bibtex`) can be added to the generated files by hand.

## Previewing locally

Ruby isn't needed on your machine; Docker or Podman is enough:

```sh
docker run --rm -it -p 4000:4000 -v "$PWD":/srv -w /srv ruby:3.3 \
  sh -c "bundle install && bundle exec jekyll serve --host 0.0.0.0 --livereload"
```

Then open <http://localhost:4000>. If you have Ruby installed, `bundle install && bundle exec jekyll serve` also works.

## Deploying

Pushes to `main` are built and deployed by `.github/workflows/jekyll.yml`. One-time setup:

1. Rename the repository to `abrahme.github.io` (Settings → General). The site is then served at <https://abrahme.github.io>.
2. Settings → Pages → Build and deployment → Source: **GitHub Actions**.
3. Push to `main`, then follow the run in the **Actions** tab.

## Licence

The theme code is MIT-licensed, like Minimal Mistakes and Academic Pages; see `LICENSE`. The icons come from Font Awesome Free (CC BY 4.0) and Academicons (SIL OFL 1.1).
