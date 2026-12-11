const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3f3f83"/>
      <stop offset=".42" stop-color="#7967b4"/>
      <stop offset=".72" stop-color="#c28cc4"/>
      <stop offset="1" stop-color="#f7b9b0"/>
    </linearGradient>
    <radialGradient id="halo" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#ffe6ae" stop-opacity=".65"/>
      <stop offset=".55" stop-color="#ffd5d0" stop-opacity=".2"/>
      <stop offset="1" stop-color="#ffd5d0" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="moon" x1="260" y1="260" x2="740" y2="730" gradientUnits="userSpaceOnUse">
      <stop stop-color="#fff3c9"/>
      <stop offset=".55" stop-color="#ffe0a0"/>
      <stop offset="1" stop-color="#f7c485"/>
    </linearGradient>
    <linearGradient id="castle" x1="690" y1="320" x2="820" y2="640" gradientUnits="userSpaceOnUse">
      <stop stop-color="#d7c9ff"/>
      <stop offset="1" stop-color="#a89ce2"/>
    </linearGradient>
    <linearGradient id="cloudBack" x1="80" y1="550" x2="300" y2="700" gradientUnits="userSpaceOnUse">
      <stop stop-color="#e8d9ff" stop-opacity=".8"/>
      <stop offset="1" stop-color="#f6d8e5" stop-opacity=".2"/>
    </linearGradient>
    <linearGradient id="cloudFront" x1="0" y1="680" x2="0" y2="900" gradientUnits="userSpaceOnUse">
      <stop stop-color="#fff2e8"/>
      <stop offset="1" stop-color="#ffd9de"/>
    </linearGradient>
    <linearGradient id="bunny" x1="350" y1="470" x2="560" y2="740" gradientUnits="userSpaceOnUse">
      <stop stop-color="#fffaf3"/>
      <stop offset="1" stop-color="#ffe9de"/>
    </linearGradient>
    <linearGradient id="scarf" x1="0" y1="0" x2="1" y2="0">
      <stop stop-color="#ff8fbe"/>
      <stop offset="1" stop-color="#ffc09e"/>
    </linearGradient>
    <linearGradient id="rainbow" x1="120" y1="460" x2="500" y2="650" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ffb7d4" stop-opacity=".55"/>
      <stop offset=".4" stop-color="#ffe7a2" stop-opacity=".4"/>
      <stop offset=".7" stop-color="#9be7cf" stop-opacity=".34"/>
      <stop offset="1" stop-color="#97caff" stop-opacity=".2"/>
    </linearGradient>
    <filter id="softGlow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="18" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="blur8"><feGaussianBlur stdDeviation="8"/></filter>
    <filter id="blur18"><feGaussianBlur stdDeviation="18"/></filter>
    <mask id="moonCut">
      <rect width="900" height="900" fill="white"/>
      <circle cx="452" cy="353" r="282" fill="black"/>
    </mask>
  </defs>

  <rect width="900" height="900" fill="url(#sky)"/>
  <circle cx="610" cy="345" r="430" fill="url(#halo)"/>

  <g opacity=".9">
    <path d="M-40 260C160 180 260 300 430 240S720 100 950 210" fill="none" stroke="#ffdcf0" stroke-width="52" opacity=".06" filter="url(#blur18)"/>
    <path d="M-20 340C180 270 360 350 520 290S770 170 930 320" fill="none" stroke="#baf6e8" stroke-width="30" opacity=".06" filter="url(#blur18)"/>
  </g>

  <g fill="#fff3d0">
    <circle cx="96" cy="135" r="3"/>
    <circle cx="168" cy="96" r="4.5"/>
    <circle cx="250" cy="168" r="2.6"/>
    <circle cx="318" cy="72" r="3.4"/>
    <circle cx="383" cy="140" r="2"/>
    <circle cx="473" cy="86" r="3"/>
    <circle cx="638" cy="102" r="2.5"/>
    <circle cx="718" cy="168" r="4"/>
    <circle cx="826" cy="92" r="3"/>
    <circle cx="854" cy="250" r="2"/>
    <circle cx="116" cy="292" r="2.2"/>
    <circle cx="330" cy="242" r="2.8"/>
  </g>
  <g fill="#fff4c8" opacity=".9">
    <path d="m135 210 5 15 16-1.5-12.5 9.5 4.6 15.5-13.1-10-13 10 4.5-15.5L114 223.5l16 1.5 5-15Z"/>
    <path d="m770 105 3.4 10.2 10.8-1-8.6 6.5 3.1 10.4-8.7-6.7-8.7 6.7 3.1-10.4-8.6-6.5 10.8 1 3.4-10.2Z" opacity=".8"/>
    <path d="m818 294 2.8 8 8.4-.8-6.6 5 2.4 8.2-7-5.3-6.8 5.3 2.4-8.2-6.7-5 8.4.8 2.7-8Z" opacity=".7"/>
  </g>

  <g opacity=".75">
    <path d="M130 610c43-124 131-185 251-180" fill="none" stroke="url(#rainbow)" stroke-width="22" stroke-linecap="round"/>
    <path d="M154 616c41-92 112-139 202-139" fill="none" stroke="#ffd5e7" stroke-width="10" stroke-linecap="round" opacity=".32"/>
  </g>

  <g opacity=".8" filter="url(#blur8)">
    <ellipse cx="215" cy="442" rx="132" ry="44" fill="#dccbf4"/>
    <ellipse cx="160" cy="430" rx="76" ry="55" fill="#eddefa"/>
    <ellipse cx="280" cy="420" rx="70" ry="40" fill="#e8d6f3"/>
  </g>
  <g opacity=".7" filter="url(#blur8)">
    <ellipse cx="697" cy="470" rx="150" ry="45" fill="#d8bfe8"/>
    <ellipse cx="794" cy="452" rx="82" ry="48" fill="#f0d8ed"/>
  </g>

  <g opacity=".62">
    <path d="M758 538V430l46-68 44 68v110h-90Z" fill="url(#castle)"/>
    <path d="M802 344V296l36 52h-36Z" fill="#ffd1df"/>
    <path d="M722 520v-82l36-46 34 46v110h-70Z" fill="#c4b4f0"/>
    <path d="M752 382l28 41h-56l28-41Z" fill="#ffe3b2"/>
    <path d="M781 527h16v-45a8 8 0 0 0-16 0v45Z" fill="#8f80c9"/>
    <circle cx="804" cy="450" r="7" fill="#ffe8a1"/>
    <circle cx="746" cy="480" r="5" fill="#ffe8a1"/>
    <path d="M786 349v-58" stroke="#f3dfb0" stroke-width="2"/>
    <path d="m787 291 30 18-30 12v-30Z" fill="#ffa8c5"/>
  </g>

  <g opacity=".92">
    <circle cx="616" cy="382" r="270" fill="#ffe4ad" opacity=".13" filter="url(#blur18)"/>
    <circle cx="612" cy="515" r="292" fill="url(#moon)" mask="url(#moonCut)" filter="url(#softGlow)"/>
    <circle cx="722" cy="694" r="19" fill="#eac287" opacity=".55"/>
    <circle cx="792" cy="590" r="11" fill="#eac287" opacity=".42"/>
    <circle cx="571" cy="738" r="8" fill="#eac287" opacity=".4"/>
    <path d="M671 652c13 5 27 4 39-4" stroke="#d7a872" stroke-width="4" stroke-linecap="round" opacity=".45"/>
    <path d="M696 688c17 8 33 6 48-3" stroke="#d7a872" stroke-width="3.5" stroke-linecap="round" opacity=".3"/>
    <path d="M226 727c43-26 87-40 165-37" fill="none" stroke="#ffd7a4" stroke-width="5" stroke-linecap="round" opacity=".3"/>
  </g>

  <g filter="url(#softGlow)">
    <g transform="translate(622 200) rotate(14)">
      <path d="M0 0c8 20 22 34 44 43-22 8-36 22-44 43-9-21-22-35-44-43C-22 34-9 20 0 0Z" fill="#fff2b4"/>
      <circle cx="0" cy="43" r="5" fill="#fffbe8" opacity=".8"/>
    </g>
  </g>

  <g>
    <ellipse cx="452" cy="760" rx="160" ry="34" fill="#c58dae" opacity=".18" filter="url(#blur8)"/>
    <ellipse cx="455" cy="680" rx="132" ry="150" fill="url(#bunny)"/>
    <ellipse cx="452" cy="688" rx="89" ry="100" fill="#ffd4be" opacity=".34"/>
    <g>
      <path d="M395 539c-34-87-47-150-19-166 34-20 63 50 72 141 3 32-4 52-20 59-15 7-24-4-33-34Z" fill="#fff9f1"/>
      <path d="M408 535c-20-64-27-109-10-120 20-12 36 36 42 101 2 20-2 33-12 37-9 4-15-2-20-18Z" fill="#ffb9c8"/>
      <path d="M504 535c33-86 49-151 21-167-34-21-59 52-65 143-2 32 5 52 21 59 16 6 24-4 23-35Z" fill="#fff9f1"/>
      <path d="M492 531c19-65 27-110 10-121-20-12-34 38-39 103-2 20 3 33 13 37 9 3 14-4 16-19Z" fill="#ffb9c8"/>
    </g>
    <ellipse cx="452" cy="628" rx="122" ry="114" fill="url(#bunny)"/>
    <ellipse cx="450" cy="638" rx="85" ry="75" fill="#fffdf8" opacity=".7"/>
    <ellipse cx="376" cy="631" rx="15" ry="21" fill="#5a4260"/>
    <ellipse cx="528" cy="631" rx="15" ry="21" fill="#5a4260"/>
    <ellipse cx="379" cy="624" rx="5" ry="7" fill="#fff"/>
    <ellipse cx="531" cy="624" rx="5" ry="7" fill="#fff"/>
    <ellipse cx="346" cy="668" rx="27" ry="14" fill="#ffa8bb" opacity=".34"/>
    <ellipse cx="558" cy="668" rx="27" ry="14" fill="#ffa8bb" opacity=".34"/>
    <path d="M440 674c7 9 17 9 24 0" stroke="#bd8795" stroke-width="5" stroke-linecap="round" fill="none"/>
    <ellipse cx="452" cy="658" rx="11" ry="8" fill="#f49aac"/>
    <path d="M355 702c37 32 157 32 195 0l12 45c-58 35-171 35-225 0l18-45Z" fill="url(#scarf)"/>
    <path d="M538 746c18 13 26 38 18 61-18-9-31-26-36-48l18-13Z" fill="#ffb08e"/>
    <ellipse cx="384" cy="804" rx="56" ry="33" fill="#fff9f2" transform="rotate(-14 384 804)"/>
    <ellipse cx="518" cy="807" rx="56" ry="33" fill="#fff9f2" transform="rotate(14 518 807)"/>
    <ellipse cx="382" cy="810" rx="29" ry="17" fill="#ffd5d2" opacity=".55"/>
    <ellipse cx="520" cy="813" rx="29" ry="17" fill="#ffd5d2" opacity=".55"/>
    <g transform="rotate(-20 560 638)">
      <path d="M560 646v-132" stroke="#f0c37a" stroke-width="8" stroke-linecap="round"/>
      <path d="M560 512c8 19 20 31 40 38-20 8-32 20-40 39-8-19-20-31-40-39 20-7 32-19 40-38Z" fill="#ffe27c"/>
      <circle cx="560" cy="550" r="6" fill="#fff8d7"/>
    </g>
  </g>

  <g opacity=".92">
    <path d="M80 900c4-79 69-139 146-139 59 0 111 37 137 89 21-15 47-23 74-23 65 0 118 47 126 108H80Z" fill="url(#cloudBack)" filter="url(#blur8)"/>
    <path d="M410 900c9-76 78-134 160-134 66 0 123 43 145 102 23-12 50-18 77-18 53 0 98 30 118 75v-25H410Z" fill="#f2d4e9" opacity=".8" filter="url(#blur8)"/>
    <path d="M-40 900c26-73 95-123 174-123 50 0 97 22 129 58 29-22 66-36 106-36 78 0 144 49 161 117H-40Z" fill="url(#cloudFront)"/>
    <path d="M580 900c17-65 73-111 137-111 54 0 100 32 119 78 24-10 51-11 78-3 27 8 49 24 66 45v-9H580Z" fill="#ffe9df"/>
  </g>

  <g opacity=".75">
    <path d="M160 786c17-26 46-38 79-31 24 5 42 23 48 47-33 14-84 18-127 8v-24Z" fill="#b9e6c8"/>
    <circle cx="217" cy="739" r="20" fill="#c6f0d2"/>
    <circle cx="181" cy="754" r="13" fill="#d1f4da"/>
    <path d="M214 760c10-17 27-25 46-21 14 3 25 13 29 27-19 8-49 11-75 5v-11Z" fill="#a9ddc0"/>
    <path d="M130 850c11-27 38-43 68-38 22 4 40 19 47 40-34 12-75 14-115 8v-10Z" fill="#b3e2c7"/>
    <path d="M665 830c18-33 56-49 94-39 28 7 50 29 56 57-45 16-108 18-150 3v-21Z" fill="#b1e0c8" opacity=".7"/>
  </g>

  <g fill="#fff7cf">
    <path d="m315 320 4 12 12-.8-9.7 7.2 3.6 11.7-10.1-7.5-10 7.5 3.5-11.7-9.5-7.2 12 .8 4.2-12Z" opacity=".9"/>
    <path d="m685 296 2.8 8.2 8.5-.6-6.8 5 2.5 8.2-7-5.3-7 5.3 2.4-8.2-6.7-5 8.5.6 2.8-8.2Z" opacity=".7"/>
    <path d="m864 420 2.2 6.4 6.7-.5-5.4 4 2 6.5-5.5-4.2-5.5 4.2 2-6.5-5.4-4 6.7.5 2.2-6.4Z" opacity=".6"/>
  </g>

  <g opacity=".8">
    <path d="M565 772c14-6 27-6 41 0" fill="none" stroke="#fff4cd" stroke-width="4" stroke-linecap="round"/>
    <circle cx="583" cy="774" r="5" fill="#ffe7a5"/>
  </g>
</svg>
`

export const puzzleArtUrl = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`
