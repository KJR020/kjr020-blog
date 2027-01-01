import { useId, useState } from "react";

// llm-jp-4-8b-base の各ブロックにある重み行列。形は [出力数, 入力数]。
const SHAPES = {
  Q: [4096, 4096],
  K: [1024, 4096],
  V: [1024, 4096],
  O: [4096, 4096],
  gate: [14336, 4096],
  up: [14336, 4096],
  down: [4096, 14336],
} as const;

// 図の座標は 320 × 600。線形層の中心を矢印と同じ座標で指定する。
const LAYERS = {
  Q: { x: 48, y: 90, role: "QとKからAttentionの重みを求めます。" },
  K: { x: 144, y: 90, role: "KとQからAttentionの重みを求めます。" },
  V: { x: 240, y: 90, role: "Attentionの重みでVの加重和を取り、Oに渡します。" },
  O: { x: 144, y: 237, role: "Oの出力にブロックの入力を足し、MLPに渡します。" },
  gate: {
    x: 72,
    y: 377,
    role: "gateをSiLUに通し、upとの要素積をdownに渡します。",
  },
  up: { x: 216, y: 377, role: "upとSiLUを通したgateの要素積をdownに渡します。" },
  down: { x: 144, y: 499, role: "downの出力にMLPの入力を足したものが、このブロックの出力です。" },
} satisfies Record<keyof typeof SHAPES, { x: number; y: number; role: string }>;

type Layer = keyof typeof SHAPES;
const NAMES = Object.keys(LAYERS) as Layer[];

function position(x: number, y: number) {
  return { left: `${(x / 320) * 100}%`, top: `${(y / 600) * 100}%` };
}

// 選んだ線形層の出力を、次の線形層かブロックの出口までたどる。
function BlockFlow({
  selected,
  size,
  onSelect,
  id,
}: {
  selected: Layer;
  size: number;
  onSelect: (layer: Layer) => void;
  id: string;
}) {
  const scores = selected === "Q" || selected === "K";
  const product = selected === "gate" || selected === "up";
  const arrow = (active = false) => ({
    className: active ? "flow-active" : undefined,
    markerEnd: `url(#${id}-${active ? "bold" : "arrow"})`,
  });

  return (
    <fieldset className="layer-projections">
      <legend className="sr-only">量子化した重み行列</legend>
      <p className="sr-only">
        RMSNormの出力をQ、K、Vに渡します。Oの出力に残差を加え、RMSNormを通してgateとupに渡します。
      </p>
      <div className="block-flow">
        <svg aria-hidden="true" viewBox="0 0 320 600" preserveAspectRatio="none">
          <defs>
            {["arrow", "bold"].map((name) => (
              <marker
                key={name}
                id={`${id}-${name}`}
                markerUnits="userSpaceOnUse"
                markerWidth="9"
                markerHeight="8"
                refX="8"
                refY="4"
                orient="auto"
              >
                <path d="M0 0 8 4 0 8Z" className={name === "bold" ? "flow-active" : undefined} />
              </marker>
            ))}
          </defs>
          <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
            {/* 正規化した同じ入力をQ・K・Vに渡す。破線は正規化前の入力。 */}
            <path d="M144 20V29 M144 49V54H48 M144 54H240" />
            <path d="M144 24H307V287H156" strokeDasharray="5 3" {...arrow()} />
            <path d="M48 54V68" {...arrow()} />
            <path d="M144 54V68" {...arrow()} />
            <path d="M240 54V68" {...arrow()} />
            <path d="M48 112V129" {...arrow(selected === "Q")} />
            <path d="M144 112V129" {...arrow(selected === "K")} />
            <path d="M96 155V172" {...arrow(scores)} />
            <path d="M240 112V172" {...arrow(selected === "V")} />
            <path d="M144 198V215" {...arrow(scores || selected === "V")} />
            <path d="M144 259V275" {...arrow(selected === "O")} />

            {/* 加算結果が次の分岐の入力。SiLUはgate側だけを通る。 */}
            <g className={selected === "O" ? "flow-active" : undefined}>
              <path d="M144 299V316" {...arrow(selected === "O")} />
              <path d="M144 336V341H72 M144 341H216" />
              <path d="M72 341V355" {...arrow(selected === "O")} />
              <path d="M216 341V355" {...arrow(selected === "O")} />
            </g>
            <path d="M144 305H307V549H156" strokeDasharray="5 3" {...arrow()} />
            <path d="M72 399V413" {...arrow(selected === "gate")} />
            <path d="M72 435V449H132" {...arrow(selected === "gate")} />
            <path d="M216 399V449H156" {...arrow(selected === "up")} />
            <path d="M144 461V477" {...arrow(product)} />
            <path d="M144 521V537" {...arrow(selected === "down")} />
            <path d="M144 561V578" {...arrow(selected === "down")} />
          </g>
          <circle cx="144" cy="24" r="3" />
          <circle cx="144" cy="305" r="3" />
        </svg>
        <div aria-hidden="true" className="flow-steps">
          <b style={position(144, 10)}>入力</b>
          <b className="flow-section" style={position(0, 39)}>
            Self-Attention
          </b>
          <span style={position(144, 39)}>RMSNorm</span>
          <span className="flow-op flow-scores" data-traced={scores} style={position(96, 142)}>
            Attentionの重み
          </span>
          <span
            className="flow-op flow-sum"
            data-traced={scores || selected === "V"}
            style={position(144, 185)}
          >
            Vの加重和
          </span>
          <span className="flow-symbol" data-traced={selected === "O"} style={position(144, 287)}>
            ＋
          </span>
          <span className="flow-skip" style={position(232, 274)}>
            ブロックの入力
          </span>
          <b className="flow-section" style={position(0, 326)}>
            MLP
          </b>
          <span style={position(144, 326)}>RMSNorm</span>
          <span
            className="flow-op flow-silu"
            data-traced={selected === "gate"}
            style={position(72, 424)}
          >
            SiLU
          </span>
          <span className="flow-symbol" data-traced={product} style={position(144, 449)}>
            ×
          </span>
          <span
            className="flow-symbol"
            data-traced={selected === "down"}
            style={position(144, 549)}
          >
            ＋
          </span>
          <span className="flow-skip" style={position(232, 536)}>
            MLPの入力
          </span>
          <b style={position(144, 589)}>出力</b>
        </div>
        {NAMES.map((name) => {
          const columns = SHAPES[name][1];
          const count = (columns / size).toLocaleString("ja-JP");
          return (
            <label key={name} style={position(LAYERS[name].x, LAYERS[name].y)}>
              <input
                name={`${id}-projection`}
                type="radio"
                className="sr-only"
                checked={selected === name}
                aria-describedby={`${id}-${name}`}
                onChange={() => onSelect(name)}
              />
              <span>
                {name}
                <small aria-hidden="true">{count}</small>
              </span>
              <small hidden id={`${id}-${name}`}>
                1行あたり{count}グループ。{LAYERS[name].role}
              </small>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function Group({ name, size }: { name: string; size: number }) {
  return (
    <span className="layer-group">
      グループ{name}
      <svg aria-hidden="true" viewBox={`0 0 ${size} 1`} preserveAspectRatio="none">
        <path d={`M0 .5H${size}`} stroke="currentColor" strokeDasharray="0.7 0.3" />
      </svg>
    </span>
  );
}

export function LayerGroupsFigure() {
  const id = useId();
  const [matrix, setMatrix] = useState<Layer>("Q");
  const [size, setSize] = useState(64);
  const [rows, columns] = SHAPES[matrix];
  const extent = Math.max(rows, columns);
  const projection = `${matrix.toLowerCase()}_proj`;
  const shape = `${rows.toLocaleString("ja-JP")}行 × ${columns.toLocaleString("ja-JP")}列`;
  const first = `1〜${size}列`;
  const second = `${size + 1}〜${size * 2}列`;

  return (
    <div className="figure-panel layer-groups">
      <div className="layer-groups-head">
        <b>Transformerの1ブロック</b>
        <fieldset>
          <legend className="sr-only">1グループの重みの数</legend>
          {[64, 8].map((count) => (
            <label key={count}>
              <input
                name={id}
                type="radio"
                className="sr-only"
                checked={count === size}
                onChange={() => setSize(count)}
              />
              <span>
                {count}個ずつ（{count === 64 ? "実験" : "例"}）
              </span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="layer-layout">
        <div className="layer-diagram">
          <span className="figure-note">1行のグループ数（枠を選ぶと行列を表示）</span>
          <BlockFlow id={id} selected={matrix} size={size} onSelect={setMatrix} />
        </div>
        <div className="layer-details">
          <div className="layer-role">
            <b>
              <span>{matrix}</span> の重み行列
            </b>
          </div>
          <div className="layer-shape">
            <svg aria-hidden="true" viewBox={`0 0 ${extent} ${extent}`}>
              <rect
                x={(extent - columns) / 2}
                y={(extent - rows) / 2}
                width={columns}
                height={rows}
                fill="currentColor"
                fillOpacity=".15"
                stroke="currentColor"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={`M${(extent - columns) / 2} ${(extent - rows) / 2}h${columns}`}
                stroke="currentColor"
                strokeWidth="4"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <div>
              <b>{projection}</b>
              <span>{shape}</span>
              <small>行が出力、列が入力</small>
            </div>
          </div>
          <b>行列の左上</b>
          <div
            className="layer-matrix"
            role="img"
            aria-label={`${projection}の各行の${first}と${second}を別々に区切ります。1行目はAとB、2行目はCとDのグループです。`}
          >
            <span />
            <span>{first}</span>
            <span>{second}</span>
            <span />
            <span>1行目</span>
            <Group name="A" size={size} />
            <Group name="B" size={size} />
            <span>…</span>
            <span>2行目</span>
            <Group name="C" size={size} />
            <Group name="D" size={size} />
            <span>…</span>
            <span />
            <span>⋮</span>
            <span>⋮</span>
            <span>⋱</span>
          </div>
          <output aria-live="polite">
            <span>
              <span className="sr-only">
                {projection}、{shape}。
              </span>
              1行あたり
            </span>
            <span>
              {columns.toLocaleString("ja-JP")} ÷ {size} ＝{" "}
              <b>{(columns / size).toLocaleString("ja-JP")}グループ</b>
            </span>
          </output>
        </div>
      </div>
    </div>
  );
}
