import type { CSSProperties, ReactNode } from 'react';
export type IconName = 'search'|'trap'|'capture'|'folder'|'chat'|'lock'|'check'|'arrow'|'sound'|'mute'|'pin'|'ghost'|'people';
export function Icon({name,size=20,...props}:{name:IconName;size?:number;className?:string}) {
  const paths:Record<IconName,ReactNode>={
    search:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M8 8l2-1"/></>,
    trap:<><path d="M5 8h14v11H5zM8 8V5h8v3M2 12h3m14 0h3M12 2v3M12 19v3"/><circle cx="12" cy="13" r="2"/></>,
    capture:<><circle cx="7" cy="15" r="5"/><circle cx="17" cy="9" r="5"/><path d="m10 11 4-3M7 10V5m10 9v5"/></>,
    folder:<path d="M3 7V4h7l2 3h9v13H3zM3 10h18"/>,
    chat:<path d="M4 4h16v12H9l-5 4V4zM8 8h8M8 12h5"/>,
    lock:<><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/></>,
    check:<path d="m5 12 4 4L20 5"/>,
    arrow:<path d="M4 12h16m-6-6 6 6-6 6"/>,
    sound:<><path d="M4 9h4l5-4v14l-5-4H4zM17 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></>,
    mute:<><path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6m0-6-5 6"/></>,
    pin:<><path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="9" r="2"/></>,
    ghost:<><path d="m3 10 4-2 2-5h6l2 5 4 2H3zM8 12h3m2 0h3M9 12v3m6-3v3M5 22l3-6h8l3 6M10 17l2 4 2-4"/></>,
    people:<><circle cx="9" cy="7" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4M17 4a3 3 0 0 1 0 6m1 4a5 5 0 0 1 3 5v2"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
export function Landmark({district}:{district:number}) {
  const buildings=[
    <><path d="M6 43h68M14 43V22h38v21M14 22l19-12 19 12M23 31h7v12m10-12h7v12M61 43V8h5m-5 5H48m18 5 8 7M5 48h68"/><path d="M5 53h12m6 0h23m6 0h20"/></>,
    <><path d="M8 46V25l14-9 14 9v21m0 0V18l15-9 15 9v28M4 46h70M17 46V33h10v13M45 25h6m6 0h3M45 33h6m6 0h3M17 25h10"/><path d="M12 16V8h5v5M56 11V4h5v10"/></>,
    <><path d="M8 45h64M12 45V25h56v20M8 25l7-15h50l7 15M8 25q6 9 12 0 6 9 12 0 6 9 12 0 6 9 12 0 6 9 16 0M22 10l-2 15m13-15-1 15m13-15-1 15m13-15-1 15M21 45V32h15v13m12-11h12v7H48z"/></>,
    <><path d="M7 46h66M12 46V29l15-8v8l15-8v25M49 46V14h9v32M63 46V6h8v40M19 36h7m7 0h5M52 6h4M22 46v-5h9v5"/><path d="M65 2h7"/></>,
    <><path d="M5 46h70M10 46V30a30 30 0 0 1 60 0v16M20 46V31a20 20 0 0 1 40 0v15M29 46V32a11 11 0 0 1 22 0v14M5 17h11m48 0h11M36 12v5M18 20l4 4m36-4-4 4M35 37h10m-10 5h10"/></>,
    <><path d="M5 46h70M13 46V21h12v25m30 0V21h12v25M13 21l6-14 6 14m30 0 6-14 6 14M25 46V28l15-14 15 14v18M35 46V35a5 5 0 0 1 10 0v11M40 4v10m-4-7h8"/><circle cx="40" cy="25" r="3"/></>,
    <><path d="M6 46h68M12 46V21h56v25M24 21V10h32v11M8 21l32-17 32 17M21 46V33h9v13m8 0V33h9v13m9-13h5M18 27h44"/><circle cx="40" cy="16" r="5"/><path d="M40 13v3l2 2"/></>,
    <><path d="M8 46h64M18 46V31m44 15V31M10 31c-10-12 3-21 8-16 1-17 24-12 20 0 11 4 5 20-8 16zm40 0c-10-12 3-21 8-16 1-17 24-12 20 0 11 4 5 20-8 16zM31 46v-7h18v7M29 35h22"/></>,
    <><path d="M5 33q13-26 35-26t35 26M10 33V19m60 14V19M5 33h70M20 33V15m20 18V7m20 26V15M5 43h13m7 0h28m7 0h15M8 50h26m9 0h25"/></>,
    <><path d="M8 46h64M13 46V16h54v30M8 16 17 6h46l9 10M22 46V30h12v16m12 0V30h12v16M18 21h44v7H18zM24 11h32"/><path d="M29 36h0m23 0h0"/></>,
    <><path d="m5 46 16-25 13 15 17-30 24 40M14 46V34h13v12m18 0V24h13v22M48 24v-8h7v8M10 46h62M49 33h5m-5 7h5"/></>,
    <><path d="M5 46h70M10 22 40 7l30 15H10zM15 22v20m12-20v20m13-20v20m13-20v20m12-20v20M8 42h64v4M40 7V2h12l-3 3h-9"/></>,
  ];
  return <svg className="landmark" viewBox="0 0 80 58" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{buildings[district]}</svg>;
}
export function CityScene() {
  const buildings=[{x:25,w:70,h:85},{x:107,w:60,h:130},{x:180,w:90,h:95},{x:283,w:65,h:165},{x:360,w:94,h:115},{x:470,w:61,h:80},{x:544,w:80,h:140},{x:637,w:70,h:100}];
  return <svg className="city-scene" viewBox="0 0 760 290" fill="none" aria-hidden="true">
    <defs><linearGradient id="streetlight" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#E8B15A" stopOpacity=".23"/><stop offset="1" stopColor="#E8B15A" stopOpacity="0"/></linearGradient><linearGradient id="nightfall" x1="0" x2="1"><stop stopColor="#1C3440"/><stop offset="1" stopColor="#15232E"/></linearGradient></defs>
    <circle cx="616" cy="39" r="24" fill="#EEE8DA" opacity=".8"/><circle cx="627" cy="30" r="24" fill="#10171E"/>
    <path d="M12 232H744M30 251h112m37 0h209m40 0h180m35 0h80" stroke="#758995" strokeOpacity=".3"/>
    {buildings.map(({x,w,h},i)=><g key={x}><path d={`M${x} 230V${230-h}h${w}v${h}`} fill="url(#nightfall)" stroke="#6B7F8B" strokeOpacity=".36"/><path d={`M${x+9} ${230-h}v-8h${w-18}v8`} stroke="#6B7F8B" strokeOpacity=".36"/>{Array.from({length:Math.floor(h/24)-1},(_,r)=>Array.from({length:Math.floor(w/22)},(_,c)=><rect key={`${r}-${c}`} x={x+12+c*21} y={244-h+r*24} width="7" height="10" rx="1" fill={(r+c+i)%3===0?'#E8B15A':'#587786'} opacity={(r+c+i)%3===0?.58:.2}/>))}</g>)}
    <path d="M316 57V28m-12 29h24M313 28h6" stroke="#6B7F8B" strokeOpacity=".7"/>
    <path d="m165 157-66 95h132zm482 4-64 93h132z" fill="url(#streetlight)"/>
    <path d="M170 232V161q0-13-13-13h-14m509 84v-70q0-13-13-13h-14" stroke="#E8B15A" strokeWidth="3"/><path d="M137 153h20m462 1h20" stroke="#EEE8DA" strokeWidth="3" strokeLinecap="round"/>
    <path d="M76 272c100-55 143 10 243-14 103-26 180-22 337 11" stroke="#E8B15A" strokeOpacity=".5" strokeDasharray="4 8"/>
    <circle cx="319" cy="258" r="5" fill="#E8B15A"/><circle cx="656" cy="269" r="5" fill="#E8B15A"/>
    <g transform="translate(398 183)"><path d="m-15 13 7-4 2-8H6l2 8 7 4H-15z" fill="#EEE8DA"/><path d="M-8 17h16v12l12 22h-40l12-22z" fill="#111920" stroke="#8C9AA0" strokeWidth="1.5"/><path d="M-3 30 0 39l3-9M-8 51l-3 14m19-14 3 14" stroke="#8C9AA0" strokeWidth="1.5"/></g>
  </svg>;
}
export function HunterToken({name,index,you=false}:{name:string;index:number;you?:boolean}) {
  const colors=['#E8B15A','#83B7B5','#D99A89','#AFACD1','#91B895','#D0B9A1','#8AAEC9','#C799B6'];
  return <span className={`hunter-token ${you?'token-you':''}`} style={{'--hunter-color':colors[index%colors.length]} as CSSProperties} title={name}>{Array.from(name.trim()).slice(0,2).join('').toUpperCase()}</span>;
}
