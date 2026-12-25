'use strict';
async function processMedia(input,clean,settings={}){
  const a=input.constructor===Uint8Array?input:new Uint8Array(input);
  insist(a.length>=12,'File kosong atau terlalu pendek.');
  if(imageType(a))return processImage(a,clean);
  if(at(a,0,5)==='%PDF-')return processPdf(a,clean);
  if(at(a,4)==='ftyp'&&mediaKind(a)==='video')return processVideo(a,clean);
  const tags=clean?normalizeTags(settings.tags||{}):{};
  const art=clean&&settings.cover?await prepareArt(settings.cover):null;
  const result=at(a,0)==='OggS'?processOgg(a,clean,tags,art):inject(processAudio(a,clean),tags,art);
  result.report.kind='audio';
  if(result.checks&&art)result.checks.cover={width:art.width,height:art.height,mime:art.mime,bytes:art.bytes.length};
  return result;
}
