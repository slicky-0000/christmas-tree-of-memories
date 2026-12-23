import assert from 'node:assert/strict';
import {isGiftAnswer} from '../docs/gift-answer.mjs';
for(const a of ['Box','box.','NECKLACE','mikana','Bracelet','EARRINGS','booklet','zine','MAGAZINE','Mikana necklace','a gift box','Photo book','JewelLery SET','earring','It’s a bracelet','I got a necklace and a magazine','necklace po','A box with a booklet','charm bracelet','photo album'])assert(isGiftAnswer(a),a);
for(const a of ['', 'gift','chocolate','phone','not a necklace','boxer','unknown','I don’t know',null])assert(!isGiftAnswer(a),String(a));
console.log('Gift answer variants and incorrect answer checks passed.');

