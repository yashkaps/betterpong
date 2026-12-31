# BetterPong

A Chrome extension that gives OmniPong's tournament and entry pages a cleaner look.
Unofficial, and not affiliated with OmniPong.

![The tournament list before and with BetterPong](store/screenshot-1-before-after.png)

## Install

**[Add it from the Chrome Web Store](https://chromewebstore.google.com/detail/betterpong-cleaner-ui-for/iokpclpiedajfdolmppglmpnajdkklih)**

Then open <https://www.omnipong.com/t-tourney.asp?e=0> to see it.

Or run it from the code:

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this folder.

After editing a file, click the reload icon on the extension's card, then refresh the page.

## What it does

Public pages:

- Restyles the home page, tournament, league and camp lists, player lists, results, draws and brackets.
- Filters the tournament list by location, level and open for entry, and groups it by state or date.
- Counts a tournament once when it's listed under both a national series and its state.
- Filters player lists as you type a name, club, state or event.
- Keeps table headings visible as you scroll, and highlights the current view in the "Sort by" buttons.
- Colours wins and losses in round-robin groups.

Signed-in pages:

- Restyles your activities, the steps for entering a tournament, removing an event, withdrawing,
  your results, clubs, family and USATT number. [PAGES.md](PAGES.md) has the full list.
- Makes entered events, unpaid balances and the payment warning stand out.
- Filters your Upcoming Tournaments list like the public one, minus level, which OmniPong doesn't show there.

A "Use original look" switch in the menu bar turns all of this off.

## What it leaves alone

- Sign-in, payment, profile, password and director pages keep OmniPong's own look. Signed-in pages all
  share one address, so the extension recognises the ones it restyles by their text and leaves any others alone.
  On the sign-in page it only puts the cursor in the Login ID box and, on a phone, zooms in on the form.
- Printing uses OmniPong's own layout.
- It asks for no permissions and sends no data anywhere. The look you chose is remembered in the browser,
  and tournament filters last until you close the tab. See [PRIVACY.md](PRIVACY.md).

## Known limits

- Published for Chrome on a computer. There is a phone layout, but it has only been checked in Chrome at phone sizes and in Safari in the iPhone Simulator, not on a real phone.
- It relies on OmniPong's current page layout and headings, so a change there could break parts of it.

## Files

- `manifest.json`: which pages the extension runs on
- `PAGES.md`: every signed-in page and whether it's restyled
- `refresh.css`: all the styling, scoped to `html.omni-refresh`
- `refresh.js`: the switch, recognising signed-in pages, filters, player search and highlights
- `icons/`: the extension's icon
- `store/`: Chrome Web Store text and images, and the icon's source

To build the upload file for the store:

```bash
mkdir -p dist && rm -f dist/betterpong.zip && zip -r dist/betterpong.zip manifest.json refresh.css refresh.js icons
```
