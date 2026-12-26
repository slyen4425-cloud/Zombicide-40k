"""Verified candidate for the existing publisher; no runtime activation."""
import argparse, hashlib, io, json, pathlib, urllib.request, zipfile, copy
from PIL import Image, ImageChops, ImageDraw, ImageFilter
def sha(x): return hashlib.sha256(x).hexdigest()
def verify(raw,item):
    assert len(raw)==item["bytes"] and sha(raw)==item["sha256"], item
def read_member(archive,member):
    """`a.zip!b.webp` reads b.webp from the ZIP a.zip nested in the source ZIP."""
    *outer,last=member.split("!")
    for part in outer: archive=zipfile.ZipFile(io.BytesIO(archive.read(part)))
    return archive.read(last)
def sheet_frames(im,item):
    """A master sprite sheet (PNG, row-major grid) becomes square frames: each
    cell is centred, never cropped or resized, on a transparent square."""
    cols,rows=item["sheetGrid"]; w,h=item["sheetFrameSize"]; size=item["frameSize"]
    assert list(im.size)==item["sourceSize"]==[cols*w,rows*h] and item["frames"]<=cols*rows
    assert size>=max(w,h)
    sheet=im.convert("RGBA"); frames=[]
    for n in range(item["frames"]):
        r,c=divmod(n,cols)
        cell=sheet.crop((c*w,r*h,c*w+w,r*h+h))
        assert cell.getchannel("A").getbbox() and cell.getchannel("A").getextrema()[0]<255
        square=Image.new("RGBA",(size,size)); square.paste(cell,((size-w)//2,(size-h)//2)); frames.append(square)
    return frames
def medallion(im,item):
    """A round icon on a transparent sheet: keep only the piece holding `seed`
    (stray pixels are dropped), centre it on a square and size it to 512."""
    alpha=im.getchannel("A")
    mask=alpha.point(lambda v:255 if v>16 else 0)
    seed=tuple(item["seed"]); assert mask.getpixel(seed)==255
    ImageDraw.floodfill(mask,seed,128)
    piece=mask.point(lambda v:255 if v==128 else 0)
    cut=im.copy(); cut.putalpha(ImageChops.multiply(alpha,piece.filter(ImageFilter.MaxFilter(3))))
    cut=cut.crop(piece.getbbox()); side=max(cut.size)+8
    square=Image.new("RGBA",(side,side)); square.paste(cut,((side-cut.width)//2,(side-cut.height)//2))
    return square.resize((512,512),Image.Resampling.LANCZOS)
GOLEM_ROLES=("model","icon","idle","movement","attack","special-attack","ko")
NEW_ANIMATED_CREATURES={"manteor":("release-v1",("idle","movement","attack","flight")),
    "ephemus":("release-v1",("idle","movement","attack")),
    **{c:("release-v1",("movement","attack","ko")) for c in ("gemmor","lumilo","scarabacier","selachombre","sylvorne","veuve-jaune")},
    "gorice":("release-v1",("movement","attack","ko","channel","channel-end")),
    **{c:("release-v9",("movement","attack","ko")) for c in ("ailevent","heriplante","maraileron","chat-mystique","cheval-de-feu","venombre","pourpre")},
    "gravok":("release-v1",GOLEM_ROLES),"astrolithe":("release-v1",GOLEM_ROLES),"fonderak":("release-v1",GOLEM_ROLES)}
def prepare(pin,catalog,out,verify_existing=False):
    out.mkdir(parents=True,exist_ok=False)
    sources={}
    for s in pin["sources"]:
        with urllib.request.urlopen(s["url"],timeout=120) as r: raw=r.read(s["bytes"]+1)
        verify(raw,s)
        sources[s["name"]]=zipfile.ZipFile(io.BytesIO(raw)) if s["name"].endswith(".zip") else raw
    candidate=copy.deepcopy(catalog)
    byid={a["id"]:a for a in candidate["assets"]}
    old={a["id"]:a for a in catalog["assets"]}
    assert len(byid)==len(candidate["assets"])
    report=[]
    for item in pin["media"]:
        source=sources[item["archive"]]
        raw=read_member(source,item["member"]) if item["member"] else source
        verify(raw,item)
        mode=item["transport"]; role=item["role"]; view=item["view"]
        with Image.open(io.BytesIO(raw)) as im:
            if mode=="ready-strip":
                # The Release already holds the finished strip: one row of square frames.
                size=item["frameSize"]; count=item["frames"]
                assert getattr(im,"n_frames",1)==1 and list(im.size)==item["sourceSize"]==[size*count,size]
                sheet=im.convert("RGBA")
                for n in range(count):
                    alpha=sheet.crop((n*size,0,n*size+size,size)).getchannel("A")
                    assert alpha.getbbox() and alpha.getextrema()[0]<255
            elif mode=="sheet":
                frames=sheet_frames(im,item); durations=[item["frameMs"]]*len(frames)
            else:
                assert getattr(im,"n_frames",1)==item["frames"]
                if "sourceSize" in item: assert list(im.size)==item["sourceSize"]
                frames=[]; durations=[]
                for n in range(item["frames"]):
                    im.seek(n); im.load()
                    f=im.convert("RGBA")
                    assert f.getchannel("A").getbbox() and f.getchannel("A").getextrema()[0]<255
                    frames.append(f); durations.append(im.info.get("duration"))
            # KO holds its last drawing longer; animated exports alternate 62/63 ms.
            timed=durations[:-1] if role=="ko" else durations
            # "sample" lists the source frames kept, in order, on a uniform timeline.
            if "sample" in item: frames=[frames[n] for n in item["sample"]]
            elif item.get("frameMs"): assert all(abs(t-item["frameMs"])<=1 for t in timed)
        rel="capture/creatures/"+item["creature"]+(("/"+item["release"]+"/") if "release" in item else {"voltige":"/release-v3/","cheval-de-feu":"/release-v8/","manteor":"/release-v1/","gravok":"/release-v1/","ephemus":"/release-v1/","astrolithe":"/release-v1/","fonderak":"/release-v1/",**{c:"/release-v1/" for c in ("gemmor","gorice","lumilo","scarabacier","selachombre","sylvorne","veuve-jaune","heriplante","pourpre")}}.get(item["creature"],"/release-v2/"))+role+"-"+view+("-strip" if mode in ("strip","ready-strip") else "")+".webp"
        dest=out/"assets/library"/rel
        dest.parent.mkdir(parents=True,exist_ok=True)
        assert not dest.exists()
        if mode=="native":
            dest.write_bytes(raw)
            resource={"file":rel,"format":"animated-image","mime":"image/webp","frameCount":1,"playbackMode":"once" if role in ("ko","attack") else "loop"}
        elif mode=="sheet":
            # Same consumer contract as "native": one animated WebP, square frame.
            frames[0].save(dest,format="WEBP",save_all=True,append_images=frames[1:],duration=item["frameMs"],loop=0,lossless=True,method=4,exact=False)
            resource={"file":rel,"format":"animated-image","mime":"image/webp","frameCount":1,"playbackMode":"once" if role in ("ko","attack") else "loop"}
        elif mode=="ready-strip":
            dest.write_bytes(raw)
            resource={"file":rel,"format":"sprite-strip","mime":"image/webp","frameCount":item["frames"],"frameMs":item["frameMs"],"playbackMode":"loop" if role=="movement" else "once"}
        elif mode=="strip":
            size=item["frameSize"]; assert size*len(frames)<=16383
            image=Image.new("RGBA",(size*len(frames),size))
            for n,f in enumerate(frames):
                if f.size!=(size,size):
                    if f.width!=f.height:
                        # Non-square source (e.g. 768x512): fit without distortion, centred on a transparent square.
                        ratio=min(size/f.width,size/f.height)
                        g=f.resize((max(1,round(f.width*ratio)),max(1,round(f.height*ratio))),Image.Resampling.LANCZOS)
                        canvas=Image.new("RGBA",(size,size)); canvas.paste(g,((size-g.width)//2,(size-g.height)//2)); f=canvas
                    else: f=f.resize((size,size),Image.Resampling.LANCZOS)
                image.paste(f,(n*size,0))
            if "quality" in item: image.save(dest,format="WEBP",quality=item["quality"],alpha_quality=100,method=4,exact=False)
            else: image.save(dest,format="WEBP",lossless=True,method=4,exact=True)
            resource={"file":rel,"format":"sprite-strip","mime":"image/webp","frameCount":len(frames),"frameMs":item["frameMs"],"playbackMode":item.get("playbackMode") or ("loop" if role in ("movement","flight") else "hold-last" if role=="ko" else "once")}
        else:
            image=frames[0]
            if mode=="medallion": image=medallion(image,item)
            if mode=="model":
                image.thumbnail((480,480),Image.Resampling.LANCZOS)
                square=Image.new("RGBA",(512,512)); square.paste(image,((512-image.width)//2,(512-image.height)//2)); image=square
            assert image.size==(512,512)
            image.save(dest,format="WEBP",lossless=True,method=4,exact=True)
            resource={"file":rel,"mime":"image/webp"}
        with Image.open(dest) as check:
            assert check.size==((item["frameSize"]*len(item.get("sample",range(item["frames"]))),item["frameSize"]) if mode=="strip" else tuple(item["sourceSize"]) if mode=="ready-strip" else (item["frameSize"],item["frameSize"]) if mode=="sheet" else tuple(item.get("sourceSize",(512,512))) if mode=="native" else (512,512))
            assert getattr(check,"n_frames",1)==(item["frames"] if mode in ("native","sheet") else 1)
        if item["activate"]:
            if item["id"] not in byid:
                assert not verify_existing and (role=="ko" or (item["creature"]=="voltige" and role in ("attack","movement")) or role in NEW_ANIMATED_CREATURES.get(item["creature"],(None,()))[1])
                row={"id":item["id"],"label":"","assetType":"sprite","mediaType":"image","category":"creature","tags":["capture","creature",item["creature"],role,"animated",view],"source":{},"resource":{},"compatibility":{"uses":["combat","capture"]}}
                if role in ("model","icon"):
                    row["tags"]=["capture","creature",item["creature"],"icon" if role=="icon" else view]
                    if role=="icon": row["assetType"],row["category"]="portrait","ui"
                candidate["assets"].append(row)
                byid[item["id"]]=row
                candidate["counts"]["assets"]+=1
                candidate["counts"]["portraits" if role=="icon" else "sprites"]+=1
            row=byid[item["id"]]
            if verify_existing:
                assert row["resource"]==resource, "Canonical resource differs: "+item["id"]
            else:
                assert row["resource"].get("file")!=rel
            row["resource"]=resource
            row["label"]=item.get("label") or ({"braisombre":"Dracendre V2","golem-moussu":"Moussados V2","voltige":"Voltige V3","cheval-de-feu":"Polocendre V8","manteor":"Manteor V1","gravok":"Gravok V1","ephemus":"Ephemus V1","astrolithe":"Astrolithe V1","fonderak":"Fonderak V1","gemmor":"Gemmor V2","gorice":"Gorice V2","lumilo":"Lumilo V2","scarabacier":"Scarabacier V2","selachombre":"Sélachombre V2","sylvorne":"Sylvorne V2","veuve-jaune":"Veuve jaune V2"}[item["creature"]])+" — "+{"special-attack":"attaque spéciale"}.get(role,role)+" "+view
            row["source"]={"scope":"pack","packId":"capture","author":"GenSrpG","license":"project-internal"}
            row.pop("validationSource",None)
        proof={"id":item["id"],"activeCandidate":item["activate"],"sourceSha256":item["sha256"],"resource":resource,"sha256":sha(dest.read_bytes()),"bytes":dest.stat().st_size,"previousFile":old.get(item["id"],{}).get("resource",{}).get("file")}
        report.append(proof)
        print(json.dumps(proof,ensure_ascii=False),flush=True)
    changed={x["id"] for x in report if x["activeCandidate"]}
    assert set(old)<=set(byid)
    assert set(byid)-set(old)<=changed
    assert all(byid[k]==old[k] for k in byid.keys()-changed)
    if verify_existing:
        assert all(byid[k]==old[k] for k in changed), "Canonical catalog metadata differs"
    else:
        assert all(k not in old or byid[k]!=old[k] for k in changed)
    assert len(changed)==sum(x["activeCandidate"] for x in report)
    paths={a["resource"].get("file") for a in candidate["assets"]}
    if not verify_existing:
        assert all(x["previousFile"] not in paths for x in report if x["activeCandidate"] and x["previousFile"] is not None)
    (out/"candidate-catalog.json").write_text(json.dumps(candidate,ensure_ascii=False,indent=2)+"\n")
    (out/"media-proof.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    print("CANDIDATE_VERIFIED",len(changed),"stable-ID replacements;",len(report)-len(changed),"not activated")
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--pin",type=pathlib.Path,required=True)
    p.add_argument("--catalog",type=pathlib.Path,required=True)
    p.add_argument("--out",type=pathlib.Path,required=True)
    p.add_argument("--verify-existing",action="store_true")
    a=p.parse_args()
    prepare(json.loads(a.pin.read_text()),json.loads(a.catalog.read_text()),a.out,a.verify_existing)
