# Welcome to mdview

A quiet place to read Markdown. Press `⌘O` to open a file, or drag a `.md` document anywhere into this window.

## Getting around

Use the **outline** to jump between headings. Switch to **Split** to see how the Markdown on the left becomes a formatted page on the right.

> **Reading tip**  ·  Choose **Aa** in the toolbar to adjust the typeface, text size, page width and colour theme.

## Code blocks

mdview highlights fenced code blocks and lets you copy a snippet in one click.

```python
def reading_time(words, pace=220):
    """Estimate the reading time in minutes."""
    return max(1, (words + pace - 1) // pace)

print(reading_time(860))
```

## Tables & lists

| View | Best for | Shortcut |
| :--- | :--- | ---: |
| Read | Following a guide | ⌘1 |
| Split | Comparing syntax with the result | ⌘2 |
| Source | Copying the original Markdown | ⌘3 |

Task lists keep their checkboxes when you open a note.

- [x] Open a project README
- [x] Find a heading
- [ ] Try the paper theme

## Equations

Write an inline expression like $E=mc^2$ between single dollar signs. Use double dollar signs for a displayed equation.

$$
\int_0^\pi \sin x\,dx = \left[-\cos x\right]_0^\pi = 2
$$

## Keyboard shortcuts

| Action | Keys |
| :--- | ---: |
| Open one or more files | ⌘O |
| Toggle the sidebar | ⌘\\ |
| Find text | ⌘F |
| Next or previous match | ⌘G / ⇧⌘G |
| Adjust text size | ⌘= / ⌘− |
| Reset text size | ⌘0 |
| Print or save a PDF | ⌘P |
| Close the document | ⌘W |

## About mdview

mdview reads local documents without writing to them. Save changes in your editor and the active page will refresh automatically. Images inside the document’s folder load locally. Remote images appear as links so you can decide whether to visit them.

Reopen this guide at any time from **Help → Welcome to mdview**.
