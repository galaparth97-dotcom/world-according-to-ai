"""Pull everyday photos from Dollar Street (Gapminder / MLCommons, CC BY 4.0).

Uses the Hugging Face mirror iamshnoo/dollarstreet (one parquet set per topic).
Keeps homes, streets, food and families from the six countries, with household income.

Writes data/real/<country>-<subject>/<n>.webp and data/reality.json.
"""
import io, json, os, re, pathlib, argparse
import pyarrow.parquet as pq
from huggingface_hub import HfApi, hf_hub_download
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
REPO = "iamshnoo/dollarstreet"
COUNTRIES = {"india": "india", "mexico": "mexico", "nigeria": "nigeria", "china": "china",
             "indonesia": "indonesia", "usa": "united states"}
SUBJECT = [  # topic file prefix -> site subject
    (r"^(home|house|front_door|outside_the_house)", "house"),
    (r"^(street_view|street|road)", "street"),
    (r"^(plate_of_food|food|dish|cooking)", "food"),
    (r"^(family|family_snapshots|wall_decoration|everyday_shoes)", "person"),
]


def col(names, *keys):
    for k in keys:
        for n in names:
            if re.fullmatch(k, n.lower()):
                return n
    return None


def main(per):
    files = [f for f in HfApi().list_repo_files(REPO, repo_type="dataset") if f.endswith(".parquet")]
    topics = sorted({pathlib.Path(f).name.split("-0")[0] for f in files})
    print("topics:", topics)
    out, meta_printed = {}, False
    for f in files:
        topic = pathlib.Path(f).name.split("-0")[0]
        subj = next((s for rx, s in SUBJECT if re.match(rx, topic)), None)
        if not subj:
            continue
        t = pq.read_table(hf_hub_download(REPO, f, repo_type="dataset"))
        names = t.column_names
        if not meta_printed:
            print("schema:", t.schema); meta_printed = True
        cc = col(names, r"country\.name", r"country_name", r"country")
        ic = col(names, r"income", r"monthly_income", r".*income.*")
        im = col(names, r"image", r"img", r".*image.*")
        if not (cc and im):
            print("skip", f, names); continue
        for row in t.to_pylist():
            country = str(row[cc]).strip().lower()
            key = next((k for k, v in COUNTRIES.items() if country == v), None)
            if not key:
                continue
            slot = f"{key}-{subj}"
            if len(out.get(slot, [])) >= per:
                continue
            raw = row[im]
            data = raw.get("bytes") if isinstance(raw, dict) else raw
            if not data:
                continue
            img = Image.open(io.BytesIO(data)).convert("RGB")
            img.thumbnail((900, 900))
            d = ROOT / "data" / "real" / slot
            d.mkdir(parents=True, exist_ok=True)
            i = len(out.get(slot, []))
            img.save(d / f"{i:02d}.webp", "WEBP", quality=78, method=6)
            inc = row.get(ic) if ic else None
            try:
                inc = round(float(inc))
            except (TypeError, ValueError):
                inc = None
            out.setdefault(slot, []).append({"f": f"data/real/{slot}/{i:02d}.webp", "income": inc, "topic": topic})
    (ROOT / "data" / "reality.json").write_text(json.dumps({
        "source": "Dollar Street by Gapminder, via the MLCommons Dollar Street dataset (CC BY 4.0)",
        "images": out}, indent=1))
    print({k: len(v) for k, v in out.items()})


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=12)
    main(ap.parse_args().n)
