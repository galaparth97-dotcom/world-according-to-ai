"""Pull everyday photos from Dollar Street (Gapminder / MLCommons, CC BY 4.0).

Uses the Hugging Face mirror iamshnoo/dollarstreet (one parquet set per topic).
Keeps homes, streets, food and families from the six countries, with household income.

Writes data/real/<country>-<subject>/<n>.webp and data/reality.json.
"""
import io, json, os, re, pathlib, argparse, shutil
import pyarrow.parquet as pq
from huggingface_hub import HfApi, hf_hub_download
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
REPO = "iamshnoo/dollarstreet"
COUNTRIES = {"india": "india", "mexico": "mexico", "nigeria": "nigeria", "china": "china",
             "indonesia": "indonesia", "usa": "united states"}
SUBJECT = {  # site subject -> Dollar Street topics, best first
    "house": ["home", "front_door"],
    "street": ["street_view", "street_detail"],
    "food": ["plate_of_food", "table_with_food", "cooking"],
    "person": ["family", "portraits", "family_snapshots", "dinner_guests"],
}
TOPIC2SUBJ = {t: s for s, ts in SUBJECT.items() for t in ts}


def col(names, *keys):
    for k in keys:
        for n in names:
            if re.fullmatch(k, n.lower()):
                return n
    return None


def spread(rows, n):
    """n rows evenly spread from poorest to richest household."""
    rows = sorted(rows, key=lambda r: (r[0] is None, r[0] or 0))
    if n <= 0:
        return []
    if len(rows) <= n:
        return rows
    if n == 1:
        return [rows[len(rows) // 2]]
    return [rows[round(i * (len(rows) - 1) / (n - 1))] for i in range(n)]


def main(per):
    files = [f for f in HfApi().list_repo_files(REPO, repo_type="dataset") if f.endswith(".parquet")]
    cand = {}  # (slot, topic) -> [(income, bytes)]
    for f in files:
        topic = pathlib.Path(f).name.split("-0")[0]
        subj = TOPIC2SUBJ.get(topic)
        if not subj:
            continue
        t = pq.read_table(hf_hub_download(REPO, f, repo_type="dataset"))
        names = t.column_names
        cc = col(names, r"country\.name", r"country_name", r"country")
        ic = col(names, r"income", r"monthly_income", r".*income.*")
        im = col(names, r"image", r"img", r".*image.*")
        if not (cc and im):
            print("skip", f, names); continue
        for row in t.to_pylist():
            key = next((k for k, v in COUNTRIES.items() if str(row[cc]).strip().lower() == v), None)
            if not key:
                continue
            raw = row[im]
            data = raw.get("bytes") if isinstance(raw, dict) else raw
            if not data:
                continue
            try:
                inc = round(float(row.get(ic))) if ic else None
            except (TypeError, ValueError):
                inc = None
            tmp = ROOT / "_tmp" / f"{sum(map(len, cand.values()))}.webp"
            tmp.parent.mkdir(parents=True, exist_ok=True)
            try:
                img = Image.open(io.BytesIO(data)).convert("RGB")
                img.thumbnail((900, 900))
                img.save(tmp, "WEBP", quality=78, method=4)
            except Exception as e:
                print("bad image", e); continue
            cand.setdefault((f"{key}-{subj}", topic), []).append((inc, tmp))
        del t
    out = {}
    for key in COUNTRIES:
        for subj, topics in SUBJECT.items():
            slot, chosen = f"{key}-{subj}", []
            for topic in topics:
                rows = cand.get((slot, topic), [])
                chosen += [(r, topic) for r in spread(rows, per - len(chosen))] if rows else []
                if len(chosen) >= per:
                    break
            d = ROOT / "data" / "real" / slot
            d.mkdir(parents=True, exist_ok=True)
            for old in d.glob("*.webp"):
                old.unlink()
            for i, ((inc, tmp), topic) in enumerate(chosen):
                shutil.copy(tmp, d / f"{i:02d}.webp")
                out.setdefault(slot, []).append({"f": f"data/real/{slot}/{i:02d}.webp", "income": inc, "topic": topic})
    (ROOT / "data" / "reality.json").write_text(json.dumps({
        "source": "Dollar Street by Gapminder, via the MLCommons Dollar Street dataset (CC BY 4.0)",
        "images": out}, indent=1))
    print({k: (len(v), sorted({x["topic"] for x in v})) for k, v in out.items()})


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--n", type=int, default=12)
    main(ap.parse_args().n)
