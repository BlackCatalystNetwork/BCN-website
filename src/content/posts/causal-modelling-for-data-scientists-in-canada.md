---
title: 'Causal modelling in Canada: data science skills in demand'
description: 'A senior data scientist on why causal modelling and experiments are still in demand in product and marketing roles, and how to learn them.'
date: 2026-12-01
updatedDate: 2026-12-22
topic: AI and future skills
image: /images/uploads/guide-causal-modelling-for-data-scientists-in-canada.jpg
imageAlt: 'A team in a meeting going over printed charts and a laptop dashboard'
transition: 'Electrical engineer → senior data scientist'
author: Black Catalyst Network
draft: false
summary:
  - 'Predictive models say what will happen. Causal models say what will happen if you act.'
  - 'Product and marketing teams still struggle to find people who can design experiments and reason about cause and effect.'
  - 'Learn A/B testing properly first, then quasi-experiments, uplift modelling and marketing mix models.'
  - 'AI tools can pull numbers, but judging whether a number is right is still scarce.'
faq:
  - q: 'What is causal modelling in data science?'
    a: 'Predictive modelling answers "what will happen?" Causal modelling answers "what will happen if we do something?" For example, a churn model tells you who is likely to leave, while a causal model tells you whether a discount actually keeps them.'
  - q: 'How do I learn causal inference for free?'
    a: 'Start with Causal Inference for the Brave and True by Matheus Facure, which is free and in Python. The Effect by Nick Huntington-Klein and Causal Inference: The Mixtape by Scott Cunningham are also free online.'
  - q: 'Is data analytics still a good career with AI?'
    a: 'Pulling numbers and building dashboards is shrinking as self-serve tools spread. Experiment design, causal reasoning, defining metrics and turning analysis into a decision are becoming more valuable.'
---
*As AI tools make routine prediction easier, product and marketing teams keep asking a harder question: what actually caused the result? A senior data scientist in Canada explains why causal modelling and experiments, such as A/B testing and uplift modelling, are still in demand, and how to learn them.*

An electrical engineering degree. A master's in Canada, focused on machine learning and computer vision research. Then risk and fraud work in fintech, some time in consulting, and now senior data scientist at a software company.

I've worked in data science for just over seven years. I build risk models, revenue models (lifetime value and next best action) and some experimentation and causal work. If you're a data scientist who doesn't really enjoy AI engineering, this is the area I'd point you to: causal modelling, especially in product and marketing data science.

*Updating your resume for a data role? BCN's [free resume check](https://careers.blackcatalystnetwork.ca/careers/resume-check/) points out common problems on Canadian resumes, with no account needed.*

## How I got my first job in Canada

I got my first full-time offer while I was still doing my master's here. I mostly went after roles aimed at students and new grads, because that's where being in school actually works in your favour. If you're studying in Canada, use it: campus recruiting, new grad programs and internships. My experience will probably look different from someone who moved here without going through school.

The work I'm proudest of is building credit risk models from the ground up, which I've done a few times now. Each time it went from raw data all the way to the model making live approve or decline calls. What I'm proud of isn't the model itself. It's that it made the business more profitable and ran with very little human intervention.

## What causal modelling is

Predictive modelling answers "what will happen?" Causal modelling answers "what will happen if **we** do something?"

A churn model tells you who's likely to leave. A causal model tells you whether a discount actually keeps them, or whether they'd have stayed anyway and you just gave away money.

The hard part is that you're estimating something you never see: what would have happened without the action. So it's less about fitting a model and more about design and assumptions.

Two everyday examples:

- "We launched a new onboarding flow and activation went up. Was it the flow, or just the season?"
- "Which customers should sales call about an upgrade?" You don't want the ones most likely to upgrade, because they'll do it anyway. You want the ones who'll upgrade *because of* the call.

## Why the demand is still strong

Every product and marketing decision is a "what if" question, and those decisions move real money. Marketing budgets are huge, and finance wants to know what's actually incremental, especially now that privacy changes make tracking harder.

AI tools have made pulling numbers and writing code cheap. But they can't tell you that your "treatment group" was handpicked by the sales team, or that your test was too small to find anything. That judgment is still scarce.

When I was interviewing, a few companies told me straight up that they couldn't find people. The demand is there. The bar just went up.

## How I learned it

Mostly on the job. My first real exposure was designing A/B tests for credit policy: how to approve more people without blowing up risk. Product and marketing work then pushed me to go deeper, plus a lot of reading while I was interviewing.

Where I'd point you:

- **Causal Inference for the Brave and True** (Matheus Facure). Free, practical and in Python. Start here.
- **The Effect** (Nick Huntington-Klein). Free online, and great for intuition.
- **Causal Inference: The Mixtape** (Scott Cunningham). Free online.
- **Trustworthy Online Controlled Experiments** (Kohavi and others). The A/B testing bible.
- **Engineering blogs** from companies like Netflix, Uber, Airbnb and Shopify, for real-world cases.

## What to learn first

In this order:

1. **A/B testing, done properly:** power, sample size, guardrail metrics, peeking and sample ratio mismatch. Most of the job lives here.
2. **Quasi-experiments, for when you can't randomize:** difference-in-differences, synthetic control, propensity scores and regression discontinuity.
3. **Uplift modelling:** meta-learners and causal forests.
4. **Marketing mix models (MMM),** if you're leaning toward marketing.

For Python libraries: statsmodels for the basics, DoWhy and EconML for causal work, CausalML for uplift, and PyMC-Marketing or Google's Meridian for MMM.

Don't jump to causal forests before you can design a clean A/B test. That's the mistake I see most.

## A portfolio project that shows you can do it

Take a public dataset from a real randomized experiment, like the Hillstrom email marketing data or Criteo's uplift dataset. Analyze the test, build an uplift model, and show who you'd target and how much that saves compared with emailing everyone.

For a bonus, simulate data where you *know* the true effect. Then show that the naive approach gets it wrong and yours gets it right.

Write it up like a one-page memo to a vice-president, not a Kaggle notebook.

> **Using your analytical skills in Canadian business roles?**
>
> - Moving from science into commercial analytics? Read [from soil technician in Nigeria to pricing analyst in Canada](/resources/soil-technician-to-pricing-analyst-in-canada/).
> - Working with growth and marketing teams? Read [AI skills for marketers in Canada](/resources/ai-skills-for-marketers-in-canada/).
> - Check [What’s my job called in Canada?](https://careers.blackcatalystnetwork.ca/careers/job-titles/) or match your skills in the free [BCN career app](https://careers.blackcatalystnetwork.ca).

**BCN portfolio check:** For an experiment, specify the hypothesis, unit of assignment, primary outcome and decision criteria before analysing results. Show uncertainty and explain possible bias or data limitations. If you only have observational data, describe the assumptions needed for a causal interpretation and avoid claiming that an association proves causation. A short reproducible notebook and a plain-language decision memo are useful together.

## How interviews test it

Mostly in three ways:

- **An experiment design case.** "Walk me through testing a new pricing page." They want metrics, guardrails, sample size, how long to run it and what could go wrong.
- **Stats fundamentals.** P-values, power, multiple testing and peeking.
- **"What if you can't randomize?"** This is where causal skills really show.

Some companies add a take-home with a messy test dataset. The bar isn't fancy methods. It's whether you ask the right questions before you touch the data, and whether you can tell a product manager "ship it" or "don't" and back it up.

## What AI and self-serve analytics are changing

Self-serve analytics is real. With a semantic layer and AI agents, a product manager can ask "what was activation last month?" in a chat tool and get an answer. I'm building one of these right now. So "pull a number, build a dashboard" work is shrinking fast.

What's getting more valuable:

- knowing whether a number is even the right one
- experiment design and causal reasoning
- defining metrics properly
- turning analysis into a decision

Learn experimentation, and get good at metric design and data modelling (dbt and semantic layers), because AI tools are only as good as the definitions under them. Then use AI to move faster instead of competing with it.

## Moving into product or marketing data science in Canada

- **Pick a lane and go deep.** Product and marketing data science overlap, but they aren't the same.
- **Reframe your current work in causal terms.** A dashboard you built to track a launch is really a before-and-after analysis. Learn why that's weak and how to do it better.
- **Run a real experiment at your current job,** even a small one, if you can.
- **Be realistic about location.** Most roles are hybrid, and employers lean toward people who already live nearby.

## What newcomers often get wrong

- **Listing tools instead of impact.** Nobody cares that you know XGBoost. They care that it cut fraud losses.
- **Discounting experience from home.** Write it like it counts, because it does.
- **Jumping into the technical answer** without first clarifying the business problem.
- **Underselling yourself.** A lot of us were raised to be humble. And if you say "we" all the time, they can't tell what *you* did.
- **Waiting to be told what to do.** On the job, push back politely, flag risks early and over-communicate.

## Companies that take this seriously

Stripe, Wealthsimple, Shopify, Intuit and Opendoor are examples of companies that take experimentation and causal work seriously. I'm not affiliated with any of them.

Read more in our guides on [what product hiring managers want to see](/resources/what-product-hiring-managers-want-to-see/) and [AI skills for marketers in Canada](/resources/ai-skills-for-marketers-in-canada/). To see which Canadian roles fit your experience, try the free [BCN career app](https://careers.blackcatalystnetwork.ca).
