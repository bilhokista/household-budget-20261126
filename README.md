# Common Cents

[![make.fun · Household Budget Site](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/bilhokista/household-budget-20261126/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/bilhokista/household-budget-20261126/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

A private household ledger with monthly allocations, income and spending logs, upcoming bills, and savings goals. The site starts with an example household; use **Start my own budget** on the Overview to begin from scratch. Transactions export as CSV, and a JSON backup can restore every month on another device.

Serve `app/` from any static web server (`python3 -m http.server 8000 --directory app`). The site needs no build or network services. `MAKEFUN_OUTPUT_DIR=out node main.ts` packages the site, screenshots and contest dossier.
