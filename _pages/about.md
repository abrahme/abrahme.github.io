---
title: "About"
permalink: /
---

<!-- TODO: Replace the placeholder text on this page with your own. -->

**TODO: Replace this introduction.** I am a [position] in the [department] at [university], where I work on [research area] with [advisor or group]. My research focuses on [one-sentence summary of the questions you study and why they matter].

TODO: A second, optional paragraph about your background, for example your previous degree or position, the methods you use, or what you are looking for (collaborators, internships, students).

## Research interests

<!-- TODO: List three to five areas. -->
- TODO: Research interest one
- TODO: Research interest two
- TODO: Research interest three

## News

{% include news.html %}

## Selected publications

{% assign selected = site.publications | where: "selected", true | sort: "date" | reverse %}
<ul class="item-list">
{% for pub in selected %}
  {% include pub-item.html pub=pub level=3 %}
{% endfor %}
</ul>

<p class="more-link"><a href="{{ '/publications/' | relative_url }}">All publications</a></p>
