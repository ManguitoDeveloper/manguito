import { affinity } from "./client.mjs"; const app = await affinity();
console.log(await app.run(`const {Document}=require('/document.js');for(const d of Document.all)console.log(d.title,'|',d.path,'| dirty',d.isDirty,'| new',d.mustSaveAs,'|',d.sessionUuid,'|',[...d.currentSpread.children].slice(0,3).map(n=>n.userDescription).join())`)); process.exit();
