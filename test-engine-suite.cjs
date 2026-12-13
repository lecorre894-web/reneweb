'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const M=require('./rw-media-policy.js'),P=require('./rw-turbo-plus.cjs');
test('adaptive HLS conserves buffer and disables speculative fragment on weak link',()=>{
 const p=M.adaptive('PERFORMANCE',8,900000,1000000,true,2);a.equal(p.maxBufferLength,18);a.equal(p.startFragPrefetch,false);a.equal(p.abrBandWidthUpFactor,.45);
});
test('manual quality and unknown bandwidth are not overridden',()=>{
 a.deepEqual(M.adaptive('PERFORMANCE',8,900000,1000000,false,2),M.bufferPolicy('PERFORMANCE',8));
 a.deepEqual(M.adaptive('PERFORMANCE',8,NaN,1000000,true,2),M.bufferPolicy('PERFORMANCE',8));
});
test('speculative connections yield to media errors or slow completion',()=>{
 a.equal(P.allowNetwork({pending:0,types:{media:{completed:4,errors:1,meanMs:100}}}),false);
 a.equal(P.allowNetwork({pending:0,types:{media:{completed:4,errors:0,meanMs:3000}}}),false);
 a.equal(P.allowNetwork({pending:0,types:{media:{completed:4,errors:0,meanMs:300}}}),true);
});
