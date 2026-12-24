<p align="center">
  <img src="apps/landing/public/logo.svg" width="88" alt="SignBridge logo" />
</p>

<h1 align="center">SignBridge</h1>

<p align="center">
  Real-time translation between sign language and speech, running in the browser.<br />
  A personal project by <a href="https://github.com/elmerurbina">Elmer Urbina</a>, built to learn how to design, train and ship an AI system end to end.
</p>

<p align="center">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.10–3.12-3776AB?style=flat-square&logo=python&logoColor=white" />
  <img alt="scikit-learn" src="https://img.shields.io/badge/scikit--learn-F7931E?style=flat-square&logo=scikit-learn&logoColor=white" />
  <img alt="MediaPipe" src="https://img.shields.io/badge/MediaPipe-0097A7?style=flat-square&logo=google&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-149ECA?style=flat-square&logo=react&logoColor=white" />
  <img alt="Astro" src="https://img.shields.io/badge/Astro-BC52EE?style=flat-square&logo=astro&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
</p>

---

## Overview

SignBridge lets a deaf person and a hearing person hold a conversation on one screen:

- **Sign → text → voice.** A webcam tracks the signer's hand, a neural network recognises each sign, and the
  message is shown in a chat and read aloud.
- **Voice → text → sign.** Speech recognition transcribes the hearing person, and their words are shown back to the
  signer as signs: whole-phrase signs where the model knows them, fingerspelling otherwise.

Sign recognition runs entirely on the user's device. No video leaves the browser.

### Why I built it

I started SignBridge to learn applied AI by building something real, rather than by following tutorials. A first
prototype was shown at the Mathematics Fair of the National University of Engineering (UNI), Juigalpa, in May 2025.
It was a demonstration of how linear algebra, geometry and statistics turn into a working classifier.
Since then I have treated it as a professional project: honest evaluation, reproducible training, tests and a
production-quality web app.

## What I learned building it

These are the engineering problems that shaped the current version. Each is documented in the code.

**1. A 99% accuracy score can be meaningless.**
The first model scored 99% on a random train/test split. But each sign was recorded as one burst of nearly identical
frames, so the test set was almost a copy of the training set. On people it had never seen, the same model was right
only **19%** of the time. I now evaluate on two hold-out sets: unseen local frames, and samples from *other signers*
taken from a public dataset. Model choice is driven by the second.

**2. Features matter more than the classifier.**
Raw landmark coordinates encode where the hand is and how far it is from the camera, not just its shape. I replaced them with a
76-value descriptor ([`features.py`](ml/signbridge_ml/features.py)): wrist-centred, palm-size-normalised
coordinates, fingertip distances, joint angles and finger spread. Together with landmark augmentation (rotation, scale,
jitter, mirroring; [`augment.py`](ml/signbridge_ml/augment.py)), this did more for generalisation than changing models.

**3. More data only helps if it is the *same* task.**
I added the MIT-licensed [ASLNow!](https://huggingface.co/datasets/sid220/asl-now-fingerspelling) fingerspelling
dataset (~2,100 samples, several signers). The local alphabet is not ASL: letters such as L, M and P are signed
differently. Merging everything would have taught the model wrong hand shapes. Training therefore runs a compatibility check: a model
trained on the public data must recognise the local samples of a letter before that letter is merged. Today 11 letters qualify.

**4. Smaller can be better.**
Extra Trees, Random Forest and an MLP are compared on the hold-out sets, and the *smallest* model within 0.5 points of
the best is shipped. The result is a 0.7 MB network instead of a 35 MB forest, with the same accuracy. That size is
what makes running in the browser practical.

**5. Training and serving must agree.**
The model is trained in Python and runs in TypeScript. A parity test ([`parity.test.ts`](apps/web/tests/parity.test.ts))
checks that the browser computes the same features and predictions as scikit-learn, sample by sample.

**6. A per-frame prediction isn't yet a usable product.**
Raw predictions flicker between similar signs. The live app averages probabilities over frames, ignores
low-confidence frames, and commits a sign only after it is held for about half a second, timed by the clock so it
behaves the same on a 15 fps and a 30 fps camera ([`recognizer.ts`](apps/web/src/lib/recognizer.ts)).

## Results

| Metric | First version | Current |
|---|---|---|
| Accuracy on unseen signers¹ | 19.2% | **98.6%** |
| Accuracy on held-out local frames | 99.1% | 98.9% |
| Model size | 35.2 MB | **0.7 MB** |
| Signs recognised | 63 | 63: 26 letters, 29 numbers (0–20 except 3, the tens to 100, 1,000 and 1,000,000) and 8 phrases |

¹ Held-out ASLNow! samples recorded by other people, for the 11 letters both alphabets share. Full metrics and
per-class scores are written to [`ml/reports/training_report.json`](ml/reports/training_report.json) on every run.

## Architecture

```mermaid
flowchart LR
  subgraph Training [Python · ml/]
    A[Webcam captures] --> B[MediaPipe landmarks]
    P[ASLNow! public data] --> C
    B --> C[Invariant features + augmentation]
    C --> D[Model selection<br/>two hold-out sets]
    D --> E[model.joblib]
  end
  E -- export_browser --> F[signbridge-mlp.json]
  subgraph Browser [apps/web]
    G[Camera] --> H[MediaPipe Hand Landmarker]
    H --> I[Same features in TypeScript]
    F --> J[MLP]
    I --> J --> K[Smoothing and sign commits] --> L[Chat + speech synthesis]
    M[Microphone] --> N[Speech recognition] --> O[Text to signs] --> Q[Sign playback]
  end
```

## Repository layout

```
apps/
  web/             live conversation app (React, Vite, Tailwind); runs the model in the browser
  landing/         product site (Astro, Tailwind), English and Spanish
  api/             Django REST service; a skeleton for future accounts and video calls
ml/
  signbridge_ml/   capture, dataset building, training, export, desktop app
  data/            local landmark dataset; public data is downloaded to data/external/
  models/          trained model
  reports/         training metrics
  tests/
tools/
  brand/           generates the logo and every icon size from one geometry
  demo-video/      publishes a demo recorded with the live app
```

## Getting started

**Requirements:** Python 3.10–3.12, Node.js 20.19+ (or 22.12+), and Chrome or Edge (for speech recognition).

```bash
# Python: training and the desktop app
python -m venv .venv
.venv\Scripts\activate            # macOS / Linux: source .venv/bin/activate
pip install -r ml/requirements.txt
cd ml && python -m pytest -q

# JavaScript: web app and landing page (from the repository root)
npm install
npm run dev:web                   # http://localhost:3000/app/
npm run dev:landing               # http://localhost:4321
npm run test:web
```

### Training workflow

Run inside `ml/`:

| Step | Command |
|---|---|
| Capture webcam images for new signs | `python -m signbridge_ml.collect HOLA GRACIAS --count 200` |
| Extract landmarks from the images | `python -m signbridge_ml.build_dataset --append` |
| Train and evaluate (downloads the public dataset on first run) | `python -m signbridge_ml.train` |
| Export the model to the web app | `python -m signbridge_ml.export_browser` |
| Refresh the stats shown on the landing page | `python -m signbridge_ml.export_web` |
| Desktop version of the app (OpenCV) | `python -m signbridge_ml.app` |

Useful training options: `--public off|compatible|all` and `--min-agreement 0.6`, which control how much public
data is merged. `--models mlp extra_trees random_forest` limits which models are compared.

### Recording the demo video

The demo is produced automatically, with no person on camera:

```bash
npm run dev:web        # keep running in another terminal
npm run demo:record    # writes apps/landing/public/demo/signbridge-demo.mp4 and poster.jpg
```

[`record.mjs`](tools/demo-video/record.mjs) opens the app in Microsoft Edge with `?virtual`. A virtual signer
([`virtualSigner.ts`](apps/web/src/lib/virtualSigner.ts)) performs real sign shapes from the training data, and
the model, recogniser, chat, read-aloud and voice-to-sign all run live. Windows neural voices (Pablo, Laura;
[`tts.ps1`](tools/demo-video/tts.ps1)) speak the lines offline. The one scripted input is speech recognition:
the hearing person's lines are delivered to the app as the browser's recogniser would. The virtual signer skips
MediaPipe hand tracking, since it already knows where its landmarks are.

`/app/?virtual` also lets anyone try the app without a webcam. To record a real conversation instead, use the
app's **Grabar demo** button and `python tools/demo-video/publish.py path/to/video.mp4`.

## Limitations

I'd rather state these plainly than hide them:

- **Small vocabulary.** 63 signs from a local recording session, signed by a small number of people. Accuracy
  on new signers is measured only for the 11 letters with public data, not for the phrases and numbers.
- **Static hand shapes.** The model reads a single frame, so signs defined by movement, facial expression or two hands
  are out of scope for now. The signs shown to the deaf person are hand-shape diagrams, not animations.
- **Speech recognition** uses the browser's online service and works in Chrome and Edge only.

## Roadmap

- Sequence models over landmark streams to support signs with movement
- A larger, consented dataset with more signers, and per-signer evaluation
- Mobile support and video calls
- An open-source licence and contribution guide

## Acknowledgements

- [ASLNow! fingerspelling dataset](https://huggingface.co/datasets/sid220/asl-now-fingerspelling) by sid220 (MIT licence)
- [MediaPipe](https://ai.google.dev/edge/mediapipe) Hand Landmarker by Google (Apache 2.0)
- The audience and organisers of the UNI Mathematics Fair, Juigalpa, where the first prototype was shown

## Author

**Elmer Urbina**, developer from Nicaragua · [GitHub](https://github.com/elmerurbina)

## Deploying to Vercel

[`vercel.json`](vercel.json) deploys the repository as one Vercel project with three
[services](https://vercel.com/docs/services):

| Path | Service | Source |
|---|---|---|
| `/` | landing page (Astro) | `apps/landing` |
| `/app/` | live conversation app (Vite) | `apps/web` |
| `/api/`, `/admin/` | REST API (Django) | `apps/api` |

Import the repository in Vercel with the root directory left at the repository root. In production, set
`DJANGO_SECRET_KEY` in the project's environment variables (and optionally `DJANGO_ALLOWED_HOSTS` for a custom
domain). The API uses a temporary SQLite database on Vercel, since it stores nothing yet.
