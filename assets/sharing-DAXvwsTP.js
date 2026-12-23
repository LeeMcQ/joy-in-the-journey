import{c as s}from"./index-CKfCHyyP.js";/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const y=s("Share2",[["circle",{cx:"18",cy:"5",r:"3",key:"gq8acd"}],["circle",{cx:"6",cy:"12",r:"3",key:"w7nqdw"}],["circle",{cx:"18",cy:"19",r:"3",key:"1xt0gg"}],["line",{x1:"8.59",x2:"15.42",y1:"13.51",y2:"17.49",key:"47mynk"}],["line",{x1:"15.41",x2:"8.59",y1:"6.51",y2:"10.49",key:"1n3mei"}]]);/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const d=s("Trash2",[["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6",key:"4alrt4"}],["path",{d:"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2",key:"v07s0e"}],["line",{x1:"10",x2:"10",y1:"11",y2:"17",key:"1uufr5"}],["line",{x1:"14",x2:"14",y1:"11",y2:"17",key:"xtxkd"}]]),i="leemcq.github.io/joy-in-the-journey",r="SDA Bible Study Companion",a=(e,t)=>e.length>t?`${e.slice(0,t).trimEnd()}…`:e,o=(...e)=>[...e.filter(Boolean),i].join(`

`),l=()=>o(`*${r}*`,"28 Adventist Bible studies with an offline Bible, a journal and highlights. Free."),h=(e,t)=>o(`*Study ${e}: ${t}*`,r),u=(e,t,n)=>o(`I completed *Study ${e}: ${t}*`,n&&`_"${a(n,150)}"_`,r),m=e=>o(`*${e.reference}* (${e.translation})`,`_"${e.text}"_`),p=e=>o(`*${e.studyTitle}*`,a(e.question,100),`_"${a(e.answer,200)}"_`),$=(e,t)=>o(`*${e}*`,...t.map(n=>`Q: ${n.question}
A: ${n.answer}`)),f=e=>o(`Join my study group: *${e.name}*`,`Group code: *${e.code}*`,"We're working through all 28 studies together.");async function g(e,t){try{navigator.share?await navigator.share({text:e}):window.open(`https://wa.me/?text=${encodeURIComponent(e)}`,"_blank")}catch(n){if(n.name==="AbortError")return;await navigator.clipboard.writeText(e).then(()=>t("Copied. Paste it into WhatsApp."),()=>t("Could not share."))}}export{y as S,d as T,u as a,$ as b,p as c,m as d,l as e,h as f,f as g,g as s};
