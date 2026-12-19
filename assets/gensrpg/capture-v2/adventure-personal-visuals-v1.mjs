// Personal creature images (user-visual:<role>:<sha256>) in Adventure.
// Combat's Bestiary only publishes a creature whose front/back/icon resolve
// in the visual catalog. For a universe's own images, Capture adds one
// read-only catalog entry per referenced image and serves it from the
// device library (IndexedDB) through a Blob URL. Nothing is copied into a
// save, a universe database or Web Storage.
const PERSONAL=/^user-visual:([a-z]{2,16}):([a-f0-9]{64})$/;
const EXT={'image/png':'png','image/webp':'webp','image/jpeg':'jpg'};
const urlsByFile=new Map();

export function personalVisualIdsInTransfersV1(transfers){
 const ids=new Set();
 for(const transfer of transfers??[]){
  const visual=transfer?.draft?.presentation?.visual;
  for(const key of ['front','back','icon']){
   const id=visual?.[key]?.assetId;
   if(typeof id==='string'&&PERSONAL.test(id))ids.add(id);
  }
 }
 return [...ids].sort();
}
// Pseudo file path: matches the catalog file rule, never fetched from the server.
export function personalVisualFileV1(record){
 const [,role,sha]=PERSONAL.exec(record.id);
 return 'capture/user-visual/'+role+'/'+sha+'.'+(EXT[record.mime]??'png');
}
export function personalVisualCatalogEntryV1(record){
 return Object.freeze({id:record.id,mediaType:'image',assetType:'portrait',
  label:record.label,provenance:'user-local',
  resource:Object.freeze({file:personalVisualFileV1(record),frameCount:1})});
}
// Returns the catalog with the personal entries added. Images missing from
// this device are left out: their creature stays unpublished, as before.
export async function withPersonalVisualCatalogV1({assetCatalog,creatureTransfers,library,
 urlApi=globalThis.URL}={}){
 const wanted=personalVisualIdsInTransfersV1(creatureTransfers);
 if(!wanted.length||!library)return assetCatalog;
 let rows;
 try{rows=await library.list();}
 catch(error){console.error('Images perso indisponibles pour le Bestiaire',error);return assetCatalog;}
 const byId=new Map(rows.map(row=>[row.id,row]));
 const known=new Set((assetCatalog?.assets??[]).map(asset=>asset?.id));
 const added=[];
 for(const id of wanted){
  const record=byId.get(id);
  if(!record||known.has(id))continue;
  const file=personalVisualFileV1(record);
  if(!urlsByFile.has(file))urlsByFile.set(file,urlApi.createObjectURL(record.blob));
  added.push(personalVisualCatalogEntryV1(record));
 }
 if(!added.length)return assetCatalog;
 return Object.freeze({...assetCatalog,assets:Object.freeze([...(assetCatalog?.assets??[]),...added])});
}
export function personalVisualUrlForFileV1(file){
 return typeof file==='string'?urlsByFile.get(file)??null:null;
}
