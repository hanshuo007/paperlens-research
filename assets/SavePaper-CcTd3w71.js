import{e as h,J as p,r as i,j as s,y as k}from"./index-Cj7AkdEH.js";import{u as f,s as m}from"./useLibrary-BWXeUOSM.js";/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const x=[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]],M=h("chevron-down",x);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const y=[["path",{d:"M3 12h.01",key:"nlz23k"}],["path",{d:"M3 18h.01",key:"1tta3j"}],["path",{d:"M3 6h.01",key:"1rqtza"}],["path",{d:"M8 12h13",key:"1za7za"}],["path",{d:"M8 18h13",key:"1lx6n3"}],["path",{d:"M8 6h13",key:"ik3vkj"}]],b=h("list",y);var j=p();function z({paper:r,compact:a,onRemove:o}){var u;const c=i.useRef(null),e=f().some(t=>t.id===r.id),[n,l]=i.useState(!1),d=e?"取消收藏":"收藏";return i.useEffect(()=>{if(!n)return;const t=window.setTimeout(()=>l(!1),2600);return()=>window.clearTimeout(t)},[n]),s.jsxs(s.Fragment,{children:[s.jsxs("button",{ref:c,type:"button",className:a?"save-paper is-compact":"save-paper","aria-label":d+" "+r.title,title:d,"aria-pressed":e,onClick:()=>{const t=m(r,!e);l(!t),t&&e&&(o==null||o())},children:[s.jsx(k,{size:a?17:15,fill:e?"currentColor":"none","aria-hidden":"true"}),!a&&s.jsx("span",{children:e?"已收藏":"收藏"})]}),n&&j.createPortal(s.jsx("div",{role:"alert",className:"pl-toast",children:"无法更新收藏，请检查浏览器的存储权限和空间。"}),((u=c.current)==null?void 0:u.closest("dialog"))??document.body)]})}export{M as C,b as L,z as S};
