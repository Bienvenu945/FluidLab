import type { SVGProps } from 'react';

/**
 * Lightweight topographic contour artwork for the FLUIDLAB dashboard.
 * SVG-only by design: no WebGL context, runtime dependency or continuous canvas loop.
 */
export function TopographyBackground() {
  const paths = [
    'M-80 90 C 40 8 125 28 185 100 S 310 195 420 112 560 8 665 72 820 176 1040 54',
    'M-95 124 C 35 44 122 62 165 132 S 300 226 410 146 560 42 660 105 820 210 1045 88',
    'M-105 158 C 24 80 112 96 145 165 S 290 258 400 180 560 76 650 138 820 244 1055 122',
    'M-115 192 C 10 116 100 130 126 198 S 280 290 390 214 555 110 640 172 820 278 1065 156',
    'M-120 226 C 0 152 90 164 108 232 S 270 322 380 248 550 144 630 206 820 312 1075 190',
    'M-125 260 C -10 188 80 198 92 266 S 260 354 370 282 545 178 620 240 820 346 1085 224',
    'M-130 294 C -20 224 70 232 76 300 S 250 386 360 316 540 212 610 274 820 380 1095 258',
    'M-135 328 C -30 260 60 266 60 334 S 240 418 350 350 535 246 600 308 820 414 1105 292',
    'M-140 362 C -40 296 50 300 44 368 S 230 450 340 384 530 280 590 342 820 448 1115 326',
    'M-145 396 C -50 332 40 334 28 402 S 220 482 330 418 525 314 580 376 820 482 1125 360',
    'M-150 430 C -60 368 30 368 12 436 S 210 514 320 452 520 348 570 410 820 516 1135 394',
    'M-155 464 C -70 404 20 402 -4 470 S 200 546 310 486 515 382 560 444 820 550 1145 428',
    'M-160 498 C -80 440 10 436 -20 504 S 190 578 300 520 510 416 550 478 820 584 1155 462',
    'M-165 532 C -90 476 0 470 -36 538 S 180 610 290 554 505 450 540 512 820 618 1165 496',
  ];

  return (
    <div className="fluidlab-topography" aria-hidden="true">
      <svg viewBox="0 0 960 560" preserveAspectRatio="xMidYMid slice" role="presentation">
        <g className="fluidlab-topography__art" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round">
          {paths.map((d, index) => (
            <path key={index} d={d} opacity={0.42 + (index % 4) * 0.1} />
          ))}
          <path d="M560 -30 C690 30 705 130 640 188 S540 280 610 340 770 420 760 590" strokeWidth="2" opacity=".7" />
          <path d="M590 -30 C720 30 735 130 670 188 S570 280 640 340 800 420 790 590" strokeWidth="1.5" opacity=".52" />
          <path d="M620 -30 C750 30 765 130 700 188 S600 280 670 340 830 420 820 590" strokeWidth="1.2" opacity=".38" />
        </g>
      </svg>
    </div>
  );
}
