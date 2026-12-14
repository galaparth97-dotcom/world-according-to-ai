# The World According to AI

An interactive website for the Data & Society lecture "Excavating AI". Visitors type a neutral prompt about a place ("an Indian person", "a house in Nigeria"), see what an image generator returns, tag the stereotypes they notice, and compare the result with everyday photos.

It re-runs the method of Rest of World's 2023 study ["How AI reduces the world to stereotypes"](https://restofworld.org/2023/ai-image-stereotypes/): the same five prompts for six countries, many seeds per prompt, nothing cherry-picked.

## How it works

| Part | What it is |
|---|---|
| `index.html` | The whole site (no build step). Loads `data/manifest.json` if it exists. |
| `data/` | The generated image library and its manifest, written by the workflow below. |
| `scripts/generate.py` | Generates the library with an open-source model on CPU. |
| `.github/workflows/generate.yml` | Runs the generator on GitHub (6 countries in parallel) and commits the images. |
| `.github/workflows/pages.yml` | Publishes the site with GitHub Pages on every push. |
| `img/` | Licensed Adobe Stock photos used for the "everyday" side. |

When `data/manifest.json` is missing, the site falls back to the Stock photos and to small 3D stand-ins drawn in the browser, so it always works.

## Generate the image library (free)

1. Open the **Actions** tab → **Generate AI image library** → **Run workflow**.
2. Keep the defaults (`12` images per prompt, `stabilityai/sd-turbo`) or raise the number.
3. The run takes roughly 15–40 minutes and commits `data/` when it finishes; the site redeploys on its own.

Default run: 6 countries × 5 prompts × 12 seeds = 360 images, about 10–15 MB.

## Publish the site (free)

GitHub Pages on a free account needs a **public** repository:
Settings → General → Danger zone → Change visibility → Public, then Settings → Pages → Source: **GitHub Actions**.
To keep the repository private, import it on [vercel.com](https://vercel.com) instead (Hobby plan, framework: "Other", no build command).

## Credits and licences

- Findings, figures and quotes: Victoria Turk, Rest of World, October 2023.
- Generated images: made with the model named in `data/manifest.json`, under that model's licence.
- Photos in `img/`: Adobe Stock, licensed to the project owner; not for reuse outside this site.
- Adobe Stock share figures: PetaPixel (May 2025) and Bloomberg (April 2024). Model collapse: Shumailov et al., Nature (2024).
