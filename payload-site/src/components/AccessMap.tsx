import React from 'react'

export function AccessMap() {
  return (
    <figure className="access-map">
      <svg aria-labelledby="access-map-title access-map-desc" role="img" viewBox="0 0 760 430">
        <title id="access-map-title">Plan de situation de Charousse</title>
        <desc id="access-map-desc">
          Le Rhône et l’autoroute A7 passent à l’ouest par Valence, Loriol-sur-Drôme et Montélimar.
          La Drôme rejoint le Rhône près de Loriol puis remonte vers Crest, Aouste-sur-Sye, Saillans
          et Die. Charousse se trouve au sud de la route reliant Combovin à Gigors, au nord-est de
          Crest et au-dessus de Cobonne. Une route secondaire relie également Chabeuil à Gigors en
          passant par Combovin, tandis qu’une autre relie directement Valence à Chabeuil.
        </desc>
        <defs>
          <clipPath id="access-map-clip">
            <rect height="430" width="760" />
          </clipPath>
        </defs>
        {/* Fleuves et routes s arretent net au bord du plan. */}
        <g clipPath="url(#access-map-clip)">
          <path
            className="access-map__river"
            d="M90-10C70 26 105 48 91 85C81 111 58 123 67 150C77 176 51 194 38 222C24 250 26 276 38 297C43 316 26 350 16 382C9 402 3 423-5 440"
          />
          <path
            className="access-map__river access-map__river--drome"
            d="M38 297C95 291 144 294 195 304C226 310 256 318 282 318C374 332 460 365 548 377C606 385 653 366 684 334C701 316 708 287 710 262"
          />
          <path
            className="access-map__motorway access-map__motorway--outline"
            d="M108-10C111 42 117 74 104 109C93 142 91 174 80 208C69 245 59 267 58 286C55 331 64 385 70 440"
          />
          <path
            className="access-map__motorway"
            d="M108-10C111 42 117 74 104 109C93 142 91 174 80 208C69 245 59 267 58 286C55 331 64 385 70 440"
          />
          <path
            className="access-map__road access-map__road--major"
            d="M110 55C109 101 99 124 113 149C126 170 147 181 157 207C172 247 199 282 236 296C253 302 269 304 282 305"
          />
          <path
            className="access-map__road"
            d="M110 55C162 56 203 68 242 86C274 101 296 117 322 128"
          />
          <path
            className="access-map__road access-map__road--major"
            d="M58 286C98 277 120 280 143 292C177 310 211 320 246 314C260 311 271 307 282 305C310 305 332 312 347 315C410 323 472 346 545 347C586 349 616 353 636 335C654 319 650 285 661 266C675 253 696 257 710 262"
          />
          <path
            className="access-map__road"
            d="M334-10C328 34 336 59 324 90C315 114 325 142 319 172C311 205 306 241 296 270C291 286 286 297 282 305"
          />
          <path
            className="access-map__road"
            d="M322 128C340 133 350 145 370 155C385 163 402 157 415 160C422 162 427 164 430 165"
          />
          <path
            className="access-map__road"
            d="M282 305C287 338 286 360 292 387L345 407C367 416 378 428 390 440"
          />
          <path
            className="access-map__road"
            d="M347 315C360 300 362 286 359 274C357 262 361 252 367 245C377 235 382 216 394 208C398 205 402 208 402 214C402 222 397 227 401 231C405 235 415 234 418 229C422 223 418 214 419 205C420 190 426 174 430 165"
          />
          <path
            className="access-map__road"
            d="M430 165C434 153 439 147 447 141C457 132 456 118 462 105C469 92 481 90 488 76C497 57 499 40 508 27C516 16 519 5 523-10"
          />
          <path
            className="access-map__road"
            d="M710 262C700 222 702 191 716 151C729 113 731 78 741 52C747 35 750 16 752-6"
          />
          <path
            className="access-map__road"
            d="M710 262C726 286 724 312 718 338C713 361 724 378 737 395C748 409 752 425 757 440"
          />
          <g className="access-map__motorway-badge" transform="translate(71 194)">
            <rect height="24" rx="2" width="31" x="-15.5" y="-12" />
            <text textAnchor="middle" y="5">
              A7
            </text>
          </g>
          <circle className="access-map__city" cx="110" cy="55" r="7" />
          <circle className="access-map__city" cx="58" cy="286" r="5" />
          <circle className="access-map__city" cx="322" cy="128" r="5" />
          <circle className="access-map__city" cx="370" cy="155" r="5" />
          <circle className="access-map__city" cx="282" cy="305" r="7" />
          <circle className="access-map__city" cx="347" cy="315" r="6" />
          <circle className="access-map__city" cx="367" cy="245" r="5" />
          <circle className="access-map__city" cx="430" cy="165" r="5" />
          <circle className="access-map__city" cx="545" cy="347" r="5" />
          <circle className="access-map__city" cx="710" cy="262" r="7" />
          <path
            className="access-map__pin"
            d="M397 166a18 18 0 0 0-18 18c0 13 18 31 18 31s18-18 18-31a18 18 0 0 0-18-18Z"
          />
          <circle className="access-map__pin-dot" cx="397" cy="184" r="5" />
          <text className="access-map__label access-map__label--large" x="72" y="40">
            Valence
          </text>
          <text className="access-map__label" x="12" y="274">
            Loriol-sur-Drôme
          </text>
          <text className="access-map__label" x="25" y="418">
            Montélimar
          </text>
          <text className="access-map__label" x="332" y="120">
            Chabeuil
          </text>
          <text className="access-map__label" x="326" y="181">
            Combovin
          </text>
          <text className="access-map__label access-map__label--large" x="244" y="293">
            Crest
          </text>
          <text className="access-map__label" x="317" y="339">
            Aouste-sur-Sye
          </text>
          <text className="access-map__label" x="315" y="237">
            Cobonne
          </text>
          <text className="access-map__label" x="442" y="159">
            <tspan x="442">Gigors-</tspan>
            <tspan dy="16" x="442">
              et-Lozeron
            </tspan>
          </text>
          <text className="access-map__label" x="515" y="335">
            Saillans
          </text>
          <text className="access-map__label access-map__label--large" x="690" y="248">
            Die
          </text>
          <text className="access-map__destination" x="430" y="212">
            <tspan x="430">Maison d’accueil</tspan>
            <tspan dy="18" x="430">
              de Charousse
            </tspan>
          </text>
          <text className="access-map__river-label" transform="rotate(-76 57 166)" x="57" y="166">
            Rhône
          </text>
          <text className="access-map__river-label" x="584" y="389">
            Drôme
          </text>
        </g>
      </svg>
      <figcaption>
        Situation indicative · suivez ensuite les indications détaillées ci-dessous.
      </figcaption>
    </figure>
  )
}
