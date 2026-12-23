// Lighter first visit (23 December 2026): the four large Monster InvoC
// illustrations are SHOWN as WebP (about 8 times smaller). The certified PNG
// stay in the site, byte-exact, as transported by the stage; nothing is added
// to Git. Only the release copies of the Capture sources point to the WebP.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import seam from './capture_wallpaper_seam_v1.cjs';

export function pointCaptureSourcesToWebp(trial){
  for(const rel of seam.SEAM_FILES){
    const file=path.join(trial,rel);
    fs.writeFileSync(file,seam.lightenText(rel,fs.readFileSync(file,'utf8')));
  }
}

export function lightenCaptureWallpapers(trial){
  const files=seam.LIGHT_WALLPAPERS.map(stem=>
    path.join(trial,'vendor/combat-lab/assets/library/capture/'+stem));
  execFileSync('python3',['-c',
    'import sys\nfrom PIL import Image\n'+
    'for stem in sys.argv[1:]:\n'+
    ' Image.open(stem+".png").save(stem+".webp","WEBP",quality=88,method=4)\n',
    ...files],{stdio:'inherit',timeout:180000});
  pointCaptureSourcesToWebp(trial);
}
