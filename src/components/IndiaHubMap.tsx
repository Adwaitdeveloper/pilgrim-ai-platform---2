export interface IndiaMapPin {
  id: string;
  label: string;
  sublabel?: string;
  mapX: number;
  mapY: number;
}

interface IndiaHubMapProps {
  pins: IndiaMapPin[];
  selectedId: string;
  onSelect: (id: string) => void;
  title?: string;
  customLivePin?: { label: string; mapX: number; mapY: number } | null;
}

/**
 * Zero-dependency interactive SVG India Map calibrated to our hub coordinates (viewBox 0 0 420 460).
 */
export function IndiaHubMap({
  pins,
  selectedId,
  onSelect,
  title,
  customLivePin,
}: IndiaHubMapProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#E2D9CE] bg-[#EFE8DF]/75 p-4">
      {title && (
        <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#5B6466]">
          <span>{title}</span>
          <span className="font-mono text-[11px] text-[#0A5462]">Click any city pin</span>
        </div>
      )}

      <svg
        viewBox="0 0 420 460"
        className="mx-auto h-auto max-h-[340px] w-full select-none"
        role="img"
        aria-label="Interactive India D2C & Climate Hub Map"
      >
        {/* Subtle graticule lines */}
        <g stroke="#E2D9CE" strokeWidth="0.75" strokeDasharray="3 4" opacity="0.8">
          <line x1="20" y1="120" x2="405" y2="120" />
          <line x1="20" y1="226" x2="405" y2="226" />
          <line x1="20" y1="330" x2="405" y2="330" />
          <line x1="120" y1="30" x2="120" y2="440" />
          <line x1="215" y1="30" x2="215" y2="440" />
          <line x1="310" y1="30" x2="310" y2="440" />
        </g>

        {/* Stylized, geographically proportioned India Mainland Silhouette */}
        <path
          d="M 150 44
             L 186 52
             L 210 74
             L 196 96
             L 208 124
             L 224 148
             L 254 166
             L 286 184
             L 304 168
             L 322 174
             L 358 172
             L 396 146
             L 404 174
             L 378 206
             L 360 236
             L 342 228
             L 326 208
             L 310 218
             L 302 242
             L 276 266
             L 242 296
             L 214 348
             L 206 394
             L 174 434
             L 154 408
             L 138 358
             L 124 316
             L 112 284
             L 114 252
             L 98 258
             L 72 240
             L 82 228
             L 62 218
             L 82 202
             L 104 192
             L 118 156
             L 136 112
             L 128 82
             Z"
          fill="#FFFFFF"
          stroke="#CBBFB0"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Subtle Tropic of Cancer label */}
        <text x="26" y="221" fill="#8B8075" fontSize="9" fontFamily="JetBrains Mono, monospace">
          23.5°N
        </text>

        {/* Interactive Hub Pins */}
        {pins.map((pin) => {
          const isSelected = pin.id === selectedId;
          // Prevent overlapping labels across all 8 Indian hubs
          const isPune = pin.id === 'pune';
          const isJaipur = pin.id === 'jaipur';
          const isMumbai = pin.id === 'mumbai';
          const isKolkata = pin.id === 'kolkata';
          const isHyderabad = pin.id === 'hyderabad';
          const labelX =
            isJaipur || isMumbai
              ? pin.mapX - 10
              : isKolkata
                ? pin.mapX - 10
                : pin.mapX + 11;
          const labelY = isPune
            ? pin.mapY + 13
            : isHyderabad
              ? pin.mapY - 6
              : pin.mapY + 4;
          const textAnchor = isJaipur || isMumbai || isKolkata ? 'end' : 'start';

          return (
            <g
              key={pin.id}
              onClick={() => onSelect(pin.id)}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`Select ${pin.label}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(pin.id);
                }
              }}
            >
              {isSelected && (
                <circle
                  cx={pin.mapX}
                  cy={pin.mapY}
                  r="13"
                  fill="#0A5462"
                  fillOpacity="0.16"
                />
              )}
              <circle
                cx={pin.mapX}
                cy={pin.mapY}
                r={isSelected ? 6.5 : 5}
                fill={isSelected ? '#0A5462' : '#FFFFFF'}
                stroke="#0A5462"
                strokeWidth={isSelected ? 2.5 : 2}
              />
              <text
                x={labelX}
                y={labelY}
                textAnchor={textAnchor}
                fontSize={isSelected ? '11.5' : '10.5'}
                fontWeight={isSelected ? '700' : '500'}
                fill={isSelected ? '#0A5462' : '#3C4648'}
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {pin.label}
              </text>
              {isSelected && pin.sublabel && (
                <text
                  x={labelX}
                  y={labelY + 12}
                  textAnchor={textAnchor}
                  fontSize="9.5"
                  fill="#7A6222"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pin.sublabel}
                </text>
              )}
            </g>
          );
        })}

        {/* Optional Live GPS Pin */}
        {customLivePin && (
          <g>
            <circle
              cx={customLivePin.mapX}
              cy={customLivePin.mapY}
              r="11"
              fill="#9A4315"
              fillOpacity="0.18"
            />
            <circle
              cx={customLivePin.mapX}
              cy={customLivePin.mapY}
              r="5.5"
              fill="#9A4315"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <text
              x={customLivePin.mapX + 10}
              y={customLivePin.mapY - 6}
              fontSize="10"
              fontWeight="700"
              fill="#9A4315"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {customLivePin.label}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
