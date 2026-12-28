import{c as d,y as u,r as l,j as s,q as m}from"./index-D_XJKzRx.js";import{u as p,s as f}from"./useLibrary-5NGGyr08.js";/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const x=[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]],b=d("chevron-down",x);var h=u();function k({paper:t,compact:a,onRemove:o}){const e=p().some(r=>r.id===t.id),[i,n]=l.useState(!1),c=e?"取消收藏":"收藏";return l.useEffect(()=>{if(!i)return;const r=window.setTimeout(()=>n(!1),2600);return()=>window.clearTimeout(r)},[i]),s.jsxs(s.Fragment,{children:[s.jsxs("button",{type:"button",className:a?"save-paper is-compact":"save-paper","aria-label":c+" "+t.title,title:c,"aria-pressed":e,onClick:()=>{const r=f(t,!e);n(!r),r&&e&&(o==null||o())},children:[s.jsx(m,{size:a?17:15,fill:e?"currentColor":"none","aria-hidden":"true"}),!a&&s.jsx("span",{children:e?"已收藏":"收藏"})]}),i&&h.createPortal(s.jsx("div",{role:"alert",className:"pl-toast",children:"无法更新收藏，请检查浏览器的存储权限和空间。"}),document.body)]})}export{b as C,k as S};
