/**
 * The site's entrance animations, played as things scroll into view.
 *
 * Runs in <head> before the page paints. It marks the page with
 * `data-reveal`, which hides the elements below in CSS (see the entrances
 * section of globals.css), then plays each one's entrance once its top passes
 * 70% of the way down the screen. Without JavaScript, with reduced motion, or
 * in an old browser, nothing is hidden.
 *
 * What plays, by class:
 *   .reveal        fades in while moving into place (text, details, cards)
 *   .reveal-fade   fades in only (for anything the timeline measures)
 *   .reveal-line   one line of large type rising from behind its mask
 *                  (rendered by <SplitText>)
 *   .reveal-rule   a hairline drawing across (from the left unless the
 *                  element has origin-right)
 *   .reveal-media  a picture wiping open; with data-reveal-zoom, the image
 *                  inside also settles from a slight zoom
 *
 * Direction follows layout. `--reveal-from` on an element names the side its
 * motion starts from: top, bottom, left or right. A picture opens from that
 * edge (default top: it unveils downward); a .reveal moves in from that side
 * (default bottom: it rises). Set it with responsive classes, e.g.
 * `[--reveal-from:top] md:[--reveal-from:right]`, so a picture beside its
 * text opens from the text's side on wide screens and downward on phones.
 * `--reveal-shift` sets how far a .reveal travels (default 1.5rem rising,
 * 2rem sideways); in em it scales with the type. Neither inherits (see
 * @property in globals.css).
 *
 * Groups: an element with `data-reveal-group="<preset>"` is watched as one
 * unit, and the reveals inside it play in order when it arrives, so a
 * section's heading, text and details read as one sequence. Reveals outside a
 * group are watched one by one. `--reveal-delay` (seconds) on an element, or
 * on a <SplitText>, sets its start time within the sequence instead.
 *
 * A <SplitText> needs the page's scripts to measure its lines, so a group
 * holding one waits for it (the headline always leads its sequence). If that
 * takes longer than 1.2s, everything else plays and the text follows as soon
 * as it's ready.
 *
 * Arriving mid-page (an anchor link such as /#contact, the back button, a
 * restored scroll position): anything already above the screen when it's
 * first seen appears at once, without animating, so only what you landed on
 * plays. Anything scrolled past later in one fast jump still counts as seen,
 * and reaching the bottom of the page plays whatever is still waiting.
 *
 * Fonts: nothing plays while the page's fonts are still loading (up to
 * 1.2s), so no entrance shows the stand-in font and then jumps when the real
 * one arrives. Held reveals stay hidden and play together once fonts are in.
 *
 * Titles first: a target waits while it, or anything before it on the
 * page, is a title not yet split into lines (SplitText does that once the
 * page's scripts run, so on a fresh load it comes after the fonts). Without
 * this, the rest of the screen (a date, a picture) played ahead of the
 * title it sits under. Waiting targets are released together, in page
 * order, so they play as one sequence; 1.2s at most.
 *
 * Page transitions: while <html> has data-reveal-hold, the page is still
 * arriving (a transition between pages; see components/layout/page-transition), so entrances wait for it the way they wait for
 * fonts, and play as it's removed.
 *
 * Elements added later inside a group that has already played (the footer
 * swapping its contents on a page change, say) are watched on their own, so
 * they never stay hidden.
 *
 * Animations use the Web Animations API rather than classes. Two marks are
 * left once one finishes, so it lets go of its element: a picture's clip is
 * switched off inline (clip-path: none), so it never crops a shadow or a
 * hover lift afterwards; everything else is marked data-revealed, after
 * hydration, so the CSS stops hiding it.
 */

// Curves are named by their CSS variable and read from the page when they
// play, so globals.css is the only place they're written.
const SETTLE = "--ease-settle";
const GLIDE = "--ease-glide";
const kinds = {
  line: [1150, SETTLE],
  rule: [1300, SETTLE],
  media: [1400, SETTLE],
  zoom: [1700, GLIDE],
  rise: [1200, GLIDE],
  fade: [1000, GLIDE],
};

const presets = {
  default: { stagger: 110 },
  timeline: { stagger: 80 },
  deck: { stagger: 70 },
  // Lines of one headline; what follows a headline waits `lead` ms longer,
  // since the headline's slow-starting curve would otherwise be overtaken.
  lines: { stagger: 85, lead: 350 },
};

/**
 * What marks an element for the script: anything copying the page (the page
 * transition's still copy) strips these so the script leaves the copy alone.
 */
export const revealMarkers = {
  classes: [
    "reveal",
    "reveal-fade",
    "reveal-line",
    "reveal-rule",
    "reveal-media",
  ],
  attributes: ["data-reveal-group", "data-split"],
  hydrated: "data-hydrated",
};

export const revealScript = `(function(){
var root=document.documentElement;
if(!("IntersectionObserver" in window)||!root.animate)return;
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
root.dataset.reveal="";
var KINDS=${JSON.stringify(kinds)},PRESETS=${JSON.stringify(presets)},CURVES={};
function curve(k){var v=KINDS[k][1];return CURVES[v]||(CURVES[v]=getComputedStyle(root).getPropertyValue(v).trim())||"ease-out";}
var ITEM=${JSON.stringify(revealMarkers.classes.map((c) => `.${c}`).join(","))},GROUP="[data-reveal-group]",PENDING='[data-split="pending"]';
var CLIP={top:"inset(0 0 100% 0",bottom:"inset(100% 0 0 0",left:"inset(0 100% 0 0",right:"inset(0 0 0 100%"};
var SHIFT={bottom:["Y","","1.5rem"],top:["Y","-","1.5rem"],left:["X","-","2rem"],right:["X","","2rem"]};
function shift(el){var s=SHIFT[side(el,"bottom")]||SHIFT.bottom,d=getComputedStyle(el).getPropertyValue("--reveal-shift").trim()||s[2];return"translate"+s[0]+"("+s[1]+d+")";}
// A finished reveal hands its element back: it's marked data-revealed (which
// the CSS no longer hides) and its animation cancelled, so nothing is left
// holding a last frame (which keeps an element on its own layer, and Safari
// then repaints its edges late). The mark waits until React has hydrated the
// page (PageShell sets data-hydrated), since an attribute React didn't render
// would otherwise show as a hydration mismatch.
var HYDRATED=${JSON.stringify(revealMarkers.hydrated)},hydrated=root.hasAttribute(HYDRATED),handBack=[];
function release(el,a){if(hydrated){el.setAttribute("data-revealed","");a.cancel();}else handBack.push([el,a]);}
if(!hydrated)new MutationObserver(function(m,o){if(!root.hasAttribute(HYDRATED))return;hydrated=true;o.disconnect();handBack.forEach(function(p){release(p[0],p[1]);});handBack=[];}).observe(root,{attributes:true,attributeFilter:[HYDRATED]});
var seen=new WeakSet(),noticed=new WeakSet(),pending=new Set(),waiting=new Set(),armed=new Map(),endings=new WeakMap();
function byDocument(a,b){return a.compareDocumentPosition(b)&4?-1:1;}
function kind(el){var c=el.classList;return c.contains("reveal-line")?"line":c.contains("reveal-rule")?"rule":c.contains("reveal-media")?"media":c.contains("reveal-fade")?"fade":"rise";}
function side(el,fallback){return getComputedStyle(el).getPropertyValue("--reveal-from").trim()||fallback;}
// Entrances start at a barely-there 0.001, not 0: Chrome doesn't count an
// element at opacity 0 as shown, and an animation running off the main
// thread isn't seen until it ends, so the page's main content would be
// timed as appearing 1–2s late (LCP) though you see it at once.
var FROM=0.001;
function frames(k,el){
if(k==="line")return[{opacity:FROM,transform:"translateY(calc(100% + 0.6em))"},{opacity:1,transform:"translateY(0)"}];
if(k==="rule")return[{transform:"scaleX(0)"},{transform:"scaleX(1)"}];
if(k==="media"){var r=" round "+(getComputedStyle(el).borderRadius||"0px")+")";return[{clipPath:(CLIP[side(el,"top")]||CLIP.top)+r},{clipPath:"inset(0 0 0 0"+r}];}
if(k==="fade")return[{opacity:FROM},{opacity:1}];
return[{opacity:FROM,transform:shift(el)},{opacity:1}];
}
function ownDelay(el){var v=parseFloat(el.style.getPropertyValue("--reveal-delay"));return isNaN(v)?null:v*1000;}
function itemsOf(t){
if(!t.matches(GROUP))return[t];
var list=t.matches(ITEM)?[t]:[];
t.querySelectorAll(ITEM).forEach(function(el){list.push(el);});
return list;
}
var held=new Map(),fontWait=null;
function fontsLoading(){return !!(document.fonts&&document.fonts.status==="loading");}
function release2(){fontWait=null;var f=[],n=[];held.forEach(function(forced,t){(forced?f:n).push(t);});held.clear();if(n.length)play(n,false,false,true);if(f.length)play(f,true,false,true);}
function onHold(){return root.hasAttribute("data-reveal-hold");}
function fontsIn(){return Promise.race([document.fonts.ready,new Promise(function(r){setTimeout(r,1200);})]);}
function holdOver(){return new Promise(function(r){var o=new MutationObserver(function(){if(!onHold()){o.disconnect();r();}});o.observe(root,{attributes:true,attributeFilter:["data-reveal-hold"]});setTimeout(r,2500);}).then(function(){return fontsLoading()?fontsIn():0;});}
var gate=0;
function blocked(t){if(t.matches(PENDING)||t.querySelector(PENDING))return true;var b=false;waiting.forEach(function(w){if(w!==t&&byDocument(w,t)<0)b=true;});return b;}
function wait(t){waiting.add(t);if(!gate)gate=setTimeout(function(){gate=0;var ws=Array.from(waiting);waiting.clear();if(ws.length)play(ws,true);},1200);}
function play(targets,forced,instant,afterFonts){
if(!instant&&!afterFonts&&(fontWait||fontsLoading()||onHold())){
targets.forEach(function(t){io.unobserve(t);held.set(t,held.get(t)||!!forced);});
if(!fontWait)fontWait=(onHold()?holdOver():fontsIn()).then(release2,release2);
return;
}
var at=0;
targets.sort(byDocument).forEach(function(t){
io.unobserve(t);pending.delete(t);
if(!forced&&!instant&&blocked(t)){wait(t);return;}
waiting.delete(t);
if(t.matches(PENDING)){armed.set(t,!!instant);return;}
t.querySelectorAll(PENDING).forEach(function(s){armed.set(s,!!instant);});
var p=PRESETS[t.getAttribute("data-reveal-group")]||PRESETS["default"];
var splits=[],lineAt=new Map();
itemsOf(t).forEach(function(el){
var k=kind(el),d,s=null;
if(k==="line"){
s=el.closest("[data-split]");
var base=s?ownDelay(s):null;
if(s&&!lineAt.has(s)){lineAt.set(s,base!==null?base:at);splits.push(s);if(base===null)at+=p.stagger;}
d=lineAt.get(s)||0;lineAt.set(s,d+PRESETS.lines.stagger);
at=Math.max(at,d+PRESETS.lines.stagger+PRESETS.lines.lead);
}else{
var own=ownDelay(el);
if(own!==null)d=own;else{d=at;at+=p.stagger;}
}
var a=el.animate(frames(k,el),instant?{duration:0,fill:"both"}:{duration:KINDS[k][0],easing:curve(k),delay:d,fill:"both"});
if(k==="media")a.finished.then(function(){el.style.clipPath="none";a.cancel();},function(){});
else a.finished.then(function(){release(el,a);},function(){});
if(!instant&&k==="media"&&el.hasAttribute("data-reveal-zoom")){
var inner=el.querySelector("img,video");
if(inner)inner.animate([{transform:"scale(1.12)"},{transform:"scale(1)"}],{duration:KINDS.zoom[0],easing:curve("zoom"),delay:d,fill:"backwards"});
}
if(k==="line"&&s){var e=endings.get(s)||[];e.push(a.finished);endings.set(s,e);}
});
splits.forEach(function(s){
s.dispatchEvent(new Event("revealstart"));
Promise.all(endings.get(s)||[]).then(function(){s.dispatchEvent(new Event("revealend"));},function(){});
});
});
}
var io=new IntersectionObserver(function(entries){
var now=[],quiet=[];
entries.forEach(function(e){
var first=!noticed.has(e.target);noticed.add(e.target);
if(!e.isIntersecting)return;
(first&&e.boundingClientRect.bottom<=0?quiet:now).push(e.target);
});
if(quiet.length)play(quiet,true,true);
if(now.length)play(now);
},{rootMargin:"100000px 0px -25% 0px"});
function atBottom(){
if(!pending.size||innerHeight+scrollY<root.scrollHeight-2)return;
var vh=innerHeight;
play(Array.from(pending).filter(function(t){return t.getBoundingClientRect().top<vh;}));
}
addEventListener("scroll",atBottom,{passive:true});
function played(g){return seen.has(g)&&!pending.has(g)&&!waiting.has(g);}
function add(el){
if(seen.has(el))return;
var g=el.parentElement&&el.parentElement.closest(GROUP);
if(g&&!played(g))return;
seen.add(el);pending.add(el);io.observe(el);
}
function watch(node){
if(node.nodeType!==1)return;
var sel=GROUP+","+ITEM;
if(node.matches(sel))add(node);
node.querySelectorAll(sel).forEach(add);
}
function readied(){
var ws=Array.from(waiting).sort(byDocument),go=[];
for(var i=0;i<ws.length;i++){if(ws[i].matches(PENDING)||ws[i].querySelector(PENDING))break;go.push(ws[i]);}
go.forEach(function(t){waiting.delete(t);});
if(!waiting.size&&gate){clearTimeout(gate);gate=0;}
if(go.length)play(go,true);
armed.forEach(function(instant,s){if(!s.matches(PENDING)){armed.delete(s);play([s],true,instant);}});
}
new MutationObserver(function(records){
var changed=false;
records.forEach(function(r){if(r.type==="attributes")changed=true;else r.addedNodes.forEach(watch);});
if(changed)readied();
requestAnimationFrame(atBottom);
}).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:["data-split"]});
})();`;
