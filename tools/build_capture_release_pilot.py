"""Deterministic pilot pack from an explicit, pinned, public media directory."""
import argparse, hashlib, json, os, re, stat, zipfile
from pathlib import Path, PurePosixPath

ALLOWED={'.png','.jpg','.jpeg','.webp','.gif','.avif'}
MAX_BYTES=256*1024*1024
PACK='monster-capture-lunaire-pilot'
def digest(data): return hashlib.sha256(data).hexdigest()
def build(source, output, source_sha):
    if not re.fullmatch(r'[0-9a-f]{40}',source_sha): raise ValueError('full source SHA required')
    source=Path(source).resolve(strict=True)
    output=Path(output).resolve()
    if source==output or source in output.parents: raise ValueError('output must be outside source')
    output.mkdir(parents=True,exist_ok=True)
    files=[]; total=0
    for p in sorted(source.rglob('*')):
        if p.is_symlink(): raise ValueError('symlink prohibited')
        if not p.is_file() or p.suffix.lower() not in ALLOWED: continue
        name=p.relative_to(source).as_posix()
        if '\\' in name or any(part in ('','.','..') for part in PurePosixPath(name).parts): raise ValueError('unsafe path')
        size=p.stat().st_size
        total+=size
        if total>MAX_BYTES: raise ValueError('pilot exceeds 256 MiB expanded')
        data=p.read_bytes()
        if len(data)!=size: raise ValueError('source changed')
        files.append((name,data))
    if not files: raise ValueError('no approved media')
    if len({n.casefold() for n,_ in files})!=len(files): raise ValueError('case-insensitive collision')
    archive=output/(PACK+'.zip')
    with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for name,data in files:
            entry=zipfile.ZipInfo(name,date_time=(1980,1,1,0,0,0))
            entry.create_system=3
            entry.external_attr=(stat.S_IFREG|0o644)<<16
            z.writestr(entry,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
    if archive.stat().st_size>=2*1024**3: raise ValueError('release asset must be under 2 GiB')
    manifest={'schema':1,'pack':PACK,'sourceRepository':'slyen4425-cloud/GenSrpg_labo_combat_dynamique','sourceCommit':source_sha,'sourceDirectory':'assets/library/capture/creatures/creature_lunaire/animations','archive':archive.name,'sha256':digest(archive.read_bytes()),'bytes':archive.stat().st_size,'expandedBytes':total,'files':[{'path':n,'sha256':digest(d),'bytes':len(d)} for n,d in files]}
    (output/'manifest.json').write_text(json.dumps(manifest,indent=2,sort_keys=True)+'\n',encoding='utf-8')
    verify(output)
    return manifest
def verify(output):
    output=Path(output)
    m=json.loads((output/'manifest.json').read_text(encoding='utf-8'))
    if m['pack']!=PACK or m['archive']!=PACK+'.zip': raise ValueError('wrong pack')
    a=output/m['archive']
    if a.stat().st_size!=m['bytes'] or a.stat().st_size>MAX_BYTES+1024*1024 or digest(a.read_bytes())!=m['sha256']: raise ValueError('invalid archive')
    with zipfile.ZipFile(a) as z:
        if z.namelist()!=[x['path'] for x in m['files']]: raise ValueError('unexpected archive paths')
        if sum(x.file_size for x in z.infolist())!=m['expandedBytes'] or m['expandedBytes']>MAX_BYTES: raise ValueError('expanded size mismatch')
        for x in m['files']:
            path=PurePosixPath(x['path'])
            if path.is_absolute() or '..' in path.parts or '\\' in x['path'] or path.suffix.lower() not in ALLOWED: raise ValueError('unsafe archive entry')
            if z.getinfo(x['path']).file_size!=x['bytes'] or digest(z.read(x['path']))!=x['sha256']: raise ValueError('invalid media: '+x['path'])
    return m
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--source');p.add_argument('--sha');p.add_argument('--output',required=True);p.add_argument('--verify',action='store_true')
    a=p.parse_args()
    print(json.dumps(verify(a.output) if a.verify else build(a.source,a.output,a.sha)))
