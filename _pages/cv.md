---
title: "CV"
permalink: /cv/
body_class: page-cv
---

<!--
  TODO: Fill in each section. Publications, talks and teaching below are listed
  automatically from the _publications, _talks and _teaching folders.
  To offer a PDF, put it in /files/ (e.g. files/cv.pdf) and set `cv: "/files/cv.pdf"`
  under `author:` in _config.yml; a download button then appears here and in the sidebar.
-->

{% if site.author.cv %}
{% if site.author.cv contains '://' %}{% assign cv_url = site.author.cv %}{% else %}{% assign cv_url = site.author.cv | relative_url %}{% endif %}
<p><a class="button" href="{{ cv_url }}">{% include icon.html name="cv" %} Download CV (PDF)</a></p>
{% endif %}

## Education

- **TODO: Degree, Field**, TODO: University, *20XX–present*
  - Advisor: TODO
- **TODO: Degree, Field**, TODO: University, *20XX*

## Research experience

- **TODO: Role**, TODO: Lab or Organization, *20XX–present*
  - TODO: One line on what you worked on.
- **TODO: Role**, TODO: Lab or Organization, *20XX–20XX*
  - TODO: One line on what you worked on.

## Publications

{% assign cv_pubs = site.publications | sort: "date" | reverse %}
<ol class="cv-list" reversed>
{% for pub in cv_pubs %}
  <li>{% if pub.authors %}{% include authors.html authors=pub.authors %}. {% endif %}<a href="{{ pub.url | relative_url }}">{{ pub.title }}</a>.{% if pub.venue %} <em>{{ pub.venue }}</em>,{% endif %} {{ pub.date | date: "%Y" }}.</li>
{% endfor %}
</ol>

## Talks

{% assign cv_talks = site.talks | sort: "date" | reverse %}
<ul class="cv-list">
{% for talk in cv_talks %}
  <li><a href="{{ talk.url | relative_url }}">{{ talk.title }}</a>.{% if talk.venue %} {{ talk.venue }},{% endif %} {{ talk.date | date: "%B %Y" }}.</li>
{% endfor %}
</ul>

## Teaching

{% assign cv_teaching = site.teaching | sort: "date" | reverse %}
<ul class="cv-list">
{% for course in cv_teaching %}
  <li><a href="{{ course.url | relative_url }}">{{ course.title }}</a>{% if course.type %}, {{ course.type }}{% endif %}{% if course.venue %}, {{ course.venue }}{% endif %}, {% if course.term %}{{ course.term }}{% else %}{{ course.date | date: "%Y" }}{% endif %}.</li>
{% endfor %}
</ul>

## Awards and honors

- TODO: Award or fellowship, Awarding body, *20XX*
- TODO: Award or fellowship, Awarding body, *20XX*

## Skills

- **Programming:** TODO (e.g. Python, R, C++)
- **Tools:** TODO
- **Languages:** TODO
