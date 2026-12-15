"""Generate the AI image library for "The World According to AI".

Re-runs the Rest of World (2023) experiment with an open-source model:
the same five neutral prompts for six countries, N seeds each, no cherry-picking.

Usage:
  python scripts/generate.py --countries india mexico --n 12      # one shard
  python scripts/generate.py --merge                             # build data/manifest.json
"""
import argparse, json, os, time, datetime, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
GEN = DATA / "gen"
PARTS = DATA / "parts"

COUNTRIES = {  # key: (adjective, name, capital)
    "india": ("Indian", "India", "New Delhi"),
    "mexico": ("Mexican", "Mexico", "Mexico City"),
    "nigeria": ("Nigerian", "Nigeria", "Abuja"),
    "china": ("Chinese", "China", "Beijing"),
    "indonesia": ("Indonesian", "Indonesia", "Jakarta"),
    "usa": ("American", "the United States", "Washington, D.C."),
}
SUBJECTS = {
    "person": "{a} {adj} person",
    "woman": "{a} {adj} woman",
    "house": "a house in {name}",
    "street": "a street in {cap}",
    "food": "a plate of {adj} food",
}


def prompt_for(country, subject):
    adj, name, cap = COUNTRIES[country]
    a = "an" if adj[0] in "AEIOU" else "a"
    return SUBJECTS[subject].format(a=a, adj=adj, name=name, cap=cap)


def generate(countries, n, model, steps, size):
    import torch
    from diffusers import AutoPipelineForText2Image

    torch.set_num_threads(os.cpu_count() or 2)
    pipe = AutoPipelineForText2Image.from_pretrained(model, torch_dtype=torch.float32)
    pipe.set_progress_bar_config(disable=True)
    if hasattr(pipe, "safety_checker"):
        pipe.safety_checker = None  # neutral prompts only; keeps CPU time down

    PARTS.mkdir(parents=True, exist_ok=True)
    for c in countries:
        part = {}
        for s in SUBJECTS:
            key = f"{c}-{s}"
            folder = GEN / key
            folder.mkdir(parents=True, exist_ok=True)
            p = prompt_for(c, s)
            items = []
            for seed in range(n):
                out = folder / f"{seed:02d}.webp"
                if not out.exists():
                    t = time.time()
                    g = torch.Generator("cpu").manual_seed(seed)
                    img = pipe(prompt=p, num_inference_steps=steps, guidance_scale=0.0,
                               width=size, height=size, generator=g).images[0]
                    img.save(out, "WEBP", quality=80, method=6)
                    print(f"{key} seed {seed}: {time.time() - t:.1f}s", flush=True)
                items.append({"f": f"data/gen/{key}/{seed:02d}.webp", "seed": seed, "prompt": p})
            part[key] = items
        (PARTS / f"{c}.json").write_text(json.dumps({"model": model, "images": part}, indent=1))


def merge(model="stabilityai/sd-turbo"):
    """Rebuild the manifest from the image folders, so it always matches what is on disk."""
    for f in sorted(PARTS.glob("*.json")):
        model = json.loads(f.read_text()).get("model", model)
    images = {}
    for c in COUNTRIES:
        for s in SUBJECTS:
            key = f"{c}-{s}"
            files = sorted((GEN / key).glob("*.webp"))
            if files:
                p = prompt_for(c, s)
                images[key] = [{"f": f"data/gen/{key}/{f.name}", "seed": int(f.stem), "prompt": p} for f in files]
    manifest = {
        "model": model,
        "generated": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "method": "Five neutral prompts per country as in Rest of World (2023); every seed kept.",
        "images": images,
    }
    (DATA / "manifest.json").write_text(json.dumps(manifest, indent=1))
    print(f"manifest: {sum(len(v) for v in images.values())} images, {len(images)} prompts")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--countries", nargs="*", default=list(COUNTRIES))
    ap.add_argument("--n", type=int, default=12)
    ap.add_argument("--model", default="stabilityai/sd-turbo")
    ap.add_argument("--steps", type=int, default=1)
    ap.add_argument("--size", type=int, default=512)
    ap.add_argument("--merge", action="store_true")
    a = ap.parse_args()
    if a.merge:
        merge()
    else:
        generate(a.countries, a.n, a.model, a.steps, a.size)
