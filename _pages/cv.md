---
title: "CV"
permalink: /cv/
body_class: page-cv
---

<!--
  Publications, talks and teaching below are listed automatically from the
  _publications, _talks and _teaching folders (publications in the category
  order set in _config.yml; categories not listed there are left out here).
  To offer a PDF, put it in /files/ (e.g. files/cv.pdf) and set `cv: "/files/cv.pdf"`
  under `author:` in _config.yml; a download button then appears here and in the sidebar.
  Leave your home address and phone number out of any PDF you publish here.
-->

{% if site.author.cv %}
{% if site.author.cv contains '://' %}{% assign cv_url = site.author.cv %}{% else %}{% assign cv_url = site.author.cv | relative_url %}{% endif %}
<p><a class="button" href="{{ cv_url }}">{% include icon.html name="cv" %} Download CV (PDF)</a></p>
{% endif %}

## Education

- **Ph.D., Statistics**, University of California, Santa Barbara, *expected Spring 2027*
- **M.A., Statistics**, University of California, Santa Barbara, *June 2023*
- **B.A., Applied Mathematics**, Rice University, *May 2018*

## Professional experience

- **Basketball Data Scientist Intern**, Teamworks, *May 2026–present*
  - Designed, implemented and validated a graph neural network architecture for an in-house "Large Motion Model" that captures the dynamics of basketball play from high-frequency spatio-temporal data, using a JEPA-like encoder–decoder framework for next-time-step prediction.
  - Used ICA probes on hidden activations to explore and validate how the model learns basketball structural patterns.
- **Statistical Consultant**, P3 Applied Sports Science, *May 2026–present*
  - Combined graph neural networks with attention and a neural ODE architecture to model shooting motion as an evolving latent dynamical system, to study variation in individual mechanics and energy transfer.
  - Extracted latent embeddings of the learned shooting motion to group shooters by style.
  - Probed the learned neural ODE dynamics to understand how motor control varies across skill levels.
- **Statistical Consultant / Staffer**, NBA Analytics, *September 2017–August 2024*
  - Applied graph neural networks to node- and graph-level event classification on high-frequency spatio-temporal player-tracking data.
  - Modeled shot success probability with nonlinear Bayesian mixed-effects models.
  - Implemented a CNN to estimate "Expected Point Value", a stock-ticker-like measure of how a possession evolves, from high-dimensional spatio-temporal data.
- **Data Scientist**, Zelus Analytics, *September 2019–March 2021*
  - Extracted pitcher-imparted Magnus forces and spin rates from high-frequency pitch-tracking data to characterize pitchers and pitch types.
  - Designed and implemented model training and deployment infrastructure (Docker, BigQuery, Google Cloud Storage, Airflow) supporting the data-science life cycle for staff data scientists.

## Publications

{% assign cv_pubs = site.publications | sort: "date" | reverse %}
<ol class="cv-list">
{% for category in site.publication_category %}
{% assign category_pubs = cv_pubs | where: "category", category[0] %}
{% for pub in category_pubs %}
  {%- assign body = pub.content | strip_html | strip -%}
  <li>{% if pub.authors %}{% include authors.html authors=pub.authors %}. {% endif %}{% if body != "" %}<a href="{{ pub.url | relative_url }}">{{ pub.title }}</a>{% else %}{{ pub.title }}{% endif %}.{% if pub.venue %} <em>{{ pub.venue }}</em>{% unless pub.undated %},{% endunless %}{% endif %}{% unless pub.undated %} {{ pub.date | date: "%Y" }}{% endunless %}.{% if pub.arxivurl %} <a href="{{ pub.arxivurl }}">arXiv</a>.{% endif %}</li>
{% endfor %}
{% endfor %}
</ol>

{% assign cv_talks = site.talks | sort: "date" | reverse %}
{% for category in site.talk_category %}
{% assign talks = cv_talks | where: "category", category[0] %}
{% if talks.size > 0 %}
<h2 id="cv-{{ category[0] }}">{{ category[1].title }}</h2>
<ul class="cv-list">
{% for talk in talks %}
  {%- assign body = talk.content | strip_html | strip -%}
  <li>{% if talk.authors %}{% include authors.html authors=talk.authors %}. {% endif %}{% if body != "" %}<a href="{{ talk.url | relative_url }}">{{ talk.title }}</a>{% else %}{{ talk.title }}{% endif %}. {% if talk.venue %}{{ talk.venue }}, {% endif %}{% if talk.location %}{{ talk.location }}, {% endif %}{% include event-date.html item=talk %}.</li>
{% endfor %}
</ul>
{% endif %}
{% endfor %}

## Teaching

{% assign cv_teaching = site.teaching | sort: "date" | reverse %}
{% for entry in cv_teaching %}
<p><strong>{{ entry.title }}</strong>, {{ entry.venue }}, <em>{% include event-date.html item=entry %}</em></p>
{{ entry.content | markdownify }}
{% endfor %}

## Skills

- **Methods:** Bayesian inference, causal inference, probabilistic programming, geometric machine learning, deep learning
- **Programming:** Python, R, JAX, PyTorch, SQL
- **Tools:** Git, AWS, Google Cloud, Docker, Kubernetes, Airflow
