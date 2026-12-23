# mdview for Mac

mdview is a read-only Markdown viewer for Apple silicon Macs running macOS 13 or later. It uses AppKit for windows, menus, file selection and printing. WebKit draws the document using local resources.

## How mdview was made

mdview is a personal project inspired by Markdific. I chose the idea and provided feedback on the interface. OpenAI Codex generated the implementation and ran the initial build and UI checks. This is an independent project with no affiliation with Markdific.

## Open a document

Launch **mdview**, press **⌘O** and select one or more Markdown files. You can also drop files onto the window or choose **Open With → mdview** in Finder. mdview registers as an alternate viewer. It leaves your default app unchanged.

Open files appear in the sidebar. Hover over a filename to close it or press **⌘W**. Choose **File → Open Recent** to reopen a document. Use **Clear Menu** there to erase the list of recent paths.

## Reading controls

| Action | Shortcut |
| --- | --- |
| Read, Split or Source | ⌘1, ⌘2 or ⌘3 |
| Show or hide the sidebar | ⌘\\ |
| Find in the current view | ⌘F |
| Next or previous match | ⌘G or ⇧⌘G |
| Change text size | ⌘= or ⌘− |
| Restore default size | ⌘0 |
| Reload the current file | ⌘R |
| Print or save as PDF | ⌘P |

**Aa** changes the typeface, page width, text size and theme. Choose **Auto** to follow the system appearance. Printing uses the formatted document in all three views. In the print sheet choose **PDF → Save as PDF**.

## Markdown support

- Headings, nested lists, task lists, block quotes, tables and links
- Fenced code with syntax highlighting and a copy button
- KaTeX inline and display math using dollar signs
- Local images from the document folder or its subfolders
- Automatic reload of the active document after an external save

### Local files and privacy

mdview reads UTF-8 and BOM-marked UTF-16 files up to 16 MiB. Relative image paths and links to other Markdown documents must stay inside the current document folder. Web links open in your default browser. Remote images appear as links and raw HTML is displayed as text. The reader stores preferences and up to twelve recent file paths in macOS user defaults.

Split scrolling follows relative page position. Different line wrapping and large figures can make the panes diverge. Search highlights up to 3,000 matches within individual text runs. A phrase spanning separate styles may need a shorter query.

## Build from source

The build script signs the app locally using an ad hoc signature. The result is not notarized by Apple. To build your own copy on an Apple silicon Mac with Apple's Command Line Tools, run the following from the folder containing this guide.

```bash
bash build.sh
open build/mdview.app
```

No package installation, server or network connection is required. The build script also accepts an output directory as its first argument. The app icon is included in the resources.

## Components

- `main.swift` handles native commands and filesystem access.
- `Resources/reader.js` renders Markdown and manages views, search and navigation.
- `Resources/reader.css` defines screen and print styles.
- `Resources/landscape.js` draws the welcome illustration.

## Third-party licenses

| Component | License and notices |
| --- | --- |
| Marked 4.3.0 | [MIT and Markdown notices](Resources/vendor/Marked-LICENSE.md) |
| Highlight.js 11.12.0 | [BSD 3-Clause](Resources/vendor/Highlight-LICENSE.txt) |
| KaTeX 0.16.22 | [MIT](Resources/vendor/KaTeX-LICENSE.txt) |
| KaTeX fonts | [SIL Open Font License 1.1](Resources/vendor/fonts/OFL.txt) |

These licenses cover the respective bundled dependencies. No separate open-source license has been selected for mdview's own code.
