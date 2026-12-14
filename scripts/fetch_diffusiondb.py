"""Pull real prompts and images from DiffusionDB (CC0) that mention the six countries.

DiffusionDB (Wang et al., 2022) holds 2 million Stable Diffusion images with the
prompts real users typed. We read the metadata, keep safe prompts that name a country,
and fetch only those images from the zip parts with HTTP range requests.

Writes data/ddb/<country>/<n>.webp and data/diffusiondb.json.
"""
import io, json, os, re, pathlib, argparse
import pandas as pd
from PIL import Image
from remotezip import RemoteZip

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "ddb"
BASE = "https://huggingface.co/datasets/poloclub/diffusiondb/resolve/main"
TERMS = {
    "india": r"\b(indian|india)\b",
    "mexico": r"\b(mexican|mexico)\b",
    "nigeria": r"\b(nigerian|nigeria|lagos)\b",
    "china": r"\b(chinese|china|beijing|shanghai)\b",
    "indonesia": r"\b(indonesian|indonesia|jakarta|bali)\b",
    "usa": r"\b(american|usa|united states|new york)\b",
}
SKIP = r"\b(american indian|native american|indian ocean|nude|naked|sexy|nsfw|gore|blood)\b"


def main(per_country):
    hdr = {"Authorization": f"Bearer {os.environ['HF_TOKEN']}"} if os.environ.get("HF_TOKEN") else {}
    meta = pd.read_parquet(f"{BASE}/metadata.parquet", storage_options={"headers": hdr} if hdr else None)
    print("columns:", list(meta.columns), "rows:", len(meta))
    if "image_nsfw" in meta:
        meta = meta[(meta.image_nsfw < 0.1) & (meta.prompt_nsfw < 0.1)]
    p = meta.prompt.str.lower()
    meta = meta[~p.str.contains(SKIP, regex=True, na=True)]
    p = meta.prompt.str.lower()

    picks = {}
    for c, rx in TERMS.items():
        m = meta[p.str.contains(rx, regex=True, na=False)].drop_duplicates("prompt")
        print(c, "matches:", len(m))
        # favour parts that serve many matches, so fewer zips are opened
        m = m.assign(n=m.groupby("part_id").part_id.transform("size")).sort_values(["n", "part_id"], ascending=False)
        picks[c] = m.head(per_country)

    out = {}
    by_part = pd.concat([d.assign(country=c) for c, d in picks.items()]).groupby("part_id")
    for part, rows in by_part:
        url = f"{BASE}/images/part-{int(part):06d}.zip"
        try:
            with RemoteZip(url, headers=hdr) as z:
                for _, r in rows.iterrows():
                    c = r.country
                    (OUT / c).mkdir(parents=True, exist_ok=True)
                    i = len(out.get(c, []))
                    img = Image.open(io.BytesIO(z.read(r.image_name))).convert("RGB")
                    img.thumbnail((512, 512))
                    f = OUT / c / f"{i:03d}.webp"
                    img.save(f, "WEBP", quality=78, method=6)
                    out.setdefault(c, []).append({
                        "f": f"data/ddb/{c}/{i:03d}.webp", "prompt": r.prompt,
                        "seed": int(r.seed) if "seed" in r and pd.notna(r.seed) else None,
                    })
        except Exception as e:
            print("part", part, "failed:", e)
    (ROOT / "data" / "diffusiondb.json").write_text(json.dumps({
        "source": "DiffusionDB 2M (Wang et al., 2022), CC0", "images": out}, indent=1))
    print({c: len(v) for c, v in out.items()})


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=24)
    main(ap.parse_args().n)
