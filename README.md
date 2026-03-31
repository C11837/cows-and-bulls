# 🐂 Cows & Bulls

A fully interactive **Cows & Bulls** number-guessing game built with [Streamlit](https://streamlit.io) and managed by [uv](https://github.com/astral-sh/uv).

---

## Prerequisites

- Python **≥ 3.11**
- [uv](https://github.com/astral-sh/uv) — install with:
  ```bash
  # macOS / Linux
  curl -Ls https://astral.sh/uv/install.sh | sh

  # Windows (PowerShell)
  powershell -c "irm https://astral.sh/uv/install.ps1 | iex"
  ```

---

## Setup & Run

```bash
uv run streamlit run app.py
```

That's it. `uv` will create a virtual environment and install all dependencies automatically on first run.

---

## Features

| Feature | Details |
|---|---|
| Game modes | Computer vs User · User vs User (2–10 players) |
| Room system | Create or join rooms via a 6-char code |
| Digit settings | 2 / 3 / 4 unique digits |
| Attempt limits | 5 / 7 / 10 attempts per round |
| Hint system | Free hint after 4 failed attempts |
| Guess history | Styled HTML table with animated feedback |
| Progress bar | Color shifts green → orange → red |
| Leaderboard | End-of-game rankings by wins, then fewest attempts |
| CSV export | Download full guess history |
| Dark UI | Navy / gold custom theme |

---

## Screenshots

> _(Add screenshots here after running the app)_

---

## Project Structure

```
cows-and-bulls/
├── app.py           # Single-file Streamlit application
├── pyproject.toml   # uv project manifest
└── README.md
```
