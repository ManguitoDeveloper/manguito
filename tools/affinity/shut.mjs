import { affinity } from "./client.mjs"; const app = await affinity(), t = process.argv[2];
console.log(await app.run(`const {Document}=require('/document.js');const d=Document.all.find(d=>d.title===${JSON.stringify(t)});if(!d)console.log('not open');else if(d.isDirty??d.hasUnsavedChanges)console.log('UNSAVED');else{d.close();console.log('closed')}`)); process.exit();
