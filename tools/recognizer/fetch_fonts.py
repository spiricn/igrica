"""Download candidate fonts from google/fonts. Coverage is checked later in build_data.py."""
import json, os, re, sys, urllib.request
FAMS = """caveat neucha pangolin shantellsans balsamiqsans amaticsc badscript kellyslab rubik nunito comfortaa play jura
exo2 roboto opensans ptsans firasans montserrat sourcesans3 ibmplexsans golostext manrope inter commissioner mulish raleway
didactgothic tenorsans cuprum scada oswald yanonekaffeesatz alegreyasans comicrelief sofiasans onest daysone poiretone
caveatbrush mplusrounded1c ubuntu notosans arimo robotocondensed handjet tektur victormono jetbrainsmono ptsansnarrow
philosopher prostoone russoone underdog gabriela marmelad andika istokweb merriweathersans comforter pacifico lobster
robotomono ptmono firacode sourcecodepro overpass geologica unbounded wixmadefortext rubikone sofiasanscondensed
tinos ptserif literata vollkorn cormorantgaramond playfairdisplay lora oldstandardtt""".split()
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "font-fetch"}), timeout=30).read()
n = 0
for fam in FAMS:
    for lic in ("ofl", "apache", "ufl"):
        try: items = json.loads(get(f"https://api.github.com/repos/google/fonts/contents/{lic}/{fam}"))
        except Exception: continue
        ttfs = [x for x in items if x["name"].endswith(".ttf") and "Italic" not in x["name"]]
        # variable font if present, else a light/regular/medium static cut
        pick = [x for x in ttfs if "[" in x["name"]] or [x for x in ttfs if re.search(r"-(Light|Regular|Medium)\.ttf$", x["name"])] or ttfs[:1]
        for x in pick[:3]:
            p = os.path.join(out, f"{fam}__{re.sub(r'[^A-Za-z0-9.-]', '_', x['name'])}")
            if not os.path.exists(p): open(p, "wb").write(get(x["download_url"]))
            n += 1
        break
    else: print("missing", fam)
print("files", n)
