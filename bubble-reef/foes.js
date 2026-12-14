window.FOES=(()=>{const i="#3b2a4a",r=`stroke="${i}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`,x=(l,e,t,s)=>[...Array(l)].map((c,M)=>s(Math.PI*2*M/l-Math.PI/2,M)).join(""),a=(l,e,t,s)=>`${(l+s*Math.cos(t)).toFixed(1)} ${(e+s*Math.sin(t)).toFixed(1)}`;function o([l,e,t],[s,c],[M,z,Z]){const w=(g,k,b)=>`<circle cx="${g}" cy="${k}" r="${b}" fill="#2a1840"/><circle cx="${g+b*.35}" cy="${k-b*.4}" r="${b*.38}" fill="#fff"/>`,j=g=>`<path d="M${g} ${t} m0 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0" fill="none" stroke="#2a1840" stroke-width="3.2" stroke-linecap="round"/>`,v=(g,k)=>`<ellipse cx="${M}" cy="${Z}" rx="${g}" ry="${g*.6}" fill="#ff8fb8" opacity="${k}"/><ellipse cx="${z}" cy="${Z}" rx="${g}" ry="${g*.6}" fill="#ff8fb8" opacity="${k}"/>`;return`<g class="fg">${w(l,t+3,5.5)}${w(e,t+3,5.5)}
        <path d="M${l-12} ${t-15} L${l+9} ${t-7} M${e+12} ${t-15} L${e-9} ${t-7}" stroke="${i}" stroke-width="6" stroke-linecap="round"/>
        <path d="M${s-11} ${c+5} Q${s} ${c-6} ${s+11} ${c+5}" fill="none" stroke="${i}" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="${s}" cy="${c+6}" rx="5" ry="3" fill="#ff8fa8" stroke="${i}" stroke-width="2.5"/></g>
      <g class="fw"><g class="sw">${j(l)}</g><g class="sw">${j(e)}</g>
        <path d="M${s-14} ${c} Q${s-7} ${c-7} ${s} ${c} Q${s+7} ${c+7} ${s+14} ${c}" fill="none" stroke="${i}" stroke-width="4.5" stroke-linecap="round"/></g>
      <g class="fs">${w(l,t+1,6.5)}${w(e,t+1,6.5)}${v(7,.7)}
        <path d="M${s-8} ${c} Q${s} ${c+7} ${s+8} ${c}" fill="none" stroke="${i}" stroke-width="4.5" stroke-linecap="round"/></g>
      <g class="fh"><path d="M${l-9} ${t+4} Q${l} ${t-9} ${l+9} ${t+4} M${e-9} ${t+4} Q${e} ${t-9} ${e+9} ${t+4}" fill="none" stroke="#2a1840" stroke-width="5" stroke-linecap="round"/>
        ${v(9,.85)}<path d="M${s-15} ${c-3} Q${s} ${c+22} ${s+15} ${c-3} Z" fill="#c2405f" stroke="${i}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M${s-7} ${c+8} Q${s} ${c+3} ${s+7} ${c+8} Q${s} ${c+13} ${s-7} ${c+8} Z" fill="#ff8fa8"/></g>`}const n=l=>`<g class="steam">${l.map(([e,t],s)=>`<g style="--i:${s}"><circle cx="${e}" cy="${t}" r="7" fill="#fff" opacity=".85"/><circle cx="${e+7}" cy="${t-5}" r="5" fill="#fff" opacity=".85"/></g>`).join("")}</g>`,C=["#ff6b6b","#ffa94d","#ffd43b","#69db7c","#4dabf7","#7c8cff","#f783ac","#38d9a9"],q=`<g class="fall">
      <ellipse cx="100" cy="182" rx="56" ry="7" fill="#0003"/>
      <g class="fb">
        <g class="xg">${x(16,100,116,l=>`<path d="M${a(100,116,l-.13,46)} L${a(100,116,l,84)} L${a(100,116,l+.13,46)} Z" fill="#7a4fc0" ${r}/>`)}</g>
        <g class="xh">${x(16,100,116,(l,e)=>`<path d="M${a(100,116,l,46)} L${a(100,116,l,70)}" stroke="${i}" stroke-width="10" stroke-linecap="round"/><path d="M${a(100,116,l,46)} L${a(100,116,l,70)}" stroke="#c9a8ff" stroke-width="4" stroke-linecap="round"/><circle cx="${a(100,116,l,74).split(" ")[0]}" cy="${a(100,116,l,74).split(" ")[1]}" r="8" fill="${C[e%8]}" stroke="${i}" stroke-width="3.5"/>`)}</g>
        <ellipse cx="78" cy="168" rx="12" ry="7" fill="#9b6bd6" ${r}/><ellipse cx="122" cy="168" rx="12" ry="7" fill="#9b6bd6" ${r}/>
        <circle cx="100" cy="116" r="52" fill="url(#g-urchin)" ${r}/>
        <ellipse cx="80" cy="90" rx="16" ry="8" fill="#fff" opacity=".4" transform="rotate(-30 80 90)"/>
        <circle cx="128" cy="96" r="4" fill="#c9a8ff"/><circle cx="66" cy="132" r="5" fill="#c9a8ff"/><circle cx="136" cy="140" r="3.5" fill="#c9a8ff"/>
      </g>
      <circle cx="84" cy="112" r="12" fill="#fff" ${r} stroke-width="3.5"/><circle cx="116" cy="112" r="12" fill="#fff" ${r} stroke-width="3.5"/>
      ${o([84,116,112],[100,140],[70,130,132])}
      ${n([[52,52],[140,46]])}
    </g>`,h="M0 0 C8 -24 46 -28 56 -8 L38 -3 L56 7 C46 26 8 24 0 0 Z",m=`<path d="${h}" fill="url(#g-crab)" ${r}/><path d="M14 -6 Q24 -13 34 -10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>`,S=`<path d="${h}" fill="#ea5d4e" ${r}/>`,P=`<path d="${h}" fill="none" stroke="#ffe3dc" stroke-width="13" stroke-linejoin="round"/>${m}`,A=`<g class="fall">
      <ellipse cx="100" cy="186" rx="72" ry="7" fill="#0003"/>
      <g class="fb">
        ${[-1,1].map(l=>[0,1,2].map(e=>{const t=100+l*(46+e*8),s=138+e*10,c=`M${t} ${s} Q${t+l*26} ${s-6} ${t+l*34} ${s+22}`;return`<path d="${c}" fill="none" stroke="${i}" stroke-width="11" stroke-linecap="round"/><path d="${c}" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/>`}).join("")).join("")}
        <path d="M84 100 L78 66 M116 100 L122 66" stroke="${i}" stroke-width="11" stroke-linecap="round"/><path d="M84 100 L78 66 M116 100 L122 66" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/>
        <g class="xh"><g class="clap l"><path d="M54 128 Q30 112 34 86" fill="none" stroke="${i}" stroke-width="11" stroke-linecap="round"/><path d="M54 128 Q30 112 34 86" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/><g transform="translate(34 88) rotate(-80)">${m}</g></g>
          <g class="clap r"><path d="M146 128 Q170 112 166 86" fill="none" stroke="${i}" stroke-width="11" stroke-linecap="round"/><path d="M146 128 Q170 112 166 86" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/><g transform="translate(166 88) rotate(-100) scale(1 -1)">${m}</g></g></g>
        <ellipse cx="100" cy="134" rx="64" ry="42" fill="url(#g-crab)" ${r}/>
        <path d="M58 150 Q100 172 142 150" fill="none" stroke="#ffb3a3" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="74" cy="116" rx="14" ry="7" fill="#fff" opacity=".35" transform="rotate(-20 74 116)"/>
        <g class="xg"><path d="M38 144 Q42 160 52 163 M162 144 Q158 160 148 163" fill="none" stroke="${i}" stroke-width="11" stroke-linecap="round"/><path d="M38 144 Q42 160 52 163 M162 144 Q158 160 148 163" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/>
          <g transform="translate(50 165) rotate(-10)">${S}</g><g transform="translate(150 165) rotate(190) scale(1 -1)">${P}</g></g>
      </g>
      <circle cx="78" cy="60" r="15" fill="#fff" ${r} stroke-width="4"/><circle cx="122" cy="60" r="15" fill="#fff" ${r} stroke-width="4"/>
      ${o([78,122,60],[100,126],[72,128,128])}
      <g class="crown"><path d="M80 100 L75 74 L89 86 L100 66 L111 86 L125 74 L120 100 Z" fill="#ffd43b" ${r} stroke-width="4"/>
        <circle cx="100" cy="90" r="4.5" fill="#ff6b8b" stroke="${i}" stroke-width="2.5"/><circle cx="75" cy="73" r="3.5" fill="#fff3a8" stroke="${i}" stroke-width="2"/><circle cx="125" cy="73" r="3.5" fill="#fff3a8" stroke="${i}" stroke-width="2"/><circle cx="100" cy="65" r="3.5" fill="#fff3a8" stroke="${i}" stroke-width="2"/></g>
      ${n([[46,46],[148,40]])}
    </g>`,f=(l,e,t)=>`<path d="${l}" fill="none" stroke="${i}" stroke-width="${e}" stroke-linecap="round" stroke-linejoin="round"/><path d="${l}" fill="none" stroke="${t}" stroke-width="${e-9}" stroke-linecap="round" stroke-linejoin="round"/>`,d=(l,e,t,s=13)=>`<circle cx="${l}" cy="${t}" r="${s}" fill="#fff" ${r} stroke-width="4"/><circle cx="${e}" cy="${t}" r="${s}" fill="#fff" ${r} stroke-width="4"/>`,$=(l,e,t,s,c)=>`<ellipse cx="${l}" cy="${e}" rx="${t}" ry="${s}" fill="#fff" opacity=".4" transform="rotate(${c} ${l} ${e})"/>`,B=`<g class="fall">
      <ellipse cx="100" cy="186" rx="76" ry="7" fill="#0003"/>
      <g class="fb">
        <g class="xh tail">${f("M150 170 C176 166 166 140 184 130 C196 124 198 112 190 102",26,"#6fd49a")}<path d="M186 108 L202 90 L178 96 Z" fill="#ffd43b" ${r} stroke-width="4"/></g>
        <path d="M22 186 C18 150 42 124 74 122 C90 104 122 104 134 120 C166 118 186 148 180 186 Z" fill="url(#g-rock)" ${r}/>
        <path d="M60 128 Q70 116 82 124 M128 122 Q142 114 152 126" fill="none" stroke="#5fbf6f" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="48" cy="164" rx="9" ry="5" fill="#fff" opacity=".25"/><ellipse cx="156" cy="170" rx="7" ry="4" fill="#fff" opacity=".2"/>
        <ellipse cx="100" cy="160" rx="31" ry="17" fill="#3b2a4a"/>
        <g class="xg">${f("M100 164 C100 144 98 132 100 112",40,"#6fd49a")}</g>
        <g class="xh">${f("M100 164 C78 150 124 134 100 112",40,"#6fd49a")}</g>
        <path d="M72 46 Q78 24 90 36 Q98 18 108 34 Q118 20 124 40 Q134 32 134 52" fill="#ffd43b" ${r} stroke-width="4"/>
        <path d="M56 84 C56 50 78 34 100 34 C122 34 144 50 144 84 C144 110 124 124 100 124 C76 124 56 110 56 84 Z" fill="url(#g-moray)" ${r}/>
        ${$(76,52,13,7,-30)}
        <circle cx="130" cy="96" r="4.5" fill="#3fa96e"/><circle cx="70" cy="100" r="4" fill="#3fa96e"/><circle cx="136" cy="74" r="3" fill="#3fa96e"/>
      </g>
      ${d(82,118,72)}
      ${o([82,118,72],[100,98],[66,134,96])}
      ${n([[40,56],[160,50]])}
    </g>`,F=`<g class="fall">
      <ellipse cx="100" cy="186" rx="62" ry="7" fill="#0003"/>
      <g class="fb">
        ${[64,82,96,104,118,136].map((l,e)=>{const t=e<3?-1:1,s=[26,14,4,4,14,26][e];return f(`M${l} 118 Q${l+t*s*.5} 150 ${l+t*s} 168 q${t*6} 12 ${t*16} 4`,14,"#a9b9dd")}).join("")}
        <path d="M64 52 C40 30 18 40 26 62 C32 80 48 88 56 86 Z M136 52 C160 30 182 40 174 62 C168 80 152 88 144 86 Z" fill="url(#g-squid)" ${r} stroke-width="4"/>
        <path d="M100 22 C128 22 150 56 150 96 C150 122 128 134 100 134 C72 134 50 122 50 96 C50 56 72 22 100 22 Z" fill="url(#g-squid)" ${r}/>
        ${$(80,52,12,7,-30)}
        <circle cx="104" cy="42" r="4" fill="#dbe5fa"/><circle cx="118" cy="54" r="3" fill="#dbe5fa"/><circle cx="94" cy="56" r="2.5" fill="#dbe5fa"/>
      </g>
      ${d(80,120,96)}
      ${o([80,120,96],[100,118],[64,136,114])}
      <g class="xg storm"><g class="drops">${[134,146,158].map((l,e)=>`<path class="drop" style="--i:${e}" d="M${l} 32 q-4 7 0 9 q4 -2 0 -9 Z" fill="#7fc8ff" stroke="${i}" stroke-width="2"/>`).join("")}</g>
        <path d="M128 28 C118 28 118 14 128 14 C128 4 142 0 148 8 C152 0 168 2 168 14 C178 14 178 28 168 28 Z" fill="#8a93b8" ${r} stroke-width="4"/>
        <path d="M138 16 L146 19 M158 16 L150 19" stroke="${i}" stroke-width="3" stroke-linecap="round"/></g>
      <g class="xh">${["#ff6b6b","#ffd43b","#69db7c","#4dabf7"].map((l,e)=>`<path d="M${120+e*5} 34 A${30-e*5} ${30-e*5} 0 0 1 ${180-e*5} 34" fill="none" stroke="${l}" stroke-width="5.5"/>`).join("")}
        <path d="M112 36 a7 7 0 0 1 12 -4 a6 6 0 0 1 8 6 Z M168 36 a7 7 0 0 1 12 -4 a6 6 0 0 1 8 6 Z" fill="#fff" ${r} stroke-width="3"/></g>
    </g>`,Q=(l,e)=>[-48,-24,0,24,48].map(t=>`<path d="M${100+t*.4} ${l} Q${100+t*1.1} ${(l+e)/2} ${100+t*1.3} ${e}" fill="none" stroke="${i}" stroke-width="3" opacity=".22" stroke-linecap="round"/>`).join(""),H=`<g class="fall">
      <ellipse cx="100" cy="188" rx="78" ry="7" fill="#0003"/>
      <g class="fb">
        <g class="xh"><path d="M34 102 C26 46 66 14 100 14 C134 14 174 46 166 102 Z" fill="url(#g-clam)" ${r}/>
          <path d="M48 100 C44 58 72 32 100 32 C128 32 156 58 152 100 Z" fill="#ffd6e4"/>${Q(30,98)}
          <ellipse cx="100" cy="104" rx="66" ry="12" fill="#ff9fbf" ${r} stroke-width="4"/>
          <circle cx="100" cy="90" r="17" fill="url(#g-pearl)" ${r} stroke-width="4"/><circle cx="94" cy="84" r="5" fill="#fff"/>
          <path class="glint" d="M124 66 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 Z" fill="#fff8c4" stroke="${i}" stroke-width="2"/></g>
        <path d="M24 104 C24 160 60 184 100 184 C140 184 176 160 176 104 Z" fill="url(#g-clam)" ${r}/>
        ${Q(108,178)}
        ${$(52,124,11,6,-40)}
        <g class="xg lid"><path d="M24 106 C22 66 60 44 100 44 C140 44 178 66 176 106 Z" fill="url(#g-clam)" ${r}/>${Q(50,102)}
          <path d="M30 104 ${[...Array(14)].map((l,e)=>`Q${36+e*10} ${e%2?110:98} ${40+e*10} 104`).join(" ")}" fill="none" stroke="${i}" stroke-width="3.5" stroke-linecap="round"/>
          ${$(66,66,14,6,-20)}</g>
      </g>
      ${d(78,122,132)}
      ${o([78,122,132],[100,156],[58,142,152])}
      ${n([[30,66],[168,60]])}
    </g>`,p=(l,e,t,s=1)=>`<path d="M0 0 C6 -16 26 -18 32 -4 C24 -6 20 2 30 8 C16 16 4 12 0 0 Z" transform="translate(${l} ${e}) rotate(${t}) scale(${s})" fill="#8fdc6a" ${r} stroke-width="${(3.5/s).toFixed(1)}"/>`,T=`<g class="fall"><g transform="translate(-15 -26) scale(1.14)">
      <ellipse cx="102" cy="188" rx="56" ry="7" fill="#0003"/>
      <g class="fb">
        ${p(72,104,196,.9)}${p(130,58,-20)}${p(134,106,10)}${p(132,132,40,.9)}${p(120,172,20,.8)}${p(70,128,160,.8)}
        ${f("M116 146 C142 160 140 186 116 186 C98 186 98 166 112 166",26,"#ffc34d")}
        <path d="M128 92 l12 -4 l-4 11 l12 -2 l-6 11 l12 1 l-9 9 l11 4 l-11 6" fill="#ff9f43" ${r} stroke-width="3.5" stroke-linejoin="round"/>
        <ellipse cx="104" cy="124" rx="33" ry="35" fill="url(#g-dragon)" ${r}/>
        <path d="M84 110 Q104 116 124 110 M82 126 Q104 132 126 126 M86 142 Q104 148 122 142" fill="none" stroke="#fff3a8" stroke-width="4" stroke-linecap="round"/>
        ${p(90,28,-112)}${p(110,26,-68)}
        ${f("M68 72 L48 68",18,"#ffc34d")}<ellipse cx="45" cy="67" rx="6" ry="9" fill="#ffb347" ${r} stroke-width="4"/>
        <circle cx="100" cy="62" r="38" fill="url(#g-dragon)" ${r}/>
        ${$(82,40,12,6,-30)}
        <path d="M72 40 L50 -2 L86 26 Z M124 34 L142 -6 L134 40 Z" fill="#ff9f43" ${r} stroke-width="3.5" stroke-linejoin="round"/>
      </g>
      ${d(86,118,58,12)}
      ${o([86,118,58],[102,82],[72,132,78])}
      ${n([[36,50],[26,34]])}
      <g class="xh notes">${[[30,44],[166,30],[160,92]].map(([l,e],t)=>`<g style="--i:${t}"><path d="M${l} ${e} v-16 l10 -3 v14" fill="none" stroke="${i}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="${l-3}" cy="${e}" rx="5" ry="4" fill="#ff7aa8" stroke="${i}" stroke-width="2.5"/><ellipse cx="${l+7}" cy="${e-3}" rx="5" ry="4" fill="#ff7aa8" stroke="${i}" stroke-width="2.5"/></g>`).join("")}</g>
    </g></g>`,y=`<path d="${h}" fill="url(#g-lobster)" ${r}/><path d="M14 -6 Q24 -13 34 -10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>`,G=[-1,1].map(l=>[0,1,2].map(e=>f(`M${100+l*34} ${126+e*12} q${l*18} 2 ${l*24} ${14+e*2}`,11,"#ff9f80")).join("")).join(""),R=`<g class="fall">
      <ellipse cx="100" cy="190" rx="60" ry="7" fill="#0003"/>
      <g class="fb">
        ${f("M88 66 C80 40 60 22 40 12",9,"#ff9f80")}${f("M112 66 C120 40 140 22 160 12",9,"#ff9f80")}
        ${G}
        <path d="M70 172 Q100 198 130 172 L118 158 H82 Z" fill="url(#g-lobster)" ${r} stroke-width="4.5"/>
        <path d="M100 160 V186 M86 162 L80 180 M114 162 L120 180" stroke="${i}" stroke-width="3" opacity=".35" stroke-linecap="round"/>
        <g class="xg">${f("M64 116 Q38 120 36 144",13,"#ff9f80")}${f("M136 116 Q162 120 164 144",13,"#ff9f80")}
          <g transform="translate(36 146) rotate(112)">${y}</g><g transform="translate(164 146) rotate(68) scale(1 -1)">${y}</g></g>
        <g class="xh"><g class="clap l">${f("M64 104 Q38 96 36 66",13,"#ff9f80")}<g transform="translate(36 66) rotate(-104)">${y}</g></g>
          <g class="clap r">${f("M136 104 Q162 96 164 66",13,"#ff9f80")}<g transform="translate(164 66) rotate(-76) scale(1 -1)">${y}</g></g></g>
        <path d="M100 58 C132 58 144 84 144 112 C144 146 126 162 100 162 C74 162 56 146 56 112 C56 84 68 58 100 58 Z" fill="url(#g-lobster)" ${r}/>
        <path d="M66 136 Q100 148 134 136 M70 150 Q100 160 130 150" fill="none" stroke="${i}" stroke-width="3" opacity=".28" stroke-linecap="round"/>
        ${$(80,80,12,6,-30)}
        <g class="capt"><path d="M72 64 C74 40 126 40 128 64 Z" fill="#fff" ${r} stroke-width="4"/><path d="M68 64 H134 Q136 72 128 72 H74 Q66 72 68 64 Z" fill="#4dabf7" ${r} stroke-width="4"/>
          <path d="M92 52 l8 -6 l8 6 l-8 6 Z" fill="#ffd43b" stroke="${i}" stroke-width="2.5" stroke-linejoin="round"/></g>
      </g>
      ${d(84,116,94,12)}
      ${o([84,116,94],[100,122],[70,130,114])}
      ${n([[52,60],[150,54]])}
    </g>`,I=`<g class="fall">
      <ellipse cx="100" cy="188" rx="64" ry="7" fill="#0003"/>
      <g class="fb">
        <path d="M150 112 L190 80 Q180 112 190 144 Z" fill="#6f6aa8" ${r} stroke-width="4.5"/>
        <path d="M70 66 L78 44 L90 60 L100 40 L110 60 L122 44 L130 66 Z" fill="#6f6aa8" ${r} stroke-width="4"/>
        <circle cx="100" cy="114" r="60" fill="url(#g-angler)" ${r}/>
        <path d="M40 124 Q24 132 30 150 Q44 146 50 134 Z M160 124 Q176 132 170 150 Q156 146 150 134 Z" fill="#8a84c4" ${r} stroke-width="4"/>
        ${$(74,80,14,7,-32)}
        <circle cx="128" cy="84" r="4" fill="#b3aee0"/><circle cx="140" cy="100" r="3" fill="#b3aee0"/><circle cx="62" cy="146" r="4" fill="#b3aee0"/>
        <path d="M100 56 C100 26 118 10 140 14" fill="none" stroke="${i}" stroke-width="8" stroke-linecap="round"/><path d="M100 56 C100 26 118 10 140 14" fill="none" stroke="#8a84c4" stroke-width="3" stroke-linecap="round"/>
        <g class="xg"><circle cx="144" cy="18" r="10" fill="#c9c393" ${r} stroke-width="3.5"/><circle cx="141" cy="15" r="3" fill="#eee9c4"/></g>
        <g class="xh lure"><circle cx="144" cy="18" r="26" fill="#fff6a8" opacity=".45"/>
          ${x(8,144,18,l=>`<path d="M${a(144,18,l,19)} L${a(144,18,l,28)}" stroke="#ffe066" stroke-width="4" stroke-linecap="round"/>`)}
          <circle cx="144" cy="18" r="12" fill="#ffe066" ${r} stroke-width="3.5"/><circle cx="140" cy="14" r="4" fill="#fff"/></g>
      </g>
      ${d(78,122,104,13)}
      ${o([78,122,104],[100,136],[62,138,126])}
      <g class="xg">${[90,110].map(l=>`<path d="M${l-4} 150 L${l} 142 L${l+4} 150 Z" fill="#fff" stroke="${i}" stroke-width="2.5" stroke-linejoin="round"/>`).join("")}</g>
      ${n([[40,60],[164,60]])}
    </g>`,O=[70,86,102,118,134].map(l=>{const e=44*Math.sqrt(1-((l-100)/58)**2)-5;return`<path d="M${l} ${(112-e).toFixed(1)} Q${l+6} 112 ${l} ${(112+e).toFixed(1)}" fill="none" stroke="#fff3ec" stroke-width="7" stroke-linecap="round"/>`}).join(""),L=[...Array(9)].map((l,e)=>Math.PI*(1.08+e*.105)),D=`<g class="fall">
      <ellipse cx="100" cy="186" rx="60" ry="7" fill="#0003"/>
      <g class="fb">
        <g class="xg">${L.map(l=>f(`M${a(100,112,l,40)} L${a(100,112,l,84)}`,14,"#fff3ec")).join("")}
          ${[2.3,2.6,.55,.85].map(l=>f(`M${a(100,112,l,40)} L${a(100,112,l,70)}`,13,"#ff8a70")).join("")}</g>
        <g class="xh">${L.map((l,e)=>`<path d="M${a(100,112,l-.06,40)} Q${a(100,112,l-.16,86)} ${a(100,112,l,86)} Q${a(100,112,l+.16,86)} ${a(100,112,l+.06,40)} Z" fill="${C[e%8]}" ${r} stroke-width="3.5"/>`).join("")}
          ${[2.3,2.6,.55,.85].map((l,e)=>`<path d="M${a(100,112,l-.07,40)} Q${a(100,112,l-.18,74)} ${a(100,112,l,74)} Q${a(100,112,l+.18,74)} ${a(100,112,l+.07,40)} Z" fill="${C[(e+3)%8]}" ${r} stroke-width="3.5"/>`).join("")}</g>
        <path d="M152 112 L186 90 Q178 112 186 134 Z" fill="#ff9a7a" ${r} stroke-width="4.5"/>
        <ellipse cx="100" cy="112" rx="58" ry="44" fill="url(#g-lion)" ${r}/>
        ${O}
        <ellipse cx="100" cy="112" rx="58" ry="44" fill="none" ${r}/>
        ${$(76,86,13,6,-25)}
      </g>
      ${d(82,118,104,12)}
      ${o([82,118,104],[100,128],[66,134,122])}
      ${n([[40,50],[160,46]])}
    </g>`,K=`<g class="fall">
      <ellipse cx="100" cy="188" rx="76" ry="7" fill="#0003"/>
      <g class="fb">
        ${f("M100 140 C104 164 124 178 150 184",9,"#6f9fd6")}
        <g class="xg"><path d="M100 76 C64 74 26 108 6 152 C40 140 72 138 100 146 C128 138 160 140 194 152 C174 108 136 74 100 76 Z" fill="url(#g-manta)" ${r}/></g>
        <g class="xh wings"><path d="M100 84 C64 74 32 44 4 40 C16 84 60 132 100 142 C140 132 184 84 196 40 C168 44 136 74 100 84 Z" fill="url(#g-manta)" ${r}/>
          <path d="M30 60 Q50 80 64 104 M170 60 Q150 80 136 104" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".5"/></g>
        <path d="M78 80 C70 64 74 54 84 56 M122 80 C130 64 126 54 116 56" fill="none" stroke="${i}" stroke-width="10" stroke-linecap="round"/><path d="M78 80 C70 64 74 54 84 56 M122 80 C130 64 126 54 116 56" fill="none" stroke="#8fb8e8" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="100" cy="110" rx="42" ry="38" fill="url(#g-manta)" ${r}/>
        ${$(82,88,12,6,-25)}
        <circle cx="124" cy="92" r="3.5" fill="#cfe2fb"/><circle cx="134" cy="106" r="2.5" fill="#cfe2fb"/>
      </g>
      ${d(84,116,104,12)}
      ${o([84,116,104],[100,126],[70,130,122])}
      ${n([[36,92],[164,92]])}
    </g>`,u=`<path d="${h}" fill="url(#g-hermit)" ${r}/><path d="M14 -6 Q24 -13 34 -10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>`,W=`<g class="fall">
      <ellipse cx="100" cy="188" rx="76" ry="7" fill="#0003"/>
      <g class="fb">
        <path d="M128 26 C170 26 192 62 188 100 C184 140 156 160 124 158 C100 156 92 134 96 116 C80 96 92 26 128 26 Z" fill="url(#g-shell)" ${r}/>
        <path d="M150 104 m0 0 a8 8 0 1 1 -11 -10 a18 18 0 1 1 28 21 a30 30 0 1 1 -45 -33" fill="none" stroke="${i}" stroke-width="4" stroke-linecap="round" opacity=".45"/>
        ${$(140,46,13,6,-25)}<circle cx="176" cy="70" r="4" fill="#fff6e0"/><circle cx="172" cy="130" r="3" fill="#fff6e0"/>
        ${[0,1,2].map(l=>f(`M${46+l*22} 150 q${-6+l*6} 12 ${-12+l*12} 26`,11,"#ffb3a3")).join("")}
        ${f("M60 84 L52 60",9,"#ffb3a3")}${f("M90 84 L98 60",9,"#ffb3a3")}
        <circle cx="50" cy="58" r="6" fill="#ffb3a3" ${r} stroke-width="3"/><circle cx="100" cy="58" r="6" fill="#ffb3a3" ${r} stroke-width="3"/>
        <ellipse cx="76" cy="122" rx="50" ry="42" fill="url(#g-hermit)" ${r}/>
        ${$(56,100,11,6,-28)}
        <g class="xg">${f("M30 136 Q14 144 14 162",12,"#ffb3a3")}<g transform="translate(14 164) rotate(110)">${u}</g>
          ${f("M122 136 Q138 144 138 162",12,"#ffb3a3")}<g transform="translate(138 164) rotate(70) scale(1 -1)">${u}</g></g>
        <g class="xh"><g class="clap l">${f("M30 120 Q12 110 14 84",12,"#ffb3a3")}<g transform="translate(14 84) rotate(-104)">${u}</g></g>
          <g class="clap r">${f("M122 120 Q140 110 138 84",12,"#ffb3a3")}<g transform="translate(138 84) rotate(-76) scale(1 -1)">${u}</g></g></g>
      </g>
      ${d(60,92,112,12)}
      ${o([60,92,112],[76,138],[46,106,132])}
      ${n([[30,50],[122,40]])}
    </g>`,_=`<g class="fall">
      <ellipse cx="100" cy="190" rx="84" ry="7" fill="#0003"/>
      <g class="fb">
        <g class="xg">${[40,62,84,116,138,160].map((l,e)=>{const t=e<3?-1:1,s=[30,18,6,6,18,30][e];return f(`M${l} 140 Q${l+t*s*.4} 166 ${l+t*s*.8} 178 q${t*10} 10 ${t*20} -2`,17,"#9fdcc2")}).join("")}</g>
        <g class="xh">${[40,62,84,116,138,160].map((l,e)=>{const t=e<3?-1:1;return f(`M${l} 140 Q${l+t*26} 158 ${l+t*30} 138 q${t*2} -14 ${-t*10} -12`,17,"#9fdcc2")}).join("")}</g>
        <path d="M100 18 C156 18 184 60 182 104 C180 140 150 154 100 154 C50 154 20 140 18 104 C16 60 44 18 100 18 Z" fill="url(#g-kraken)" ${r}/>
        ${$(68,44,18,9,-30)}
        <circle cx="136" cy="40" r="6" fill="#bdeedb"/><circle cx="154" cy="60" r="4" fill="#bdeedb"/><circle cx="46" cy="118" r="5" fill="#bdeedb"/><circle cx="156" cy="122" r="4" fill="#bdeedb"/>
      </g>
      ${d(78,122,86,15)}
      ${o([78,122,86],[100,116],[60,140,108])}
      <path class="tooth" d="M104 120 L104 132 Q110 136 114 130 L114 118 Z" fill="#fff" stroke="${i}" stroke-width="3" stroke-linejoin="round"/>
      ${n([[34,36],[166,30]])}
      <g class="xh notes">${[[26,50],[174,44],[168,110]].map(([l,e],t)=>`<g style="--i:${t}"><path d="M${l} ${e+6} C${l-12} ${e-4} ${l-6} ${e-14} ${l} ${e-6} C${l+6} ${e-14} ${l+12} ${e-4} ${l} ${e+6} Z" fill="#ff7aa8" stroke="${i}" stroke-width="2.5"/></g>`).join("")}</g>
    </g>`;return{urchin:{name:"Sulky Sea Urchin",stage:1,at:"mid",need:12,hi:"Sulky Sea Urchin is grumpy! Pop bubbles to cheer her up!",svg:q,silly:{word:"Splash!",c:"#bff3ff",kind:"wave"}},crab:{name:"Grumpy Crab King",stage:1,at:"boss",need:18,hi:"Grumpy Crab King is grumpy! Pop bubbles to cheer him up!",svg:A,silly:{word:"Royal splash!",c:"#ffd9cf",kind:"wave"}},moray:{name:"Moody Moray",stage:2,at:"mid",need:12,hi:"Moody Moray is grumpy! Pop bubbles to cheer him up!",svg:B,silly:{word:"Wiggle wave!",c:"#c4f5d6",kind:"wiggle"}},squid:{name:"Storm Squid",stage:2,at:"boss",need:18,hi:"Storm Squid is grumpy! Pop bubbles to cheer her up!",svg:F,silly:{word:"Drizzle!",c:"#cfe0ff",kind:"rain"}},clam:{name:"Cranky Clam",stage:3,at:"mid",need:12,hi:"Cranky Clam is grumpy! Pop bubbles to cheer him up!",svg:H,silly:{word:"Snap splash!",c:"#ffe0ec",kind:"pearl"}},dragon:{name:"Rumbly Sea Dragon",stage:3,at:"boss",need:18,hi:"Rumbly Sea Dragon is grumpy! Pop bubbles to cheer her up!",svg:T,silly:{word:"Bubble huff!",c:"#fff3c4",kind:"huff"}},lobster:{name:"Bossy Lobster",stage:4,at:"mid",need:5,hi:"Bossy Lobster is grumpy! Type words to cheer him up!",svg:R,silly:{word:"Pinchy splash!",c:"#ffd6c9",kind:"wave"}},angler:{name:"Glum Anglerfish",stage:4,at:"boss",need:7,hi:"Glum Anglerfish is grumpy! Type words to cheer her up!",svg:I,silly:{word:"Blink blink!",c:"#fff3a8",kind:"glow"}},lion:{name:"Prickly Lionfish",stage:5,at:"mid",need:5,hi:"Prickly Lionfish is grumpy! Type words to cheer him up!",svg:D,silly:{word:"Prickle puff!",c:"#ffe0d4",kind:"huff"}},manta:{name:"Mopey Manta Ray",stage:5,at:"boss",need:7,hi:"Mopey Manta Ray is grumpy! Type words to cheer her up!",svg:K,silly:{word:"Big flap!",c:"#cfe2fb",kind:"wiggle"}},hermit:{name:"Huffy Hermit Crab",stage:6,at:"mid",need:2,cap:24,hi:"Huffy Hermit Crab is grumpy! Type sentences to cheer him up!",svg:W,silly:{word:"Shell shake!",c:"#ffe3c4",kind:"pearl"}},kraken:{name:"Old Grumbletooth",stage:6,at:"boss",need:3,cap:27,hi:"Old Grumbletooth is grumpy! Type sentences to cheer him up!",svg:_,silly:{word:"Tentacle tickle!",c:"#c8f2e0",kind:"wiggle"}}}})();
