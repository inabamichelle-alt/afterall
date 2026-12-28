// Case study V3: Salvia. Paste this whole file into a new Framer code file named SalviaCase.
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { addPropertyControls, ControlType, Link, RenderTarget } from "framer"

type Images = Record<"agenda" | "billing" | "doctor" | "inbox" | "home" | "visits" | "chat" | "docs" | "family" | "poster", string>
interface P {
    im: Images
}
interface Props {
    pictures?: Partial<Record<keyof Images, { src?: string; alt?: string }>>
    homeLink: string
    workLink: string
    playgroundLink: string
    black: string
    white: string
    accent: string
    resultFont: CSSProperties
    bodyFont: CSSProperties
    boldFont: CSSProperties
    style?: CSSProperties
}

const css = `
.sv{--xl:80px;--h1:48px;--h2:32px;--h2l:1.2;--h3:20px;--p:14px;--pl:1.7;--s:11px;--r:18px;--gap:20px;--pad:clamp(20px,2.4cqw,34px);--v:clamp(64px,8cqw,120px);--spring:cubic-bezier(.2,1.8,.4,1);container-type:inline-size;background:var(--w);color:var(--k);font:var(--body-w) 14px/1.7 var(--body)}
.sv *{box-sizing:border-box;min-width:0}
.sv-in{font-size:var(--p);line-height:var(--pl)}
.sv :is(h1,h2,h3,p,ul,ol,dl,dd,figure){margin:0;padding:0;list-style:none;font-weight:inherit;font-size:inherit}
.sv a{color:inherit}
.sv button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;text-align:left}
.sv :focus-visible{outline:2px solid currentColor;outline-offset:3px}
.sv img{display:block;width:100%;height:auto}
.sv .xl{font:var(--result-w) var(--xl)/1.05 var(--result);letter-spacing:-.02em;font-stretch:108%}
.sv .h3{font:var(--bold-w) var(--h3)/1.3 var(--bold);letter-spacing:-.01em;text-wrap:balance}
.sv .lead{font:var(--body-w) var(--h3)/1.4 var(--body);text-wrap:pretty}
.sv .label{display:block;font:var(--bold-w) var(--s)/1.3 var(--bold)}
.sv section{--bg:var(--w);--ink:var(--k);padding:var(--v) var(--pad);background:var(--bg);color:var(--ink);scroll-margin-top:50px}
.sv .dk{--bg:var(--k);--ink:var(--w)}
.sv .ac{--bg:var(--a);--ink:var(--k)}
.sv h1.xl{user-select:none;-webkit-user-select:none}
.sv-w{display:inline-block;white-space:nowrap}
.sv-c{display:inline-block;will-change:transform}
.sv-back{display:inline-block;padding:11px 0;margin-bottom:14px;font-family:var(--bold);font-weight:var(--bold-w);text-decoration:none}
.sv-back:hover{text-decoration:underline;text-underline-offset:4px}
.sv-nexts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:var(--gap);margin-top:clamp(24px,3cqw,44px)}
.sv a.sv-next{position:relative;overflow:hidden;isolation:isolate;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:clamp(20px,3cqw,36px);border:1.5px solid var(--k);border-radius:20px;text-decoration:none;transition:color .35s}
.sv-next::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--k);clip-path:circle(0 at 92% 50%);transition:clip-path .7s cubic-bezier(.65,0,.15,1)}
.sv a.sv-next:is(:hover,:focus-visible){color:var(--w)}
.sv-next:is(:hover,:focus-visible)::before{clip-path:circle(150% at 92% 50%)}
.sv-go{flex:none;width:clamp(48px,5cqw,72px);aspect-ratio:1;border-radius:50%;background:var(--k);color:var(--w);display:grid;place-items:center;transition:background .35s,color .35s}
.sv-next:is(:hover,:focus-visible) .sv-go{background:var(--w);color:var(--k)}
.sd-phone{width:min(340px,100%);margin:4px auto 0;padding:8px;border:1px solid #4a4a4a;border-radius:44px;background:#0a0a0a;display:flex;flex-direction:column}
.sd-phone>div{flex:1;display:flex;flex-direction:column;container-type:inline-size}
.sd-screen{flex:1;position:relative;display:flex;flex-direction:column;overflow:hidden;border-radius:35px;text-align:left}
.sv .sd-screen button,.sv .sd-win button{touch-action:manipulation}
.sd-win,.sd-sal{--g:#2f6b5a;--i:#1f2a26;--m:#5a6761;font-family:"Salvia Figtree",system-ui,sans-serif;color:var(--i)}
.sd-win{position:relative;border-radius:14px;overflow:hidden;background:#fafaf7;font-size:11px;line-height:1.2;text-align:left}
.sd-win-top{display:flex;align-items:center;gap:7px;height:42px;padding:0 12px;background:#fff;border-bottom:1px solid #e4e8e4;color:var(--g);font-weight:600;font-size:14px;white-space:nowrap}
.sd-win-top svg{width:17px;flex:none}
.sd-win-top em{margin-left:auto;padding:4px 9px;border:1px solid #c3cbc6;border-radius:99px;color:var(--i);font:500 11px/1.2 "Salvia Figtree",sans-serif}
.sd-bell{position:relative;display:grid;margin-left:4px;color:var(--m)}
.sd-bell b{position:absolute;top:-6px;right:-7px;min-width:15px;height:15px;padding:0 4px;border-radius:99px;background:var(--g);color:#fff;font-weight:600;font-size:10px;line-height:15px;text-align:center;animation:sd-pop .5s cubic-bezier(.2,2.4,.4,1)}
.sd-docs,.sd-agenda{display:grid;grid-template-columns:42px 1fr 1fr}
.sd-docs{background:#fff;border-bottom:1px solid #dfe5e0}
.sd-docs>span{display:flex;align-items:center;gap:7px;height:42px;padding:0 6px;border-left:1px solid #e4e8e4;font-weight:500;font-size:12px;white-space:nowrap;overflow:hidden}
.sd-docs small{display:block;font-weight:400;font-size:10px;color:var(--m)}
.sd-face{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#e4efe9;font-weight:600;font-size:10px}
.sd-agenda{position:relative;height:calc(180*var(--min) + 24px);--min:1.2px;background:repeating-linear-gradient(#fff 0 calc(30*var(--min) - 1px),#e9edea calc(30*var(--min) - 1px) calc(30*var(--min))) 0 8px}
.sd-agenda>div{position:relative;border-left:1px solid #e4e8e4}
.sd-agenda>div:first-child{border:0;color:var(--m);font-size:10px}
.sd-agenda>div:first-child span{position:absolute;right:6px;top:calc(var(--at)*var(--min) + 2px);padding:0 1px;background:#fff}
.sd-visit{position:absolute;left:2px;right:4px;top:calc(var(--at)*var(--min) + 8px);height:calc(var(--len)*var(--min) - 1px);display:flex;align-items:center;gap:4px;padding:0 6px;border-left:3px solid var(--e);border-radius:5px;background:var(--f);font-weight:500;white-space:nowrap;overflow:hidden}
.sd-visit svg{width:11px;flex:none;color:var(--g)}
.sd-visit.new{z-index:1;overflow:visible;background:var(--g);color:#fff;animation:sd-land .7s cubic-bezier(.2,2,.4,1) backwards}
.sd-visit.new svg{color:#fff}
.sd-visit.new:after{content:"";position:absolute;inset:-1px -1px -1px -4px;border-radius:6px;border:2px solid var(--g);animation:sd-ring 1.1s ease-out .15s both}
.sd-fly{position:fixed;z-index:99;left:0;top:0;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:#2f6b5a;border:2px solid #fff;pointer-events:none}
.sd-sal{--u:calc(100cqw / 390);min-height:calc(var(--u)*500);border-radius:35px 35px 0 0;background:#fafaf7;font-size:calc(var(--u)*15.5);line-height:1.35}
.sd-sal-top{display:flex;align-items:center;gap:calc(var(--u)*10);min-height:calc(var(--u)*58);padding:calc(var(--u)*12) calc(var(--u)*20) 0;font-weight:600;font-size:calc(var(--u)*18)}
.sv .sd-sal .sd-back{display:grid;place-items:center;width:44px;height:44px;margin:0 0 0 calc(var(--u)*-16);padding:0;border:0;background:none;color:var(--m)}
.sd-back svg{width:calc(var(--u)*22)}
.sd-steps{padding:0 calc(var(--u)*20) calc(var(--u)*11);border-bottom:1px solid #e4e8e4;display:grid;gap:calc(var(--u)*7);font-size:calc(var(--u)*14)}
.sd-steps>span{display:flex;justify-content:space-between}
.sd-steps small{font-size:inherit;color:var(--m)}
.sd-steps i{height:4px;border-radius:9px;background:var(--g);animation:sd-fill .5s ease-out backwards;transform-origin:left}
.sd-sal-body{flex:1;display:flex;flex-direction:column;padding:calc(var(--u)*16) calc(var(--u)*20) calc(var(--u)*22);animation:sd-in .4s cubic-bezier(.2,1.4,.4,1)}
.sd-sal-body>b,.sd-sal-body>strong{font-weight:600;font-size:calc(var(--u)*18)}
.sd-sal-body>strong{font-size:calc(var(--u)*22)}
.sd-box{margin-top:calc(var(--u)*12);padding:calc(var(--u)*16);border-radius:calc(var(--u)*16);background:#fff;box-shadow:0 1px 3px rgba(31,42,38,.1)}
.sd-sal-body>.sd-near{margin-top:calc(var(--u)*20)}
.sd-doc{display:flex;gap:calc(var(--u)*14);color:var(--m)}
.sd-doc .sd-face{width:calc(var(--u)*56);height:calc(var(--u)*56);font-size:calc(var(--u)*18);color:var(--i)}
.sd-doc b{display:block;font-weight:600;font-size:calc(var(--u)*18);color:var(--i)}
.sd-box>p{margin:calc(var(--u)*16) 0 calc(var(--u)*8);line-height:1.3}
.sd-slots{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(var(--u)*9);text-align:center;font-size:calc(var(--u)*13);color:var(--m)}
.sv .sd-slots button{display:block;width:100%;min-height:max(44px,calc(var(--u)*46));margin-top:calc(var(--u)*4);padding:0;border:1px solid var(--g);border-radius:calc(var(--u)*12);background:#fff;color:var(--g);font:500 calc(var(--u)*17)/1 "Salvia Figtree",sans-serif;transition:background .2s,color .2s,transform .35s cubic-bezier(.2,2.2,.4,1)}
.sv .sd-slots button:hover:enabled{transform:scale(1.06);background:var(--g);color:#fff}
.sv .sd-slots button:active:enabled{transform:scale(.94)}
.sv .sd-slots button:disabled{border-color:#d9deda;background:#f1f3f0;color:#6d7873;cursor:default}
.sd-rows{padding:calc(var(--u)*4) calc(var(--u)*16);border:1px solid #cfd6d1;box-shadow:none}
.sd-rows div{padding:calc(var(--u)*9) 0}
.sd-rows div+div{border-top:1px solid #e4e8e4}
.sd-rows small{display:block;font-size:calc(var(--u)*13.5);color:var(--m)}
.sd-rows span{font-weight:500;font-size:calc(var(--u)*16.5)}
.sv .sd-main{min-height:max(44px,calc(var(--u)*52));margin-top:auto;border:0;border-radius:calc(var(--u)*12);background:var(--g);color:#fff;font:500 calc(var(--u)*17)/1 "Salvia Figtree",sans-serif;transition:transform .35s cubic-bezier(.2,2.2,.4,1)}
.sv .sd-main:hover{transform:scale(1.03)}
.sv .sd-main:active{transform:scale(.95)}
.sd-ok{align-items:center;text-align:center}
.sd-ok .sd-main{align-self:stretch}
.sd-ok>span:first-child{display:grid;place-items:center;width:calc(var(--u)*92);height:calc(var(--u)*92);margin:calc(var(--u)*26) 0 calc(var(--u)*18);border-radius:50%;background:#e4efe9;color:var(--g);animation:sd-pop .6s cubic-bezier(.2,2.2,.4,1) backwards}
.sd-ok>span:first-child svg{width:46%}
.sd-ok p{margin:calc(var(--u)*8) 0 calc(var(--u)*16);color:var(--m)}
@keyframes sd-in{0%{opacity:0;transform:translateX(18px)}}
@keyframes sd-pop{0%{transform:scale(.3);opacity:0}}
@keyframes sd-land{0%{transform:scale(.4);opacity:0}}
@keyframes sd-ring{0%{opacity:1;transform:none}100%{opacity:0;transform:scale(1.12,2.1)}}
@keyframes sd-fill{0%{transform:scaleX(0)}}
.sv-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.sv-demo{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,340px);align-items:center;gap:clamp(28px,4cqw,64px)}
.sv-demo .sd-phone{margin:0;width:100%;align-self:center}
.sv-demo .sd-screen{flex:none;height:calc(100cqw*1.72)}
.sv-demo .sd-sal{border-radius:35px;min-height:0;height:calc(100cqw*1.72)}
.sv-demo .sd-win{display:grid;grid-template:auto auto 1fr/150px minmax(0,1fr);font-size:13px}
.sd-win-top{grid-column:1/-1}
.sv-demo .sd-win-top{height:52px;padding:0 18px;font-size:16px}
.sv-demo .sd-win-top svg{width:20px}
.sv-demo .sd-win-top em{font-size:13px;padding:6px 12px}
.sd-menu{grid-row:2/4;padding:14px 8px;display:flex;flex-direction:column;gap:2px;background:#fff;border-right:1px solid #e4e8e4;color:var(--m);font-size:13px}
.sd-menu span{padding:9px 10px;border-radius:8px}
.sd-menu .on{background:#e4efe9;color:var(--i);font-weight:500}
.sv-demo :is(.sd-docs,.sd-agenda){grid-template-columns:52px repeat(4,minmax(0,1fr))}
.sv-demo .sd-docs>span{height:56px;padding:0 10px;font-size:13px}
.sv-demo .sd-docs small{font-size:12px}
.sv-demo .sd-face{width:30px;height:30px;font-size:11px}
.sv-demo .sd-doc .sd-face{width:calc(var(--u)*56);height:calc(var(--u)*56);font-size:calc(var(--u)*18)}
.sv-demo .sd-agenda{--min:2.4px}
.sv-demo .sd-agenda>div:first-child{font-size:12px}
.sv-demo .sd-visit{padding:0 8px;align-items:flex-start;padding-top:7px;line-height:1.3}
@container (max-width:1180px){
.sd-menu{display:none}
.sv-demo .sd-win{grid-template-columns:minmax(0,1fr)}
.sv-demo :is(.sd-docs,.sd-agenda){grid-template-columns:48px repeat(2,minmax(0,1fr))}
.sv-demo :is(.sd-docs>:nth-child(n+4),.sd-agenda>:nth-child(n+4)){display:none}
}
@container (max-width:809px){
.sv-demo{display:block}
.sv-demo .sd-win{font-size:11px}
.sv-demo .sd-agenda{--min:1.25px}
.sv-demo :is(.sd-docs,.sd-agenda){grid-template-columns:40px repeat(2,minmax(0,1fr))}
.sv-demo .sd-visit{align-items:center;padding:0 6px}
.sv-demo .sd-docs>span{height:44px;padding:0 7px;font-size:12px}
.sv-demo .sd-docs small,.sv-demo .sd-agenda>div:first-child{font-size:10px}
.sv-demo .sd-face{width:26px;height:26px;font-size:10px}
.sv-demo .sd-phone{position:relative;width:min(300px,88%);margin:-14px auto 0;box-shadow:0 -8px 26px rgba(10,10,10,.28)}
}
.sv h1.xl{margin:12px 0 0}
.sv .xl{font-stretch:108%}
.sv section.flat{padding-top:0}
.sv-small{display:none}
.sv-gap{margin-top:14px!important}
.sv-gap2{margin-top:clamp(24px,3cqw,44px)}
.sv-cap{margin-top:12px!important}
.sv-cols2,.sv-cols3{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px clamp(28px,4cqw,64px)}
.sv-cols3{grid-template-columns:repeat(3,minmax(0,1fr))}
.sv .sv-links{font-family:var(--bold);font-weight:var(--bold-w)}
.sv-links a{display:inline-block;padding:9px 0;line-height:1.4;text-decoration:none}
.sv-links a:hover{text-decoration:underline;text-underline-offset:4px}
.sv-shot{border-radius:14px;overflow:hidden;background:#fafaf7;border:1.5px solid var(--k)}
.sv :is(.dk,.ac) .sv-shot{border-color:transparent}
.sv-shot img{aspect-ratio:1900/985;object-fit:cover;object-position:top left}
.ph{background:#0a0a0a;border-radius:15% / 7%;padding:2.6%;width:100%;max-width:290px}
.sv .ph img{border-radius:12.4% / 5.8%}
.dk .ph{box-shadow:0 0 0 1.5px #fff}
.sv-video{position:relative;margin-top:clamp(20px,2.4cqw,36px);border-radius:var(--r);overflow:hidden;background:#fafaf7;border:1.5px solid var(--ink,var(--k));aspect-ratio:1018/534}
.sv-video :is(img,video){display:block;width:100%;height:100%;object-fit:cover}
.sv-video video{object-fit:contain;background:#0a0a0a}
.sv .sv-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;place-items:center;min-height:48px;padding:0 24px;border:1.5px solid #fff;border-radius:99px;background:var(--a);color:#fff;font-family:var(--bold);font-weight:var(--bold-w);text-decoration:none;transition:transform .45s var(--spring)}
.sv .sv-play.round{width:88px;height:88px;padding:0}
.sv .sv-play:hover{transform:translate(-50%,-50%) scale(1.08)}
.sv-swatch{display:grid;grid-template-columns:2.4fr 1.6fr 1fr;width:100%;height:100%;min-height:90px}
.sv-dots{display:flex;margin:4px 0 0 -16px}
.sv .sv-dots button{width:44px;height:44px;padding:0;border:0;background:none;display:grid;place-items:center}
.sv-dots button::before{content:"";width:12px;height:12px;border-radius:50%;border:1.5px solid var(--ink);transition:background .25s,transform .45s var(--spring)}
.sv-dots button:hover::before{transform:scale(1.25)}
.sv-dots button[aria-pressed=true]::before{background:var(--a);border-color:var(--a)}
.sv .ac{--ink:#fff}
.sv .sp-top{padding-top:92px;padding-bottom:clamp(32px,3.6cqw,52px)}
.sp-intro{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);gap:20px clamp(28px,5cqw,80px);margin-top:clamp(18px,2.2cqw,30px)}
.sv .sp-demo{--ink:#fff;--split:calc(100% - var(--pad) - 340px - clamp(14px,2cqw,32px));padding-top:clamp(28px,3cqw,44px);padding-bottom:clamp(28px,3cqw,44px);background:linear-gradient(90deg,var(--k) var(--split),var(--a) var(--split))}
.sp-hint,.sp-note{max-width:calc(100% - 340px - clamp(28px,4cqw,64px));}
.sp-hint{margin-bottom:20px!important;font-family:var(--bold);font-weight:var(--bold-w)}
.sp-note{margin-top:20px!important}
.sv-demo .sd-win{align-self:stretch}
.sp-two{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);margin:clamp(24px,3cqw,44px) calc(var(--pad)*-1) 0}
.sp-two>div{display:flex;flex-direction:column;justify-content:space-between;gap:32px;padding:clamp(24px,3cqw,44px) var(--pad) 0;background:var(--k);color:#fff;height:clamp(420px,44cqw,640px);overflow:hidden}
.sp-two>.ac{background:var(--a)}
.sp-two .sv-shot{flex:1;border-radius:14px 14px 0 0}
.sp-two .sv-shot img{width:auto;max-width:none;height:100%;min-width:100%}
.sp-two .ph{flex:1;min-height:0;margin:0 auto;overflow:hidden;border-radius:44px 44px 0 0;padding:8px 8px 0}
.sv .sp-two .ph img{border-radius:36px 36px 0 0}
.sp-start{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px clamp(28px,5cqw,80px);margin-top:14px}
.sp-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:36px clamp(20px,2.4cqw,36px);margin-top:clamp(28px,3.6cqw,52px)!important}
.sp-tiles .h3{margin:18px 0 8px!important;text-wrap:wrap}
.sp-pic{height:clamp(200px,19cqw,300px);border-radius:var(--r);border:1.5px solid var(--k);overflow:hidden;display:grid;place-items:center;background:#fafaf7}
.sp-pic.ac{background:var(--a);color:#fff}
.sp-pic.light{align-items:start;padding-top:28px}
.sp-pic.light .ph{width:56%;padding:5px;border-radius:26px}
.sv .sp-pic.light .ph img{border-radius:21px}
.sp-map{margin:clamp(24px,3cqw,44px) calc(var(--pad)*-1) 0!important;counter-reset:none}
.sp-map li{padding:clamp(16px,1.6cqw,24px) var(--pad);border-top:1.5px solid var(--k);display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px}
.sp-map .app{background:var(--a);color:#fff}
.sp-map .pro{background:var(--k);color:#fff}
.sp-map :is(.app,.pro)+:is(.app,.pro){border-color:#fff}
.sp-map li:last-child{border-bottom:1.5px solid var(--k)}
.sp-way{display:block;width:min(240px,80%);margin-bottom:18px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.sp-ways{margin-top:clamp(28px,3.6cqw,52px)!important}
.sp-ways p{font-size:var(--h3);line-height:1.4}
.sp-how{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px clamp(28px,5cqw,80px);margin-top:clamp(28px,3.6cqw,52px);padding-top:24px;border-top:1.5px solid var(--ink)}
.sp-how p+p{margin-top:12px}
.sp-shots{display:grid;grid-template-columns:minmax(0,1fr) 370px;gap:48px clamp(28px,4cqw,64px)}
.sp-gal{margin-top:clamp(18px,2cqw,28px)}
.sp-gal.app .ph{max-width:300px}
.sp-gal .sv-cap{min-height:2.8em}
.sp-learn{margin-top:clamp(18px,2cqw,28px)}
.sv .sv-video{display:block;padding:0}
.sv .sv-aa{font:400 var(--xl)/1 "Salvia Figtree",sans-serif}
.sv :is(.sd-slots,.sd-ok,.sd-screen) button{text-align:center}
.sv-demo .sd-screen,.sv-demo .sd-sal{height:calc(100cqw*1.56)}
.sv .sv-video{max-width:calc(86vh*1.906);margin-left:auto;margin-right:auto}
.sp-try{margin-top:clamp(24px,3cqw,44px)!important;font-family:var(--bold);font-weight:var(--bold-w)}
.sv .sp-live{--ph:clamp(290px,21.5cqw,370px);--edge:calc(var(--ph) + var(--pad) + clamp(14px,2cqw,32px));display:grid;grid-template-columns:minmax(0,1fr) var(--ph);gap:14px clamp(28px,4cqw,64px);margin:18px calc(var(--pad)*-1) 0;padding:clamp(20px,2.4cqw,36px) var(--pad) 18px;background:linear-gradient(90deg,var(--k) calc(100% - var(--edge)),var(--a) calc(100% - var(--edge)));border-block:1.5px solid #fff}
.sp-frame{position:relative;width:100%;height:100%;overflow:hidden;background:#fafaf7}
.sp-frame iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0}
.sv .sp-frame img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:0 0;border-radius:0}
.sp-pro{border-radius:14px;overflow:hidden}
.sv .sp-app{padding:8px;border-radius:44px;max-width:none;aspect-ratio:390/810;box-shadow:none}
.sp-app .sp-frame{border-radius:36px}
.sp-live>a,.sp-how>a{font-family:var(--bold);font-weight:var(--bold-w);line-height:1.4;text-decoration:none;padding:9px 0}
.sp-live>a:hover,.sp-how>a:hover{text-decoration:underline;text-underline-offset:4px}
@container (min-width:810px) and (max-width:1700px){
.sv .sp-pro .sp-frame img{object-fit:fill}
}
.sp-app .sp-frame{background:#fff}
.sv .sp-app .sp-frame img{height:calc(100% - 12px);object-fit:fill}
.sv .sec{font:var(--bold-w) var(--h2)/var(--h2l) var(--bold);letter-spacing:-.01em}
.sv .sp-last{margin-top:20px}
.sv .sp-end{padding-top:clamp(24px,2.8cqw,40px);padding-bottom:clamp(24px,2.8cqw,40px)}
.sp-end .sv-links{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 clamp(28px,4cqw,64px)}
.sv .sv-contrast{font:400 var(--h1)/1 "Salvia Figtree",sans-serif;letter-spacing:0}
@container (max-width:1180px){
.sv .sp-demo{--split:calc(100% - var(--pad) - 340px - clamp(14px,2cqw,32px))}
.sp-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}
.sp-shots{grid-template-columns:minmax(0,1fr) 250px}
}
@container (max-width:1100px){
.sv-in{--xl:48px}
}
@container (max-width:809px){
.sv-in{--xl:44px;--h1:30px;--h2:20px;--h2l:1.4;--h3:15px;--p:12px;--pl:1.5;--s:10px;--pad:16px;--r:14px;--v:56px}
.sv-wide{display:none}
.sv-small{display:inline}
.sv-cols2,.sv-cols3,.sp-intro,.sp-start,.sp-how,.sp-two,.sp-shots{grid-template-columns:minmax(0,1fr)}
.sv section{scroll-margin-top:78px}
.sv :is(.sp-top){padding-top:112px}
.sv-links a{padding:12px 0}
.sv .sv-play.round{width:64px;height:64px}
.sv .sp-demo{background:linear-gradient(var(--k) 320px,var(--a) 320px)}
.sp-hint,.sp-note{max-width:none}
.sp-two>div{height:auto}
.sp-two .sv-shot{flex:none;height:210px}
.sp-two .ph{flex:none;height:320px;width:240px}
.sp-tiles{grid-template-columns:minmax(0,1fr);gap:28px}
.sp-tiles .h3{margin:12px 0 6px!important}
.sp-pic{height:150px}
.sp-way{width:150px;margin-bottom:10px}
.sp-gal .ph{width:240px;margin:0 auto}
.sp-gal .sv-cap{min-height:0}
}
@container (max-width:1100px){
.sv .sp-live{grid-template-columns:minmax(0,1fr);background:linear-gradient(var(--k) calc(61cqw + 86px),var(--a) calc(61cqw + 86px))}
.sp-pro{height:61cqw}
.sp-app{width:340px;margin:24px auto 0;order:2}
.sp-live>a:last-child{order:3;justify-self:center}
.sp-live>a:nth-child(3){order:1}
}
@container (max-width:809px){
.sp-pro{display:none}
.sv .sp-live{background:var(--a);justify-items:center;padding-top:24px}
.sp-app{width:min(290px,82%);margin:0}
.sv .sp-live>a:nth-child(3){order:4}
.sp-live>a{text-align:center;padding:12px 0}
}
@container (max-width:809px){
.sp-end .sv-links{grid-template-columns:minmax(0,1fr)}
}
@media (prefers-reduced-motion:reduce){
.sv *,.sv *::before,.sv *::after{animation:none!important;transition-duration:.01s!important}
}
`

// ---------- The texts of the page ----------

const T = {
    label: "Claude · Claude Code · Vercel",
    title: "Salvia: B2B2C healthcare booking app",
    intro: "Two deployable, fully functional prototypes of a healthcare booking platform (B2B desktop + B2C mobile), connected by a simulated real-time sync. From design to deploy, 100% done with an AI workflow.",
    tools: "Claude Opus 5.5 at High effort + Claude and deployed on Vercel",
    note: "Open Salvia Pro and Salvia side by side in the same browser and watch a booking made in one appear live in the other. On a phone, the patient app works as-is, while Salvia Pro is designed for desktop.",
}
const HEADS = {
    idea: "Step 1: The idea",
    video: "Video Demo",
    sdd: "Step 2: The SDD: design directions and UI best practices",
    build: "Step 3: Building it in 7 phases",
    result: "Step 4: The final result: two connected prototypes",
    desktop: "Desktop Screenshots",
    mobile: "Mobile Screenshots",
    learn: "Key Learnings",
}
const LINKS = [
    ["Link to Salvia Demo Hub ↗", "https://salvia-drab.vercel.app/"],
    ["Link to Salvia Pro: desktop app for medical practices prototype ↗", "https://salvia-drab.vercel.app/pro"],
    ["Link to Salvia: mobile app for patients prototype ↗", "https://salvia-drab.vercel.app/app"],
]
const VIDEO = "https://framerusercontent.com/assets/cCHO2f42JUEXW7RBP5t9F2fps.mp4"
/** "Hover over" on a computer, "Tap" on a phone */
const VIDEO_NOTE = "the video to see the controls; for screenshots, go to the bottom of the page"
/** The paragraphs of the live page, cut into their sentences so they can be laid out in small blocks */
const IDEA = {
    lead: "I wanted a B2B2C product where each side lives on the device that fits it best.",
    pro: "The practice side (B2B) is dense and analytical, so it works best on desktop.",
    app: "The patient side (B2C) is quick and contextual (booking a visit on the metro, showing a prescription at the pharmacy), so it works best on mobile.",
    bench: "I used Doctolib as my functional benchmark because I know it well as a user and I really like it. Everything in Salvia is original and fictional, though (name, brand, colors, practitioners and patients).",
    flow: "After my last Playground project, I also wanted to try a different workflow. On the financial dashboard I ran out of credits on Figma (I'm using the free plan), so this time I skipped Figma entirely and built everything in Claude Code.",
}
const SDD = {
    start: "As in my other AI projects, I started with an SDD (Spec-Driven Design document), created with Claude.",
    what: "It included all the design directions, constraints and features I wanted: a minimalist look, standard UI rules for typography and accessibility (WCAG 2.2 AA), and an information architecture that follows the standards of the healthcare booking industry. It also defined personas, user flows, the data model and a definition of done.",
    light: "My main design direction was lightness.",
    lightWhy: "A health app shouldn't feel heavy when you open it, so the SDD asks for generous whitespace, one primary action per screen, soft surfaces and no heavy shadows, gradients or stock photos.",
    color: "For the colors, I defined in the SDD that the palette had to be clearly different from Doctolib's blue and aligned with health, well-being and wellness.",
    palette: "The result is a palette called \"Sage & Linen\": a warm off-white background instead of clinical pure white, a sage green as the primary color (salvia means sage in Latin, and it comes from salvare, \"to heal\"), and a soft apricot accent for gentle highlights.",
    contrast: "Every color pair in the SDD was contrast-checked before any code was written (white text on the sage green, for example, is 6.23:1, well above the 4.5:1 minimum).",
    red: "Red is used only for real errors, and no status relies on color alone: each one also has an icon and a label.",
    type: "For typography, I chose Figtree, a light and friendly typeface that is still very legible in dense tables.",
    rem: "All sizes are in rem so the UI respects the user's text settings, with a minimum of 16px for body text on mobile.",
}
const BUILD = {
    lead: "To avoid mistakes (or things the AI would overlook because of the large amount of information), I split the implementation into 7 phases instead of one big prompt:",
    truth: "The SDD lived inside the project as the single source of truth, together with a CLAUDE.md file containing the working rules (design tokens only, no dead buttons, accessibility on every screen).",
    loop: "In each phase, Claude Code first showed me its plan. After I approved it, it built that phase, and I checked the result in the preview before moving on to the next one.",
    last: "In the last phase, after a QA and accessibility audit, Claude Code deployed both prototypes to Vercel, so anyone can open and test them through a public link.",
}
const PHASES = [
    "project setup, design system and styleguide",
    "shared mock data and live sync between the two apps",
    "patient app part A (home, search, practitioner profile, booking flow)",
    "patient app part B (appointments, teleconsultation, messages, documents, account)",
    "practice app part A (Today, Agenda)",
    "practice app part B (patients, messages, billing, insights, settings)",
    "QA, accessibility audit, polish and deploy",
]
const RESULT = {
    lead: "The part I like the most is that both prototypes share the same data and update in real time.",
    book: "If you open them in two browser tabs and book an appointment in the patient app, it shows up immediately in the practitioner's agenda.",
    share: "If the practitioner shares a prescription after a consultation, it appears in the patient's documents.",
    slots: "Changes in the practice settings (opening hours, visit types) change the slots patients can book.",
    how: "The sync is simulated: both apps share data stored in the browser, so it works when you open them side by side in the same browser.",
    next: "Making it work across real devices would need a backend, which could be a next step.",
}
const DESKTOP = [
    ["agenda", "Desktop agenda front desk's view"],
    ["billing", "Desktop Billing page front desk's view"],
    ["doctor", "Desktop agenda doctor's view"],
    ["inbox", "Desktop Messages front desk's view"],
] as const
const MOBILE = [
    ["home", "Mobile app Home screen"],
    ["visits", "Mobile app Appointments and Booking screen"],
    ["chat", "Mobile app Messages screen"],
    ["docs", "Mobile app Documents screen"],
    ["family", "Mobile app Adding Relatives screen (inside the Accounts screen)"],
] as const
const LEARN = [
    "One of my main takeaways from this project is that I forgot to add a few use-cases and edge cases to my SDD, which only appeared during QA.",
    "I spent a good amount of time fixing use cases in the prototypes because I hadn't defined them in the SDD and had to keep giving new prompts to Claude Code to fix them.",
    "I discussed the problem on Claude and asked Claude to write the most efficient prompt that I could give Claude Code, to avoid wasting time on more back-and-forths.",
    "For my next project, I will remember to add different use cases and edge cases to the SDD, to avoid spending so much time fixing bugs that I found out during QA.",
]

const still = () => window.matchMedia("(prefers-reduced-motion:reduce)").matches

// ---------- The page ----------

/** A headline whose letters move away from the cursor, as on the rest of the site */
function Title({ text }: { text: string }) {
    const ref = useRef<HTMLHeadingElement>(null)
    useEffect(() => {
        const head = ref.current!
        const ls = Array.from(head.querySelectorAll<HTMLElement>(".sv-c")).map((el) => ({ el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 }))
        let mx = -999, my = -999, frame = 0
        const tick = () => {
            frame = 0
            const box = head.getBoundingClientRect()
            if (box.bottom < 0) return
            const reach = Math.max(64, parseFloat(getComputedStyle(head).fontSize) * 1.9)
            let energy = 0
            for (const l of ls) {
                const dx = box.left + l.el.offsetLeft - head.offsetLeft + l.el.offsetWidth / 2 - mx
                const dy = box.top + l.el.offsetTop - head.offsetTop + l.el.offsetHeight / 2 - my
                const d = Math.hypot(dx, dy) || 1
                if (d < reach) {
                    const f = (1 - d / reach) * 6
                    l.vx += (dx / d) * f
                    l.vy += (dy / d) * f
                    l.vr += (dx / d) * f * 0.35
                }
                l.vx = (l.vx - l.x * 0.09) * 0.82
                l.vy = (l.vy - l.y * 0.09) * 0.82
                l.vr = (l.vr - l.r * 0.09) * 0.82
                l.x += l.vx
                l.y += l.vy
                l.r += l.vr
                energy += Math.abs(l.vx) + Math.abs(l.vy) + Math.abs(l.vr)
                l.el.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px) rotate(${l.r.toFixed(1)}deg)`
            }
            if (energy > 0.05) wake()
        }
        const wake = () => {
            if (!frame && !still()) frame = requestAnimationFrame(tick)
        }
        const move = (e: PointerEvent) => {
            if (e.pointerType === "touch") return
            mx = e.clientX
            my = e.clientY
            wake()
        }
        window.addEventListener("pointermove", move)
        return () => {
            window.removeEventListener("pointermove", move)
            cancelAnimationFrame(frame)
        }
    }, [])
    return (
        <h1 ref={ref} className="xl" aria-label={text}>
            {text.split(" ").map((w, i, all) => (
                <span key={i} aria-hidden="true">
                    <span className="sv-w">
                        {[...w].map((c, j) => (
                            <span key={j} className="sv-c">
                                {c}
                            </span>
                        ))}
                    </span>
                    {i < all.length - 1 && " "}
                </span>
            ))}
        </h1>
    )
}

// ---------- Shared pieces ----------

/** A link to a part of the homepage ("/#work") follows the "Home page" setting */
const goTo = (link: string, homeLink: string) => (/^\/?#/.test(link) ? (homeLink || "/").split("#")[0] + link.slice(link.indexOf("#")) : link)

const Back = ({ href }: { href: string }) => (
    <Link href={href} openInNewTab={false}>
        <a className="sv-back">← AI Playground</a>
    </Link>
)
const Links = () => (
    <ul className="sv-links">
        {LINKS.map(([t, href]) => (
            <li key={href}>
                <a href={href} target="_blank" rel="noopener">
                    {t.replace(" ↗", "\u00a0↗")}
                </a>
            </li>
        ))}
    </ul>
)
/** "Click" or "Hover over" on a computer, "Tap" on a phone */
const Verb = ({ wide }: { wide: string }) => (
    <>
        <span className="sv-wide">{wide}</span>
        <span className="sv-small">Tap</span>
    </>
)
const Shot = ({ src, alt }: { src: string; alt: string }) => (
    <div className="sv-shot">
        <img src={src} alt={alt} />
    </div>
)
const Phone = ({ src, alt }: { src: string; alt: string }) => (
    <div className="ph">
        <img src={src} alt={alt} />
    </div>
)
function Video({ im }: P) {
    const [state, setState] = useState<"poster" | "playing" | "blocked">("poster")
    return (
        <figure>
            <div className="sv-video">
                {state === "playing" ? (
                    <video src={VIDEO} ref={(v) => v?.focus({ preventScroll: true })} controls autoPlay playsInline onError={() => setState("blocked")} />
                ) : (
                    <>
                        <img src={im.poster} alt="Salvia Pro and Salvia side by side" />
                        {state === "blocked" ? (
                            <a className="sv-play" href={VIDEO} target="_blank" rel="noopener">
                                Open the video ↗
                            </a>
                        ) : (
                            <button type="button" className="sv-play round" aria-label="Play the video" onClick={() => setState("playing")}>
                                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                                    <path d="M7 4l13 8-13 8z" fill="currentColor" />
                                </svg>
                            </button>
                        )}
                    </>
                )}
            </div>
            <figcaption className="sv-cap">
                <Verb wide="Hover over" /> {VIDEO_NOTE}
            </figcaption>
        </figure>
    )
}

/** Salvia's own colours, from the "Sage & Linen" palette */
const Swatches = () => (
    <div className="sv-swatch" aria-hidden="true">
        <i style={{ background: "#fafaf7" }} />
        <i style={{ background: "#2d6957" }} />
        <i style={{ background: "#faeade" }} />
    </div>
)
const Contrast = () => (
    <p className="sv-contrast" aria-hidden="true">
        6.23:1
    </p>
)
const Aa = () => (
    <p className="sv-aa" aria-hidden="true">
        Aa
    </p>
)

// ---------- The sections ----------

function Gallery({ of, im, kind }: P & { of: readonly (readonly [keyof Images, string])[]; kind: "pro" | "app" }) {
    const [at, setAt] = useState(0)
    const [k, caption] = of[at]
    // The other pictures are fetched in advance, so a dot never shows an empty frame
    const all = of.map(([key]) => im[key]).join("\n")
    useEffect(() => all.split("\n").forEach((src) => (new Image().src = src)), [all])
    return (
        <div className={`sp-gal ${kind}`}>
            {kind === "pro" ? <Shot src={im[k]} alt={caption} /> : <Phone src={im[k]} alt={caption} />}
            <p className="sv-cap" aria-live="polite">
                {caption}
            </p>
            <div className="sv-dots">
                {of.map(([key, name], i) => (
                    <button key={key} type="button" aria-label={name} aria-pressed={i === at} onClick={() => setAt(i)} />
                ))}
            </div>
        </div>
    )
}

/** One of the real prototypes, running at its own width and scaled to the room it has */
function Frame({ src, title, width, picture, foot = 0 }: { src: string; title: string; width: number; picture: string; foot?: number }) {
    const ref = useRef<HTMLDivElement>(null)
    const [box, setBox] = useState({ w: 0, h: 0 })
    useEffect(() => {
        const watch = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
        watch.observe(ref.current!)
        return () => watch.disconnect()
    }, [])
    const scale = box.w / width
    // On the Framer canvas the picture stands in for the app
    const live = RenderTarget.current() !== RenderTarget.canvas
    return (
        <div className="sp-frame" ref={ref}>
            <img src={picture} alt="" />
            {live && scale > 0 && <iframe src={src} title={title} loading="lazy" style={{ width, height: (box.h - foot) / scale, transform: `scale(${scale})` }} />}
        </div>
    )
}

const Out = ({ n }: { n: number }) => (
    <a href={LINKS[n][1]} target="_blank" rel="noopener">
        {LINKS[n][0].replace(" ↗", "\u00a0↗")}
    </a>
)

/** Both real prototypes, side by side. On a phone, only the patient app */
function Live({ im }: P) {
    return (
        <>
            <p className="sp-try">
                <span className="sv-wide">Both prototypes are live: book an appointment on the phone and watch it arrive in the agenda.</span>
                <span className="sv-small">The patient app is live: tap to try it. To see Salvia Pro, the practice side, open this page on a computer, as it was planned for desktop.</span>
            </p>
            <div className="sp-live">
                <div className="sp-pro">
                    <Frame src="https://salvia-drab.vercel.app/pro/agenda" title="Salvia Pro, the desktop app for medical practices" width={1440} picture={im.agenda} />
                </div>
                <div className="ph sp-app">
                    <Frame src="https://salvia-drab.vercel.app/app" title="Salvia, the mobile app for patients" width={390} foot={12} picture={im.home} />
                </div>
                <Out n={1} />
                <Out n={2} />
            </div>
        </>
    )
}

/** A computer on the left, a phone on the right, and the way the data travels */
const Way = ({ back }: { back?: boolean }) => (
    <svg className="sp-way" viewBox="0 0 200 48" aria-hidden="true">
        <rect x="1.5" y="6" width="54" height="34" rx="5" />
        <path d="M18 46h21" />
        <rect x="174" y="4" width="24" height="42" rx="6" />
        <path className="go" d={back ? "M160 24H72M82 14L72 24l10 10" : "M70 24h88M148 14l10 10-10 10"} />
    </svg>
)

function Page({ im, playground }: P & { playground: string }) {
    return (
        <>
            <section className="sp-top">
                <Back href={playground} />
                <p className="label">{T.label}</p>
                <Title text={T.title} />
                <div className="sp-intro">
                    <p className="lead">{T.intro}</p>
                    <div>
                        <p>{T.tools}</p>
                        <Links />
                    </div>
                </div>
            </section>
            <section className="sp-demo" aria-label="Try it">
                <p className="sp-hint">
                    <Verb wide="Click" /> a time on the phone and confirm: the appointment appears in the practice's agenda.
                </p>
                <Demo />
                <p className="sp-note">{T.note}</p>
            </section>
            <section>
                <h2 className="sec">{HEADS.idea}</h2>
                <p className="lead sv-gap">{IDEA.lead}</p>
                <div className="sp-two">
                    <div className="dk">
                        <p className="lead">{IDEA.pro}</p>
                        <Shot src={im.agenda} alt={DESKTOP[0][1]} />
                    </div>
                    <div className="ac">
                        <p className="lead">{IDEA.app}</p>
                        <Phone src={im.home} alt={MOBILE[0][1]} />
                    </div>
                </div>
                <div className="sv-cols2 sv-gap2">
                    <p>{IDEA.bench}</p>
                    <p>{IDEA.flow}</p>
                </div>
            </section>
            <section className="dk">
                <h2 className="sec">{HEADS.video}</h2>
                <Video im={im} />
            </section>
            <section>
                <h2 className="sec">{HEADS.sdd}</h2>
                <div className="sp-start">
                    <p className="lead">{SDD.start}</p>
                    <p>{SDD.what}</p>
                </div>
                <ul className="sp-tiles">
                    <li>
                        <div className="sp-pic light">
                            <Phone src={im.home} alt={MOBILE[0][1]} />
                        </div>
                        <p className="h3">{SDD.light}</p>
                        <p>{SDD.lightWhy}</p>
                    </li>
                    <li>
                        <div className="sp-pic">
                            <Swatches />
                        </div>
                        <p className="h3">{SDD.color}</p>
                        <p>{SDD.palette}</p>
                    </li>
                    <li>
                        <div className="sp-pic ac">
                            <Contrast />
                        </div>
                        <p className="h3">{SDD.contrast}</p>
                        <p>{SDD.red}</p>
                    </li>
                    <li>
                        <div className="sp-pic linen">
                            <Aa />
                        </div>
                        <p className="h3">{SDD.type}</p>
                        <p>{SDD.rem}</p>
                    </li>
                </ul>
            </section>
            <section className="flat">
                <h2 className="sec">{HEADS.build}</h2>
                <p className="lead sv-gap">{BUILD.lead}</p>
                <ol className="sp-map">
                    {PHASES.map((t, i) => (
                        <li key={t} className={["both", "both", "app", "app", "pro", "pro", "both"][i]}>
                            <span className="h3">Phase {i}:</span> <span>{t}</span>
                        </li>
                    ))}
                </ol>
                <div className="sv-cols3 sv-gap2">
                    <p>{BUILD.truth}</p>
                    <p>{BUILD.loop}</p>
                    <p>{BUILD.last}</p>
                </div>
            </section>
            <section className="dk">
                <h2 className="sec">{HEADS.result}</h2>
                <p className="lead sv-gap">{RESULT.lead}</p>
                <Live im={im} />
                <ul className="sv-cols3 sp-ways">
                    <li>
                        <Way back />
                        <p>{RESULT.book}</p>
                    </li>
                    <li>
                        <Way />
                        <p>{RESULT.share}</p>
                    </li>
                    <li>
                        <Way />
                        <p>{RESULT.slots}</p>
                    </li>
                </ul>
                <div className="sp-how">
                    <div>
                        <p>{RESULT.how}</p>
                        <p>{RESULT.next}</p>
                    </div>
                    <Out n={0} />
                </div>
            </section>
            <section className="sp-shots">
                <div>
                    <h2 className="sec">{HEADS.desktop}</h2>
                    <Gallery of={DESKTOP} im={im} kind="pro" />
                </div>
                <div>
                    <h2 className="sec">{HEADS.mobile}</h2>
                    <Gallery of={MOBILE} im={im} kind="app" />
                </div>
            </section>
            <section className="flat">
                <h2 className="sec">{HEADS.learn}</h2>
                <div className="sv-cols3 sp-learn">
                    {LEARN.slice(0, 3).map((t) => (
                        <p key={t}>{t}</p>
                    ))}
                </div>
                <p className="sp-last">{LEARN[3]}</p>
            </section>
            <section className="ac sp-end" aria-label="Links to Salvia">
                <Links />
            </section>
        </>
    )
}

const Nexts = ({ work, playground }: { work: string; playground: string }) => (
    <section>
        <h2 className="sec">See my other projects</h2>
        <div className="sv-nexts">
            {[
                ["Other works", work],
                ["AI Playground", playground],
            ].map(([name, href]) => (
                <Link key={name} href={href} openInNewTab={false}>
                    <a className="sv-next">
                        <span className="h3">{name}</span>
                        <span className="sv-go" aria-hidden="true">
                            <svg viewBox="0 0 18 18" width="22" height="22">
                                <path d="M2 9h13M9.5 3L15.5 9l-6 6" stroke="currentColor" strokeWidth="2" fill="none" />
                            </svg>
                        </span>
                    </a>
                </Link>
            ))}
        </div>
    </section>
)

// ---------- The booking demo, with Salvia's own colours and font ----------

function Icon({ d, width = 1.75 }: { d: string; width?: number }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={d} />
        </svg>
    )
}

const LEAF = "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10zM2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"
const BELL = "M10.3 21a2 2 0 0 0 3.4 0M3.3 15.3A1 1 0 0 0 4 17h16a1 1 0 0 0 .7-1.7C19.4 14 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.4 6-2.7 7.3"
const GLOBE = "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"
const BACK = "M15 18l-6-6 6-6"
const CHECK = "M4 12.5l5.5 5.5L20 7"

/** Moves the keyboard to the new screen when the button that was pressed is gone. */
function useScreenFocus(screen: string) {
    const ref = useRef<HTMLDivElement>(null)
    const last = useRef(screen)
    useEffect(() => {
        if (last.current === screen) return
        last.current = screen
        ref.current?.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true })
    }, [screen])
    return ref
}

/** Minutes after 09:00 */
const SLOTS = [
    { time: "09:40", at: 40 },
    { time: "10:50", at: 110 },
    { time: "11:10", at: 130 },
]
const PATIENTS = ["Léa Martin", "Hugo Martin", "Jean Martin"]
const GREEN = ["#2f6a58", "#e4efe9"]
const BLUE = ["#4a7373", "#e7f2f8"]
const SAND = ["#a17850", "#f5efe2"]
const LILAC = ["#6b5b95", "#eceaf4"]
const PEACH = ["#a85a2a", "#faeade"]
const ROSE = ["#9c4f5c", "#f6e8ea"]

const AGENDAS = [
    {
        initials: "CL",
        name: "Dr. Laurent",
        job: "General practitioner",
        visits: [
            { at: 0, time: "09:00", who: "Amira Benali", colors: BLUE },
            { at: 60, time: "10:00", who: "Zoé Martinez", colors: GREEN },
            { at: 90, time: "10:30", who: "Mamadou Diallo", colors: GREEN },
            { at: 150, time: "11:30", who: "Youssef Amrani", colors: GREEN },
        ],
    },
    {
        initials: "TN",
        name: "Dr. Nguyen",
        job: "Dermatologist",
        visits: [
            { at: 20, time: "09:20", who: "Linh Tran", colors: SAND, length: 30 },
            { at: 50, time: "09:50", who: "Aïcha Traoré", colors: GREEN },
            { at: 70, time: "10:10", who: "Nora Saïdi", colors: BLUE, length: 30 },
            { at: 130, time: "11:10", who: "Fatima El Idrissi", colors: SAND, length: 30 },
        ],
    },
    {
        initials: "IM",
        name: "Inès Moreau",
        job: "Physiotherapist",
        visits: [
            { at: 30, time: "09:30", who: "Zoé Martinez", colors: LILAC, length: 30 },
            { at: 120, time: "11:00", who: "Karim Bensaïd", colors: PEACH, length: 45 },
        ],
    },
    {
        initials: "SH",
        name: "Dr. Haddad",
        job: "Pediatrician",
        visits: [
            { at: 70, time: "10:10", who: "Noah Bernard", colors: BLUE },
            { at: 90, time: "10:30", who: "Rose Lemoine", colors: PEACH },
            { at: 150, time: "11:30", who: "Ethan Durand", colors: ROSE, length: 30 },
        ],
    },
]

type BookingStep = "search" | "review" | "confirmed"

const MENU = ["Today", "Agenda", "Patients", "Messages", "Teleconsultation", "Billing", "Insights", "Settings"]

/** The clinic's agenda (Salvia Pro) and the patient's phone (Salvia): a time booked on the phone arrives in the agenda */
function Demo() {
    const [step, setStep] = useState<BookingStep>("search")
    const [picked, setPicked] = useState(0)
    // The slots booked so far, and how many of them have reached the clinic
    const [booked, setBooked] = useState<number[]>([])
    const [arrived, setArrived] = useState(0)
    const agenda = useRef<HTMLDivElement>(null)
    const phone = useScreenFocus(step)
    const cleanUp = useRef<() => void>(() => {})
    useEffect(() => () => cleanUp.current(), [])

    const slot = SLOTS[picked]
    const patient = PATIENTS[step === "confirmed" ? booked.length - 1 : booked.length] ?? PATIENTS[0]
    const full = booked.length === SLOTS.length

    const confirm = (button: HTMLElement) => {
        const next = [...booked, picked]
        const from = button.getBoundingClientRect()
        const column = agenda.current?.children[1]
        const to = column?.getBoundingClientRect()
        setBooked(next)
        setStep("confirmed")
        if (!column || !to || still()) return setArrived(next.length)

        // A green dot carries the booking from the phone to its place in the agenda
        const dot = document.createElement("div")
        dot.className = "sd-fly"
        document.body.append(dot)
        const x0 = from.left + from.width / 2
        const y0 = from.top
        const x1 = to.left + to.width / 2
        const y1 = to.top + 8 + (slot.at + 10) * parseFloat(getComputedStyle(column).getPropertyValue("--min"))
        const flight = dot.animate(
            [
                { transform: `translate(${x0}px,${y0}px) scale(.3)` },
                { transform: `translate(${(x0 + x1) / 2 + 60}px,${(y0 + y1) / 2}px) scale(1.5)` },
                { transform: `translate(${x1}px,${y1}px) scale(.8)` },
            ],
            { duration: 620, easing: "cubic-bezier(.5,0,.3,1)" }
        )
        cleanUp.current = () => {
            flight.cancel()
            dot.remove()
        }
        flight.onfinish = () => {
            dot.remove()
            setArrived(next.length)
        }
    }

    const again = () => {
        if (full) {
            setBooked([])
            setArrived(0)
        }
        setStep("search")
    }

    return (
        <div className="sv-demo">
            <div className="sd-win" role="img" aria-label={`The clinic's agenda. ${arrived} new online ${arrived === 1 ? "booking" : "bookings"}.`}>
                <div className="sd-win-top">
                    <Icon d={LEAF} />
                    Salvia Pro
                    <em>Today</em>
                    <span className="sd-bell">
                        <Icon d={BELL} />
                        {arrived > 0 && <b key={arrived}>{arrived}</b>}
                    </span>
                </div>
                <div className="sd-menu">
                    {MENU.map((m) => (
                        <span key={m} className={m === "Agenda" ? "on" : ""}>
                            {m}
                        </span>
                    ))}
                </div>
                <div className="sd-docs">
                    <i />
                    {AGENDAS.map((a) => (
                        <span key={a.initials}>
                            <i className="sd-face" style={{ fontStyle: "normal" }}>
                                {a.initials}
                            </i>
                            <span>
                                {a.name}
                                <small>{a.job}</small>
                            </span>
                        </span>
                    ))}
                </div>
                <div className="sd-agenda" ref={agenda}>
                    <div>
                        {["09:00", "10:00", "11:00"].map((t, i) => (
                            <span key={t} style={{ "--at": i * 60 } as CSSProperties}>
                                {t}
                            </span>
                        ))}
                    </div>
                    {AGENDAS.map((a, i) => (
                        <div key={a.initials}>
                            {a.visits.map((v) => (
                                <span key={v.time} className="sd-visit" style={{ "--at": v.at, "--len": "length" in v ? v.length : 20, "--e": v.colors[0], "--f": v.colors[1] } as CSSProperties}>
                                    {v.time} {v.who}
                                </span>
                            ))}
                            {i === 0 &&
                                booked.slice(0, arrived).map((s, n) => (
                                    <span key={`new-${s}`} className="sd-visit new" style={{ "--at": SLOTS[s].at, "--len": 20, "--e": GREEN[0] } as CSSProperties}>
                                        {SLOTS[s].time} {PATIENTS[n]}
                                        <Icon d={GLOBE} />
                                    </span>
                                ))}
                        </div>
                    ))}
                </div>
            </div>

            <div className="sd-phone">
                <div>
                    <div className="sd-screen sd-sal" ref={phone}>
                        {step === "search" && (
                            <>
                                <div className="sd-sal-top">Book an appointment</div>
                                <div className="sd-sal-body">
                                    <b>In Paris 10e</b>
                                    <div className="sd-box">
                                        <div className="sd-doc">
                                            <span className="sd-face">CL</span>
                                            <span>
                                                <b>Dr. Camille Laurent</b>
                                                General practitioner
                                                <br />
                                                Centre de Santé Canal Saint-Martin
                                            </span>
                                        </div>
                                        <p>Next available: Today</p>
                                        <div className="sd-slots">
                                            {SLOTS.map((s, i) => (
                                                <button
                                                    key={s.time}
                                                    type="button"
                                                    disabled={booked.includes(i)}
                                                    data-first={!booked.includes(i) && SLOTS.findIndex((_, j) => !booked.includes(j)) === i ? "" : undefined}
                                                    onClick={() => {
                                                        setPicked(i)
                                                        setStep("review")
                                                    }}
                                                >
                                                    {s.time}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <b className="sd-near">Nearby</b>
                                    <div className="sd-box">
                                        <div className="sd-doc">
                                            <span className="sd-face" style={{ background: SAND[1] }}>
                                                JM
                                            </span>
                                            <span>
                                                <b>Dr. Julien Mercier</b>
                                                General practitioner
                                                <br />
                                                Cabinet Médical Oberkampf
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                        {step === "review" && (
                            <>
                                <div className="sd-sal-top">
                                    <button type="button" className="sd-back" aria-label="Back to the times" onClick={() => setStep("search")}>
                                        <Icon d={BACK} />
                                    </button>
                                    With Dr. Camille Laurent
                                </div>
                                <div className="sd-steps">
                                    <span>
                                        Review <small>Step 5 of 5</small>
                                    </span>
                                    <i />
                                </div>
                                <div className="sd-sal-body">
                                    <strong>Review and confirm</strong>
                                    <div className="sd-box sd-rows">
                                        <div>
                                            <small>Patient</small>
                                            <span>{patient}</span>
                                        </div>
                                        <div>
                                            <small>Visit type</small>
                                            <span>General consultation · 20 min</span>
                                        </div>
                                        <div>
                                            <small>Date and time</small>
                                            <span>Today at {slot.time}</span>
                                        </div>
                                    </div>
                                    <button type="button" className="sd-main" data-first="" onClick={(e) => confirm(e.currentTarget)}>
                                        Confirm appointment
                                    </button>
                                </div>
                            </>
                        )}
                        {step === "confirmed" && (
                            <div className="sd-sal-body sd-ok">
                                <span>
                                    <Icon d={CHECK} width={2.4} />
                                </span>
                                <strong>Your appointment is confirmed!</strong>
                                <p>
                                    {patient}, today at {slot.time}
                                    <br />
                                    Dr. Camille Laurent
                                </p>
                                <button type="button" className="sd-main" data-first="" onClick={again}>
                                    {full ? "Start over" : "Book another appointment"}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <span className="sv-sr" aria-live="polite">
                {step === "confirmed" ? `Confirmed: ${patient}, today at ${slot.time}. The clinic's agenda is up to date.` : ""}
            </span>
        </div>
    )
}

// ---------- The component and its settings ----------

const PICTURES = { agenda: "1 Agenda", billing: "2 Billing", doctor: "3 Doctor view", inbox: "4 Messages", home: "5 App home", visits: "6 App appointments", chat: "7 App messages", docs: "8 App documents", family: "9 App relatives", poster: "10 Video cover" }

/** Shows a grey sheet with the name of the picture until it is added in the panel */
const missing = (name: string) =>
    `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect width="1000" height="1000" fill="#ddd"/><text x="500" y="510" text-anchor="middle" font-family="sans-serif" font-size="64">${name}</text></svg>`)}`

/**
 * @framerSupportedLayoutWidth any-prefer-fixed
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1200
 */
export default function SalviaCase(props: Props) {
    const { pictures, homeLink, workLink, playgroundLink, black, white, accent, resultFont, bodyFont, boldFont, style } = props
    const picture = (key: keyof Images) => pictures?.[key]?.src || missing(PICTURES[key])
    const im = Object.fromEntries(Object.keys(PICTURES).map((k) => [k, picture(k as keyof Images)])) as Images
    const type = (name: string, font: CSSProperties, family: string, weight: number) => ({
        [`--${name}`]: font?.fontFamily ?? family,
        [`--${name}-w`]: font?.fontWeight ?? weight,
    })
    const vars = {
        "--k": black,
        "--w": white,
        "--a": accent,
        ...type("result", resultFont, '"Anybody", sans-serif', 800),
        ...type("body", bodyFont, '"Albert Sans", sans-serif', 400),
        ...type("bold", boldFont, '"Albert Sans", sans-serif', 600),
    } as CSSProperties
    const work = goTo(workLink, homeLink)
    const playground = goTo(playgroundLink, homeLink)
    return (
        <div style={{ width: "100%", ...vars, ...style }}>
            <style dangerouslySetInnerHTML={{ __html: css }} />
            <style dangerouslySetInnerHTML={{ __html: SALVIA_FONT }} />
            <div className="sv">
                <div className="sv-in">
                    <Page im={im} playground={playground} />
                    <Nexts work={work} playground={playground} />
                </div>
            </div>
        </div>
    )
}

SalviaCase.displayName = "Salvia Case"

const fontControl = (title: string) => ({
    type: ControlType.Font as const,
    title,
    controls: "basic" as const,
    displayFontSize: false,
    displayTextAlignment: false,
})
const pictureControl = (title: string) => ({ type: ControlType.ResponsiveImage as const, title })

addPropertyControls(SalviaCase, {
    resultFont: fontControl("Result font"),
    bodyFont: fontControl("Body font"),
    boldFont: fontControl("Bold font"),
    pictures: {
        type: ControlType.Object,
        title: "Pictures",
        controls: {
            agenda: pictureControl(PICTURES.agenda),
            billing: pictureControl(PICTURES.billing),
            doctor: pictureControl(PICTURES.doctor),
            inbox: pictureControl(PICTURES.inbox),
            home: pictureControl(PICTURES.home),
            visits: pictureControl(PICTURES.visits),
            chat: pictureControl(PICTURES.chat),
            docs: pictureControl(PICTURES.docs),
            family: pictureControl(PICTURES.family),
            poster: pictureControl(PICTURES.poster),
        },
    },
    homeLink: { type: ControlType.String, title: "Home page", defaultValue: "/" },
    workLink: { type: ControlType.String, title: "Other works", defaultValue: "/#work" },
    playgroundLink: { type: ControlType.String, title: "Playground", defaultValue: "/#playground" },
    black: { type: ControlType.Color, title: "Black", defaultValue: "#0a0a0a" },
    white: { type: ControlType.Color, title: "White", defaultValue: "#ffffff" },
    accent: { type: ControlType.Color, title: "Accent", defaultValue: "#2d6957" },
})

// Salvia's font (Figtree), stored in the file. Nothing to change below.
const SALVIA_FONT = `@font-face{font-family:"Salvia Figtree";font-weight:300 700;src:url(data:font/woff2;base64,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) format("woff2")}`
