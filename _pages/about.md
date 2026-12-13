---
title: "About"
permalink: /
---

I am a Ph.D. student in Statistics at the University of California, Santa Barbara, in the Department of Statistics and Applied Probability. I develop Bayesian and machine-learning methods for structured, high-frequency data, and most of my applied work is in sports.

My current projects include nonparametric priors over concave functions for modeling how athletes age across many performance measures at once, probabilistic pass-blocking assignments for evaluating linemen and pass rushers in American football, graph neural networks and neural ODEs for player-tracking and biomechanics data, and learned flow maps as proposals for Hamiltonian Monte Carlo.

I have worked in sports analytics since 2017, including as a statistical consultant for NBA Analytics and as a data scientist at Zelus Analytics. I am currently a basketball data scientist intern at Teamworks and a statistical consultant for P3 Applied Sports Science. I studied applied mathematics at Rice University.

## Research interests

- Bayesian nonparametrics and shape-constrained priors
- Sports analytics: aging curves and player evaluation
- Graph neural networks and neural ODEs for spatio-temporal tracking data
- Hamiltonian Monte Carlo and probabilistic programming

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
