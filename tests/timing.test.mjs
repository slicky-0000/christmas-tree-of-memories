import assert from 'node:assert/strict';
import {state,GROW,HOLD,BURST,RETURN} from '../src/timing.mjs';
assert.equal(state(0).phase,'grow');
assert.equal(HOLD,5);
// iOS Reduce Motion must not skip the requested opening animation.
assert.equal(state(0,null,true).phase,'grow');
assert.equal(state(GROW+2,null,true).phase,'hold');
assert.equal(state(GROW).phase,'hold');
assert.equal(state(GROW+HOLD-.001).photos,0);
assert.equal(state(GROW+HOLD).phase,'burst');
assert.equal(state(GROW+HOLD+BURST+.001).photos,0);
assert(state(GROW+HOLD+BURST+RETURN*.7).photos>0);
assert.equal(state(GROW+HOLD+BURST+RETURN+.001).photos,1);
assert.equal(state(100).phase,'memories');
assert.equal(state(101,101).phase,'burst');
assert.equal(state(110,101).phase,'memories');
console.log('Opening, hold, burst, reassembly, replay passed.');
