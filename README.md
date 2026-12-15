# Agent Pass – clickable prototype

**Let an AI agent shop for you, on your terms. Limits your bank enforces.**

Agent Pass is a concept for a UK banking-app feature. It lets customers connect a verified AI shopping agent and give it a spending allowance that the **bank** enforces, not the agent. This repository holds a clickable prototype of the experience, built to demo the idea and test it with users.

👉 **Live prototype:** https://loicboisdron.github.io/agent-pass/
<br> 📑 **Pitch deck:** [Agent Pass – Capstone (PDF)](agent-pass-deck.pdf)
> Concept prototype only. It isn't a real banking product: no payments, accounts or agents are connected, and all names, amounts and orders are illustrative.

---

## The problem

AI agents are starting to buy things for people: groceries, bills, travel. Today, handing an agent your card means trusting it completely. Customers have no simple way to:

- cap what an agent can spend, and where
- approve larger purchases before they happen
- see in plain English what was bought and why
- stop everything instantly when something looks wrong

## The idea

The bank becomes the guardrail. The customer writes rules in plain English (for example *"£150 a month for groceries at Tesco, ask me for anything over £40"*). The bank checks every payment the agent makes against those rules: it approves it, asks the customer, or declines it.

## What the prototype shows

The demo follows one verified grocery agent, **Basket**, through three moments:

```mermaid
flowchart LR
    A[Landing] --> B[Set up an agent]
    B --> C[Give Basket a job]
    C --> D[Control over transactions]
```

| Section | Screens | What it demonstrates |
|---|---|---|
| **Set up an agent** | Agents (empty state) → Choose an agent → Set Basket's rules → Check your rules | Connecting a verified agent, writing rules in plain English, and confirming what the bank understood (with Face ID) |
| **Give Basket a job** | Basket (active) → Give Basket a job | The agent's home: budget used, rules, jobs. Adding a job: *reorder my usuals* every week, or *plan a dinner for 3* |
| **Control over transactions** | Purchase detail → Report "that wasn't right" | Why the agent bought something and which rule allowed it, plus a one-tap route to a refund, pausing the agent or tightening the rules |

Divider screens between sections exist only for the demo. They wouldn't appear in the real app.

### Two use cases

1. **Reorder my usuals.** Basket repeats a regular grocery order every week. It costs under £40, so it goes through without asking.
2. **Plan a meal.** "Dinner for 3 on Saturday". Basket picks the ingredients. The order is over the £40 ask-me limit, so the customer approves it first.

## Try it

1. Open the live link above, ideally on a phone.
2. Tap **Start** and follow the flow. Dividers continue when you tap anywhere.
3. Things to try:
   - Add or tap the rule chips on **Set Basket's rules**.
   - On **Basket**, tap **Weekly usuals** or **Add a job**.
   - Change the number of people for the dinner job.
   - On **Purchase detail**, tap **That wasn't right** and send a report.

Some buttons, such as the Home, Payments, Cards and More tabs, are placeholders.

## How it's built

- Plain static HTML, CSS and a small JavaScript file (`dc-lite.js`) that handles the screen interactions. No framework and no build step.
- Each screen is its own page, and `index.html` is the landing screen.
- Designed for a 390 × 844 phone screen. On larger screens it's centred, and on smaller phones it scales down.
- Fonts come from Google Fonts (Figtree and Fraunces).
- Screens were first explored in Google Stitch, then redesigned and linked in Claude's design canvas, and exported to static files for hosting.

### Run it locally

Open `index.html` in a browser. Or, to serve it like the live site:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

### Deploy

The site is served by **GitHub Pages** from the `main` branch, root folder (Settings › Pages). Any commit to `main` updates the live site after a minute or two.

## Files

```
index.html             Landing
DividerSetup.html      Divider: Set up an agent
Main.html              1. Agents (empty state)
ChooseAgent.html       2. Choose an agent
SetRules.html          3. Set Basket's rules
CheckRules.html        4. Check your rules
DividerJobs.html       Divider: Give Basket a job
BasketActive.html      5. Basket (active)
GiveJob.html           4a. Give Basket a job (Plan a meal selected)
GiveJobUsuals.html     4a. Give Basket a job (Reorder my usuals selected)
DividerControl.html    Divider: Control over transactions
PurchaseDetail.html    8. Purchase detail
Report.html            9. Report: that wasn't right
dc-lite.js             Screen interactions
```

## Known limitations

- Each screen keeps its own state. Choices made on one screen (for example, the number of people) don't carry over to the next.
- No real data, accounts or payments. Every figure is illustrative.
- Built for demonstration and usability testing, not production. Accessibility has been considered (real buttons and links, labels, touch targets of 44 px or more) but not formally audited.

## Author

**Loïc Boisdron**, Senior Product Manager & Service Designer.
