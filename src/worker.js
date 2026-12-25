'use strict';
self.onmessage=async ({data:{file,clean,settings}})=>{
  try{
    const data=await processMedia(new Uint8Array(await file.arrayBuffer()),clean,settings);
    if(data.output){
      data.crc=crc32(data.output);
      data.blob=new Blob([data.output],{type:MIME[data.report.format]});
      delete data.output;
    }
    self.postMessage(data);
  }catch(err){self.postMessage({error:err instanceof RangeError?'Batas data tidak valid atau memori tidak cukup.':err.message||'Tidak dapat memproses file.'})}
};
