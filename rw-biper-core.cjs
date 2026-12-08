'use strict';
/* Format E.164 syntaxique, sans prétendre vérifier l'attribution d'un numéro. */
function international(value){const s=String(value||'').trim().replace(/[\s().-]/g,'').replace(/^00/,'+');return /^\+[1-9]\d{6,14}$/.test(s)?s:null}
function secret(value){const m=String(value||'').trim().match(/^rb1\.([a-f0-9]{32})$/i);return m?m[1].toLowerCase():null}
module.exports={international,secret};
