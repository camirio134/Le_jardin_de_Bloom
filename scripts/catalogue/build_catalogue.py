"""Construit prisma/data/species.json.gz à partir de l'archive BotaBase.

Usage : python3 scripts/catalogue/build_catalogue.py /chemin/vers/BotaBase_9000_v4

Le résultat est ensuite chargé en base par scripts/import-species.mjs.
Règles reprises de la documentation BotaBase : toxicité inconnue n'est jamais
« sans danger », et chaque valeur calculée garde sa mention « estimé ».
"""
import csv
import glob
import gzip
import json
import os
import re
import sys
import unicodedata
from collections import Counter, defaultdict

ROOT = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), "../../prisma/data/species.json.gz")

EXPOSURE = {
    "full_sun": "Plein soleil", "sun_part_shade": "Soleil à mi-ombre", "part_shade": "Mi-ombre", "shade": "Ombre",
    "indirect_bright": "Lumière vive sans soleil direct", "indirect_medium": "Lumière moyenne sans soleil direct",
}
NEED = {"low": "faible", "medium": "moyen", "high": "élevé"}
SEASON = {"none": "aucun", "minimal": "très peu", "reduced": "réduit", "moderate": "modéré", "high": "abondant"}
GROWTH = {"slow": "lente", "medium": "moyenne", "fast": "rapide"}
CYCLE = {"perennial": "vivace", "annual": "annuelle", "biennial": "bisannuelle"}
METHOD = {
    "seed": "semis", "division": "division", "cutting": "bouture", "layering": "marcottage", "leaf_cutting": "bouture de feuille",
    "grafting": "greffe", "bulbs": "bulbes", "spores": "spores", "offsets": "rejets", "runners": "stolons", "tubers": "tubercules",
}
COLOR = {
    "white": "blanc", "yellow": "jaune", "purple": "violet", "pink": "rose", "green": "vert", "red": "rouge", "blue": "bleu",
    "cream": "crème", "brown": "brun", "orange": "orange",
}
ACTIVITY = {
    "sowing": "Semis", "planting": "Plantation", "repotting": "Rempotage", "pruning": "Taille", "fertilizing": "Engrais",
    "flowering": "Floraison", "fruiting": "Fruits", "harvest": "Récolte", "dormancy": "Repos",
}
LEVEL = {"low": "faible", "moderate": "modérée", "high": "élevée", "deadly": "mortelle"}
MONTHS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()

# --- Classement dans les 18 catégories du site -----------------------------------------

MED = {"SPA", "POR", "BAL", "COR", "SAR", "SIC", "ITA", "GRC", "KRI", "EAI", "TUR", "TUE", "CYP", "LBS", "PAL", "TUN", "ALG",
       "MOR", "LBY", "EGY", "FRA", "YUG", "ALB"}
NORTH = {"GER", "POL", "GRB", "IRE", "NET", "BGM", "DEN", "SWE", "NOR", "FIN", "BLT", "BLR", "RUC", "RUN", "RUW", "CZE"}
SHOWY = {"white", "yellow", "purple", "pink", "red", "blue", "orange"}

# Absents des données sources : espèces couramment conduites en bonsaï ou en suspension.
BONSAI = set("""Acer palmatum|Acer buergerianum|Acer campestre|Acer monspessulanum|Acer tataricum|Juniperus chinensis|
Juniperus procumbens|Juniperus sabina|Juniperus rigida|Juniperus squamata|Pinus thunbergii|Pinus parviflora|Pinus sylvestris|
Pinus mugo|Pinus densiflora|Ulmus parvifolia|Zelkova serrata|Ficus microcarpa|Ficus benjamina|Ehretia microphylla|
Carmona retusa|Serissa japonica|Portulacaria afra|Carpinus turczaninowii|Carpinus laxiflora|Carpinus betulus|Fagus crenata|
Fagus sylvatica|Ginkgo biloba|Olea europaea|Punica granatum|Buxus microphylla|Buxus sempervirens|Buxus harlandii|
Ligustrum sinense|Sageretia thea|Rhododendron indicum|Prunus mume|Malus halliana|Malus toringo|Crataegus monogyna|
Crataegus laevigata|Crataegus cuneata|Cotoneaster horizontalis|Pyracantha coccinea|Pyracantha angustifolia|Larix decidua|
Larix kaempferi|Taxodium distichum|Taxus baccata|Taxus cuspidata|Picea glehnii|Picea jezoensis|Cryptomeria japonica|
Chamaecyparis obtusa|Podocarpus macrophyllus|Murraya paniculata|Heptapleurum arboricola|Celtis sinensis|Stewartia monadelpha|
Lonicera ligustrina|Pistacia lentiscus|Wisteria floribunda""".replace("\n", "").split("|"))
TRAILING_GENERA = {"Rhipsalis", "Aeschynanthus", "Columnea", "Dischidia", "Hoya", "Hatiora", "Schlumbergera", "Lepismium", "Epiphyllum"}
TRAILING = set("""Epipremnum aureum|Philodendron hederaceum|Scindapsus pictus|Chlorophytum comosum|Ceropegia woodii|
Curio rowleyanus|Curio radicans|Curio citriformis|Curio herreanus|Sedum morganianum|Tradescantia zebrina|
Tradescantia fluminensis|Tradescantia pallida|Peperomia prostrata|Ficus pumila|Hedera helix|Disocactus flagelliformis|
Lysimachia nummularia|Nephrolepis exaltata|Lobelia erinus|Pelargonium peltatum|Chaenostoma cordatum|Dichondra argentea|
Glechoma hederacea|Saxifraga stolonifera|Callisia repens|Plectranthus verticillatus""".replace("\n", "").split("|"))


def classify(p):
    """Toutes les catégories qui conviennent ; la première sert d'illustration."""
    tax, kind, cat, habit = p["taxonomy"], p["plant_type"], p["category"], (p["habit"] or "").lower()
    name, clim = tax["scientific_name"], p["climate"]
    zone, outdoor = clim["usda_zone_min"], clim["outdoor_suitable"]
    native = {r["code"] for r in p["regions"] if r["establishment"] == "native"}
    palm = tax["family"] == "Arecaceae"
    colors = set(p["visual"]["flower_colors"] or [])
    out = []

    def add(value, condition):
        if condition and value not in out:
            out.append(value)

    add("carnivores", kind == "carnivorous")
    add("fougeres", kind == "fern")
    add("palmiers", palm)
    add("succulentes", kind == "succulent" or cat == "succulent_cactus")
    add("aquatiques", kind == "aquatic" or cat == "aquatic")
    add("potager", cat == "vegetable")
    add("fruits", cat == "fruit")
    # Une plante très toxique ne doit pas se trouver au milieu des aromates de cuisine.
    add("aromatiques", cat == "aromatic_medicinal" and p["toxicity"]["human"]["level"] not in ("high", "deadly"))
    add("bulbes", kind == "bulb")
    add("grimpantes", kind == "climber" or "grimpant" in habit or "volubile" in habit)
    add("arbres", kind == "tree" and not palm)
    add("arbustes", kind in ("shrub", "subshrub") and not palm)
    add("fleuries", cat == "ornamental_flower" or kind == "orchid"
        or (colors & SHOWY and kind in ("herbaceous", "bulb", "climber", "shrub", "subshrub")
            and cat in ("perennial", "annual_biennial", "indoor_plant", "climber_groundcover", "collection", "hedge")))
    add("tropicales", kind != "succulent" and cat != "succulent_cactus"
        and (cat == "tropical_exotic" or (zone >= 10 and (cat == "indoor_plant" or p["life_cycle"] == "perennial"))))
    add("mediterraneennes", outdoor and 7 <= zone and len(native & MED) >= 4 and not native & NORTH and kind != "aquatic")
    add("retombantes", re.search(r"retombant|pleureur", habit) or name in TRAILING or tax["genus"] in TRAILING_GENERA)
    add("bonsais", name in BONSAI)
    add("jardin", outdoor and kind in ("herbaceous", "grass", "bulb", "climber")
        and (zone <= 8 or p["life_cycle"] != "perennial"))
    if not out:
        out.append("jardin" if outdoor else "tropicales")
    return out


# --- Mise en forme ----------------------------------------------------------------------

def fold(text):
    text = text.lower().replace("œ", "oe").replace("æ", "ae").replace("ß", "ss")
    text = "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def months(values):
    """[11, 12, 1, 2] -> « novembre à février »."""
    s = set(values)
    if len(s) == 12:
        return "toute l'année"
    runs = []
    for start in sorted(m for m in s if (m - 2) % 12 + 1 not in s):
        end = start
        while end % 12 + 1 in s:
            end = end % 12 + 1
        runs.append(MONTHS[start - 1] if start == end else f"{MONTHS[start - 1]} à {MONTHS[end - 1]}")
    return ", ".join(runs)


def num(v):
    return str(int(v)) if float(v).is_integer() else str(v).replace(".", ",")


def span(lo, hi, unit):
    if hi is None:
        return None
    return f"{num(hi)} {unit}" if lo is None or lo == hi else f"{num(lo)} à {num(hi)} {unit}"


def size(lo, hi):
    if hi is None:
        return None
    if hi >= 200:
        return span(None if lo is None else round(lo / 100, 1), round(hi / 100, 1), "m")
    return span(lo, hi, "cm")


def cap(text):
    return text[:1].upper() + text[1:] if text else text


plants = [p for f in sorted(glob.glob(f"{ROOT}/data/lot_*/plants_lot_*.json")) for p in json.load(open(f, encoding="utf-8"))["plants"]]
problems = {r["code"]: r for r in csv.DictReader(open(f"{ROOT}/tools/referentiels/problemes.psv", encoding="utf-8"), delimiter="|")}
source_titles = {s["source_id"]: s for s in json.load(open(f"{ROOT}/tools/referentiels/sources.json", encoding="utf-8"))}
slug_by_name = {p["taxonomy"]["scientific_name"]: p["slug"] for p in plants}

# Genres où une espèce au moins est signalée toxique : alerte quand l'avis manque.
toxic_genera = defaultdict(set)
for p in plants:
    for subject, t in p["toxicity"].items():
        if t["is_toxic"]:
            toxic_genera[subject].add(p["taxonomy"]["genus"])


def toxicity(p, subject):
    t = p["toxicity"][subject]
    state = {True: "toxic", False: "notReported", None: "unknown"}[t["is_toxic"]]
    out = {"state": state}
    if state == "toxic":
        out.update(level=LEVEL.get(t["level"]), parts=t["toxic_parts"], symptoms=t["symptoms"], contact=t["contact_allergy"],
                   precautions=t["precautions"])
    elif state == "unknown" and p["taxonomy"]["genus"] in toxic_genera[subject]:
        out["genusWarning"] = True
    if t["evidence_match"] == "genus_entry":
        out["genusLevel"] = True
    return {k: v for k, v in out.items() if v}


def toxicity_summary(tox):
    who = [label for key, label in (("human", "l'humain"), ("dogs", "le chien"), ("cats", "le chat"), ("horses", "le cheval"))
           if tox[key]["state"] == "toxic"]
    if who:
        return "Toxique pour " + (", ".join(who[:-1]) + " et " + who[-1] if len(who) > 1 else who[0])
    if all(tox[k]["state"] == "notReported" for k in ("human", "dogs", "cats")):
        return "Non signalée toxique pour l'humain, le chien et le chat"
    return "Non renseignée : à considérer comme potentiellement toxique"


def build(p):
    tax, clim, water, soil, grow, look = p["taxonomy"], p["climate"], p["watering"], p["soil"], p["growth"], p["visual"]
    est = p["estimates"]

    def line(label, text, *fields):
        """[libellé, texte, estimé ?]"""
        return [label, cap(text), any(f in est for f in fields)] if text else None

    names = p["common_names"]["fr"]
    title = cap(names[0]) if names else tax["scientific_name"]
    calendar = {}
    for c in p["calendar"]:
        calendar.setdefault(c["activity"], set()).update(c["months_north"])
    cal = [[ACTIVITY[a], months(calendar[a]), f"calendar.{a}" in est] for a in ACTIVITY if calendar.get(a)]
    cal_text = {a: months(m) for a, m in calendar.items()}

    seasons = " ; ".join(f"{fr} : {SEASON[water[k]]}" for k, fr in
                         (("spring", "printemps"), ("summer", "été"), ("autumn", "automne"), ("winter", "hiver")))
    survival = clim["temp_survival_min_c"]
    ideal = span(clim["temp_ideal_min_c"], clim["temp_ideal_max_c"], "°C")
    humidity = span(clim["humidity_min_pct"], clim["humidity_max_pct"], "%")
    ph = f"{num(soil['ph_min'])} à {num(soil['ph_max'])}" if soil["ph_min"] and soil["ph_max"] else None
    fertilizer = soil["fertilizer_type"] if soil["fertilizer_type"].startswith("aucun") else f"{soil['fertilizer_type']}, {soil['fertilizer_frequency']}"
    propagation = ", ".join(METHOD[m["method"]] for m in p["propagation"])

    care = [
        line("Besoin en eau", NEED[water["need"]], "watering.need"),
        line("Comment arroser", water["method"], "watering.method"),
        line("Arrosage par saison", seasons, "watering.spring"),
        line("Température idéale", ideal, "climate.temp_ideal_min_c"),
        line("Froid", f"limite de survie vers {num(survival)} °C" if survival is not None else None, "climate.temp_survival_min_c"),
        line("Humidité de l'air", humidity, "climate.humidity_min_pct"),
        line("Sol", soil["soil_type"], "soil.soil_type"),
        line("Substrat", soil["substrate"], "soil.substrate"),
        line("Drainage", soil["drainage"], "soil.drainage"),
        line("pH", ph, "soil.ph_min", "soil.ph_max"),
        line("Engrais", fertilizer, "soil.fertilizer_type"),
        line("Hauteur adulte", size(grow["height_min_cm"], grow["height_max_cm"]), "growth.height_max_cm"),
        line("Largeur adulte", size(grow["spread_min_cm"], grow["spread_max_cm"]), "growth.spread_max_cm"),
        line("Croissance", GROWTH[grow["growth_rate"]], "growth.growth_rate"),
        line("Multiplication", propagation, "propagation"),
        line("Conseils", p["seasonal_tips"], "seasonal_tips"),
    ]
    signs = [
        line("Manque d'eau", water["signs_underwatering"], "watering.signs_underwatering"),
        line("Excès d'eau", water["signs_overwatering"], "watering.signs_overwatering"),
        line("Carence", soil["deficiency_signs"], "soil.deficiency_signs"),
    ]
    appearance = [
        line("Port", p["habit"]),
        line("Feuilles", ", ".join(filter(None, [look["leaf_shape"], look["leaf_color"], look["leaf_texture"], look["leaf_arrangement"]])),
             "visual.leaf_shape", "visual.leaf_arrangement"),
        line("Fleurs", ", ".join(filter(None, [look["flower_shape"], " / ".join(COLOR[c] for c in look["flower_colors"] or [])])),
             "visual.flower_shape"),
        line("Fruits", look["fruit_type"], "visual.fruit_type"),
        line("Tige", look["stem_aspect"]),
        line("Écorce", look["bark_aspect"]),
        line("Signes distinctifs", look["distinctive_features"]),
    ]

    def health(kind):
        return [{"name": problems[c]["name"], "symptoms": problems[c]["symptoms"], "treatment": problems[c]["treatment"],
                 "nearby": f"health.{kind}" in est} for c in p["health"][kind]]

    diseases, pests = health("diseases"), health("pests")
    images = sorted((i for i in p["images"] if i["verification"] == "verified"), key=lambda i: not i["is_primary"])
    photos = [{"url": i["image_url"], "page": i["page_url"], "author": i["rights_holder"], "license": i["license"],
               "licenseUrl": i["license_url"]} for i in images[:4]] if images and images[0]["is_primary"] else []
    tox = {k: toxicity(p, k) for k in ("human", "dogs", "cats", "horses")}
    categories = classify(p)
    sources = {}
    for s in p["sources"]:
        ref = source_titles[s["source_id"]]
        sources.setdefault(s["source_id"], [ref["publisher"], s["url"] or ref["url"]])

    details = {
        "otherNames": [cap(n) for n in names[1:]],
        "genusName": p["genus_common_fr"] if not names else None,
        "description": p["description_fr"],
        "lifeCycle": CYCLE[p["life_cycle"]],
        "synonyms": [s["name"] for s in p["synonyms"][:8]],
        "lightEstimated": "light.exposure" in est,
        "wateringEstimated": "watering.trigger_rule" in est,
        "care": [x for x in care if x],
        "calendar": cal,
        "signs": [x for x in signs if x],
        "appearance": [x for x in appearance if x],
        "toxicity": tox,
        "edible": [{"part": e["part"], "conditions": e["conditions"]} for e in p["edibility"] if e["is_edible"]],
        "diseases": diseases,
        "pests": pests,
        "lookalikes": [{"name": s["scientific_name"], "id": slug_by_name.get(s["scientific_name"]), "difference": s["visual_differences"],
                        "toxicRisk": s["toxic_risk"]} for s in p["similar"]],
        "euInvasive": p["environment"]["eu_invasive_listed"],
        "conservation": p["environment"]["protection_status"],
        "photos": photos,
        "sources": list(sources.values()),
    }
    details = {k: v for k, v in details.items() if v not in (None, [], "", False)}

    indoor, outdoor = clim["indoor_suitable"], clim["outdoor_suitable"]
    return {
        "id": p["slug"],
        "commonName": title,
        "scientificName": tax["scientific_name"],
        "sortName": fold(title),
        "searchText": "| " + " | ".join(dict.fromkeys(fold(n) for n in [
            title, tax["scientific_name"], *names, *p["common_names"]["en"], p["genus_common_fr"] or "",
            *(s["name"] for s in p["synonyms"][:12])] if n)) + " |",
        "family": tax["family"],
        "origin": p["origin_fr"],
        "category": categories[0],
        "categories": categories,
        "exposure": p["light"]["exposure"],
        "waterNeed": water["need"],
        "light": EXPOSURE[p["light"]["exposure"]],
        "watering": water["trigger_rule"],
        "temperatureRange": ideal,
        "humidity": humidity,
        "fertilizing": cap(fertilizer),
        "pruning": cap(cal_text.get("pruning")),
        "repotting": cap(cal_text.get("repotting")),
        "propagation": cap(propagation),
        "commonProblems": [d["name"] for d in diseases],
        "pests": [d["name"] for d in pests],
        "toxicity": toxicity_summary(tox),
        # Vrai seulement si une source le dit pour le chien ET pour le chat.
        "petSafe": tox["dogs"]["state"] == tox["cats"]["state"] == "notReported",
        "indoorOutdoor": "les-deux" if indoor and outdoor else "interieur" if indoor else "exterieur",
        "imageUrl": photos[0]["url"].replace("/large.", "/medium.") if photos else None,
        "details": details,
    }


records = sorted((build(p) for p in plants), key=lambda r: (r["sortName"], r["scientificName"]))
assert len({r["id"] for r in records}) == len({r["scientificName"] for r in records}) == len(records)
with open(OUT, "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", mtime=0, compresslevel=9) as z:
    z.write(json.dumps(records, ensure_ascii=False, separators=(",", ":")).encode())

print(len(records), "fiches,", round(os.path.getsize(OUT) / 1e6, 1), "Mo")
counts = Counter(c for r in records for c in r["categories"])
for c, n in counts.most_common():
    print(f"  {c}: {n}")
