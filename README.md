# OmniPong Refresh

A Chrome extension that gives OmniPong's tournament and entry pages a cleaner look.
Unofficial, and not affiliated with OmniPong.

## Install

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and choose this folder.
3. Open <https://www.omnipong.com/t-tourney.asp?e=0>.

After editing a file, click the reload icon on the extension's card, then refresh the page.

## What it does

- Restyles the home page, tournament and league lists, player lists, results, draws and brackets.
- Keeps table headings visible as you scroll.
- Highlights the current view in the row of "Sort by" buttons.
- Colours wins and losses in round-robin groups.
- Filters the tournament list by location, level and open for entry, and groups it by state or date.
- Filters your signed-in Upcoming Tournaments list the same way, minus level, which OmniPong doesn't show there.
- Counts a tournament once when it's listed under both a national series and its state.
- Filters player lists as you type a name, club, state or event.
- Restyles the signed-in pages for entering a tournament: your activities, the terms, the event list,
  the player summary, your results, removing an event, withdrawing, clubs, family and your USATT number. Entered events, unpaid balances and the payment warning stand out.
- Adds a "Use original look" switch to the menu bar.

It asks for no permissions and sends no data anywhere. Sign-in, payment,
profile, password and director pages keep OmniPong's own look. Signed-in pages all share one address,
so the extension recognises the ones it restyles by their heading and leaves any others alone. Printing uses OmniPong's own layout.

## Files

- `manifest.json`: which pages the extension runs on
- `PAGES.md`: every signed-in page and whether it's restyled
- `refresh.css`: all the styling, scoped to `html.omni-refresh`
- `refresh.js`: the switch, recognising signed-in pages, filters, player search, current-view highlight and win/loss colours
