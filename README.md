# OmniPong Refresh

A Chrome extension that gives OmniPong's public tournament pages a cleaner look.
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
- Adds a "Use original look" switch to the menu bar.

It asks for no permissions and sends no data anywhere. Member and director pages,
where people sign in and enter events, are left alone. Printing uses OmniPong's own layout.

## Files

- `manifest.json`: which pages the extension runs on
- `refresh.css`: all the styling, scoped to `html.omni-refresh`
- `refresh.js`: the switch, current-view highlight and win/loss colours
