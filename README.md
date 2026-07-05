# LeanLab

LeanLab is a small static workout planner for lean muscle gain, with support for dumbbell, gym, home, and calisthenics training.

The app is deployed on Firebase Hosting:

https://leanlab-gain.web.app

## Features

- Generates a daily workout plan from the `hasaneyldrm/exercises-dataset` exercise metadata
- Supports bodyweight-only calisthenics mode
- Filters the exercise library by category, equipment, and favorites
- Stores favorites, settings, and workout history in browser `localStorage`
- Handles missing exercise media by generating metadata-based placeholder artwork

## Run Locally

```powershell
cd outputs
python -m http.server 8787 --bind 127.0.0.1
```

Then open:

```text
http://127.0.0.1:8787/index.html
```

## Deploy

```powershell
firebase deploy --only hosting
```

Firebase project:

```text
leanlab-gain
```
