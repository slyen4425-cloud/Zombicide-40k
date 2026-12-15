"""Verify the immutable Veldra Release and materialize only runtime animation derivatives.
No new binaries in Git, no changes to source ZIP, no production activation.
"""
import argparse, hashlib, io, json, pathlib, shutil, statistics, urllib.request, wave, zipfile
from PIL import Image

def sha(data):
    return hashlib.sha256(data).hexdigest()

def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")

def frames_for(raw, item, meta):
    with Image.open(io.BytesIO(raw)) as im:
        w,h,n=item["width"],item["height"],item["frames"]
        if meta.get("layout")=="grid-row-major":
            cols,rows=meta["columns"],meta["rows"]
            assert im.size==(w*cols,h*rows) and cols*rows==n
            result=[im.crop((i%cols*w,i//cols*h,(i%cols+1)*w,(i//cols+1)*h)).convert("RGBA") for i in range(n)]
        else:
            assert im.size==(w,h) and im.n_frames==n
            result=[]
            for i in range(n):
                im.seek(i)
                result.append(im.convert("RGBA"))
        assert all(f.getchannel("A").getbbox() for f in result)
        return result

def materialize(pin, archive, out):
    raw=archive.read_bytes()
    if len(raw)!=pin["bytes"] or sha(raw)!=pin["sha256"]:
        raise ValueError("Release ZIP differs from immutable approved bytes")
    if out.exists():
        raise ValueError("Refuse to overwrite any existing asset directory")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        names=z.namelist()
        expected={i["path"] for i in pin["files"]}|{"manifest.json"}
        assert len(names)==len(set(names)) and set(names)==expected
        assert sum(i.file_size for i in z.infolist())<64*1024*1024
        assert all(not i.is_dir() and not ((i.external_attr>>16)&0o170000)==0o120000 for i in z.infolist())
        assert z.testzip() is None
        manifest=json.loads(z.read("manifest.json"))
        assert manifest["pack_id"]==pin["id"] and manifest["creature_id"]==pin["creatureId"]
        members={m["path"]:m for m in manifest["files"]}
        assert set(members)==expected-{"manifest.json"} and len(members)==len(manifest["files"])
        report=[]
        entries=[]
        out.mkdir(parents=True)
        for item in pin["files"]:
            name=item["path"]; m=members[name]; data=z.read(name)
            assert len(data)==m["bytes"] and sha(data)==m["sha256"], name
            row={"source":name,"sourceSha256":sha(data),"role":item["role"],"view":item["view"],"transport":item["transport"]}
            if item["role"].startswith("audio"):
                with wave.open(io.BytesIO(data),"rb") as sound:
                    row["durationMs"]=round(sound.getnframes()*1000/sound.getframerate())
                report.append(row)
                continue
            frames=frames_for(data,item,m)
            durations=m["frame_durations_ms"]
            assert len(durations)==len(frames) and all(t>0 for t in durations)
            bounds=[f.getchannel("A").point(lambda x:255 if x>32 else 0).getbbox() for f in frames]
            assert all(bounds)
            row.update({"sourceFrames":len(frames),"sourceDurationsMs":durations,"sourceFrameSize":[item["width"],item["height"]],"alphaMedianWidth":statistics.median(b[2]-b[0] for b in bounds),"alphaMedianHeight":statistics.median(b[3]-b[1] for b in bounds)})
            if item["transport"]=="archive":
                report.append(row)
                continue
            role,view=item["role"],item["view"]
            asset_id=f"pack:capture:creature-veldra-{role}-{view}-release-v2"
            prefix="capture/creatures/veldra/release-v2/"
            if item["transport"]=="native":
                rel=prefix+role+"-"+view+pathlib.Path(name).suffix
                destination=out/"assets/library"/rel
                destination.parent.mkdir(parents=True,exist_ok=True)
                destination.write_bytes(data)
                resource={"file":rel,"format":"animated-image","mime":"image/gif" if rel.endswith(".gif") else "image/webp","frameCount":1,"playbackMode":"loop"}
            else:
                # One common square coordinate system without stretching or
                # trimming individual wings. Original bytes stay in Releases.
                size=512
                strip=Image.new("RGBA",(size*len(frames),size))
                for i,frame in enumerate(frames):
                    frame.thumbnail((size,size),Image.Resampling.LANCZOS)
                    strip.paste(frame,(i*size+(size-frame.width)//2,(size-frame.height)//2))
                rel=prefix+role+"-"+view+"-strip.webp"
                destination=out/"assets/library"/rel
                destination.parent.mkdir(parents=True,exist_ok=True)
                strip.save(destination,format="WEBP",lossless=True,method=4,exact=True)
                with Image.open(destination) as check:
                    assert check.size==(size*len(frames),size) and check.n_frames==1
                resource={"file":rel,"format":"sprite-strip","mime":"image/webp","frameCount":len(frames),"frameMs":round(sum(durations)/len(durations)),"playbackMode":"loop" if role=="movement" else "once"}
            row.update({"assetId":asset_id,"file":rel,"bytes":destination.stat().st_size,"sha256":sha(destination.read_bytes()),"resource":resource})
            entries.append({"id":asset_id,"label":f"Veldra V2 - {role} {view}","assetType":"sprite","mediaType":"image","category":"creature","tags":["capture","creature","veldra",role,view],"source":{"scope":"pack","packId":"capture","author":"GenSrpG","license":"project-internal"},"resource":resource,"compatibility":{"uses":["combat","capture","editor"]}})
            report.append(row)
    result={"schema":"gensrpg-release-media-materialized-v1","pack":pin["id"],"archiveSha256":pin["sha256"],"assets":entries,"files":report,"notes":["KO and audio verified but deliberately not activated: separate existing owners required.","Nonuniform attack-back timings projected to mean frame duration in the current strip contract; original timing retained in source manifest."]}
    write_json(out/"release-media-report.json",result)
    return result

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--pin",type=pathlib.Path,required=True)
    parser.add_argument("--archive",type=pathlib.Path)
    parser.add_argument("--out",type=pathlib.Path,required=True)
    args=parser.parse_args()
    pin=json.loads(args.pin.read_text(encoding="utf-8"))
    archive=args.archive
    if archive is None:
        archive=args.out.parent/"veldra-release-download.zip"
        if archive.exists():
            raise ValueError("Refuse to overwrite download")
        request=urllib.request.Request(pin["url"],headers={"User-Agent":"GenSrpG-release-integrity/1"})
        with urllib.request.urlopen(request,timeout=90) as response:
            data=response.read(pin["bytes"]+1)
        if len(data)!=pin["bytes"] or sha(data)!=pin["sha256"]:
            raise ValueError("Downloaded bytes do not match pin")
        archive.write_bytes(data)
    report=materialize(pin,archive,args.out)
    print("VELDRA_RELEASE_VERIFIED",json.dumps({"pack":report["pack"],"files":len(report["files"]),"runtimeAssets":len(report["assets"]),"runtimeBytes":sum(x.get("bytes",0) for x in report["files"]),"archiveSha256":report["archiveSha256"]}))
if __name__=="__main__":
    main()
