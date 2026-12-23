const accepted=new Set([
 'box','boxes','gift box','gift boxes','present box','package','gift package','mikana','mikana box',
 'necklace','necklaces','necklace set','pendant','pendants','chain','chains','locket','choker','necklace pendant',
 'bracelet','bracelets','bracelet set','bangle','bangles','charm bracelet','charm','charms',
 'earring','earrings','earring set','ear studs','studs','stud earrings','hoop earrings','hoops',
 'jewelry','jewellery','jewelry set','jewellery set','jewelry box','jewellery box','accessory','accessories','fashion accessories',
 'mikana jewelry','mikana jewellery','mikana necklace','mikana bracelet','mikana earring','mikana earrings','mikana accessory','mikana accessories','mikana gift','mikana set','mikana jewelry set','mikana jewellery set','mikana pendant',
 'booklet','booklets','book','books','mini book','little book','photo booklet','printed booklet','zine','zines','mini zine','photo zine','fanzine','magazine','magazines','mini magazine','photo magazine','booklet magazine',
 'photo book','photobook','photo album','album','memory book','memory album','memory booklet','memory zine','scrapbook','journal','brochure','pamphlet','lookbook'
]);
function normalize(v){return v.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')}
export function isGiftAnswer(input){
 if(typeof input!=='string'||input.length>160)return false;
 const value=normalize(input);
 if(!value||/\b(not|no|wrong|dont|don t)\b/.test(value))return false;
 const parts=input.split(/[,;&+/]|\b(?:and|with)\b/gi);
 return parts.some(part=>{
  let cleaned=normalize(part).replace(/^(?:(?:the gift is|my gift is|its|it is|i got|i received|a|an|the|some|one|two)\s+)+/,'');
  return accepted.has(cleaned)||accepted.has(cleaned.replace(/\s+(?:po|hehe|haha)$/,''));
 });
}

