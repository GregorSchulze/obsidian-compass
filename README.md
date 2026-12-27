# Compass

Quote cards, a quote of the day, coloured note headers, a home dashboard, image layout and sharing as images. A guided setup builds a complete note system for new vaults. In English, with German available.

## Features

- **Quote cards.** A `quote-card` block shows a note's quote as a card. `quote-rotator` cycles through a folder of quotes. A quote of the day changes daily and is the same everywhere on that day. Cards can carry film grain: turn it on or off, set the strength from 0 to 10 and pick one of four grain types modelled on real film (Fine, Classic, Coarse, Grainy). A gradient (Soft, Light, Pastel, Vignette) and film scratches and dust can be added the same way. When sharing, you can change all of it per image. Click a quote to edit it: Enter starts a new line, so you decide where lines break, in the card and in shared images. Click elsewhere or press ⌘/Ctrl + Enter when done, Escape to cancel.
- **Three designs for quotes.** Classic, with the font from the settings; Avenir Next; or Pairing, where Avenir Next carries the quote and the classic font sets accents: the quotation mark, the source in italics, the translation and any words you put in `*asterisks*`. Choose regular or bold, add a fine line above and/or below the quote, and align quotes left, centred or right, for all quotes or one quote with the property `align`. Source and translation step back, smaller and slightly transparent, always readable (at least 4.5:1 contrast). Edit a quote right in the card: Enter adds a line break, pressing it twice starts a new paragraph. Long quotes and poems get a smaller font and a taller card; in poems the longest line decides, so verses don't break mid-line on the iPhone.
- **Share as image.** Turn any quote or passage into an image for stories (9:16), posts (4:5) or squares (1:1). Images come in light or dark and keep text out of the areas Instagram covers. Long texts become a carousel. Pick the design, weight, lines and alignment per image. Background colours carry their names. Pick a text colour under Text: white, black, Rust & Gold (rust in light, gold in dark), any of the theme colours (always the variant that stands out in light or dark) or your own. Export just the text on a transparent background (Background → Cut out), in the full format or trimmed to the text, e.g. to place it on your own photo.
- **Note header and footer.** A coloured header shows area, status, title, summary, date and sources. You can edit the title and summary right in the header. Each folder or template can have its own colour, from 14 themes. When you change the default theme, you tick which folders and templates take the new one.
- **Colour per folder.** Keep one design and give every top-level folder its own colour, for headers and footers. Quote cards follow the theme in the Quotes tab, or the one set for their category. The colour follows when you rename the folder. Themes can use the same colours for the folders in the sidebar; the Warm theme does, in the file explorer and in Notebook Navigator. You can also pick an own colour for each folder; Compass suggests the matching dark one and keeps the text readable.
- **Icons for folders and files.** An emoji or one of Obsidian's icons in front of the name in the file list, optionally in colour (kept readable in light and dark mode). Right-click a folder or file → “Choose icon”. If you used Iconize, Compass can take over its icons in one step.
- **Home page on startup.** Opens your home page when Obsidian starts, on every device, in reading view or editing, keeping or closing the tabs from last time. Optionally also when you close the last tab. A house icon in the sidebar and the command “Open home page” bring you back. No Homepage plugin needed.
- **Templates for new notes.** A new note in a folder gets the folder's template; subfolders without their own rule use the parent's. The rules are Templater's folder templates. For a note outside any folder, Compass asks which template to use, or leaves it empty or uses a fixed one, as you choose. Compass only fills empty notes you just created on this device, so you don't need Templater's "Trigger Templater on new file creation", which runs commands in every new file, web clips included.
- **Folded properties.** Optionally, notes open with their properties folded.
- **Cards, not code.** When a note opens with the cursor inside a Compass block, Live Preview would show its code. Compass moves the cursor to the line below, only right after opening. You can turn this off in the settings.
- **Home dashboard.** The `home-dashboard` block shows a greeting, rotating quotes, tiles for your folders, reading progress and recently edited notes.
- **Arrange images and videos.** Place media left or right with text flowing around it, centred, or side by side. On iPhone and iPad, resize images with a touch grip.
- **Guided setup.** For a new vault it creates folders, templates, lists (Bases), a home page and 100 starter quotes. For a vault you already use, it works with your folders and only adds what you choose. Nothing is ever overwritten.

## Getting started

- **New vault:** the beginner setup opens on its own.
- **Vault you already use:** on first start Compass asks once whether to add itself to your vault or start fresh. “Add to my vault” takes four steps:
  1. Pick the building blocks: quotes, home page, note headers, media lists.
  2. Confirm the suggested folders from your vault, or create new ones. Your templates folder and Templater rules are picked up; existing templates and rules stay.
  3. Choose the tiles for the home page. If you already have one, Compass creates “Compass Home” or copies the block for you to paste.
  4. Review what will be added and what stays as it is, then press “Add”.
- You can start it again any time from the command palette with “Start setup”. Only what is missing is added.
- **How-to:** every block is explained with a live example under Settings → Compass → How To.

## Blocks

````
```quote-card
```
````

````
```quote-rotator
folder: 40 Quotes
seconds: 17
```
````

````
```quote-card
today: 40 Quotes
```
````

````
```home-dashboard
name: Anna
quotes: 40 Quotes
dailyquote: yes
tile: Media | 50 Media | @media
tile: Projects | 30 Projects | [[Project List.base|Projects]]
```
````

````
```note-header
```
````

`hide: Archive; Projects/Articles` in the home-dashboard block leaves those folders out of the recently edited notes.

Image layout lives in the link: `![[garden.png|right|300]]`. The keywords are `left`, `center`, `right` and `row`.

Notes written with earlier German keywords (`ordner`, `heute`, `kachel`, `rechts` …) keep working.

## Language

Compass is in English. German is available under Settings → Compass, and the setup can create a German note system.

Property names are a separate setting, so lists and filters keep matching your notes. Compass reads both forms either way, for example `summary` or `kernaussage`, and `rating` or `bewertung`.

## Recommended plugins

The setup suggests Templater, Notebook Navigator, Paste image rename and Remember cursor position, and explains how each works with Compass. It only opens their official pages in Obsidian. Installing them is up to you.

With Templater, the setup adds folder templates only for folders that have none. Existing rules stay as they are, and a setup based on file-name rules keeps its mode. Compass inserts the folder templates into new notes itself.

## Privacy and security

- No network requests and no telemetry. Everything stays in your vault.
- Note content is always rendered as text, never as HTML. Links open only with `http` or `https`.

## Starter quotes

The 100 starter quotes either have no author or come from authors whose works are in the public domain. Each comes in English and German.

## Fonts

The defaults use Instrument Serif and Geist Mono when they are installed, and fall back to Georgia and the system monospace font otherwise. You can change the fonts in the settings. The Avenir Next and Pairing designs use the Avenir Next that comes with macOS and iOS; Compass loads no fonts from the internet. Elsewhere it falls back to Helvetica Neue or the system sans-serif font.

## License

[MIT](LICENSE)

Development notes (German): [ENTWICKLUNG.md](ENTWICKLUNG.md)
