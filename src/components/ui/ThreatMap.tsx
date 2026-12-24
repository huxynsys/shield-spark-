type Point = readonly [lon: number, lat: number];
const W = 360;
const H = 180;
const project = ([lon, lat]: Point) => [lon + 180, 90 - lat] as const;
const toPath = (pts: readonly Point[]) =>
  pts.map((p, i) => `${i ? "L" : "M"}${project(p).join(" ")}`).join("") + "Z";
const LAND: readonly (readonly Point[])[] = [
  [[-168,66],[-156,71],[-125,70],[-95,72],[-80,73],[-62,60],[-55,50],[-67,44],[-76,35],[-81,25],[-97,26],[-97,20],[-88,16],[-83,9],[-78,8],[-86,12],[-105,20],[-117,32],[-124,40],[-125,49],[-135,58],[-152,60],[-165,62]],
  [[-73,78],[-20,83],[-20,70],[-45,60],[-55,70]],
  [[-80,9],[-62,11],[-50,0],[-35,-6],[-40,-22],[-48,-26],[-58,-38],[-65,-45],[-68,-54],[-74,-50],[-73,-37],[-71,-18],[-81,-5]],
  [[-10,36],[-9,43],[-2,48],[-5,50],[5,53],[8,57],[5,62],[15,69],[30,71],[60,69],[80,73],[110,77],[140,72],[170,70],[180,66],[170,60],[160,55],[142,50],[140,40],[130,35],[122,30],[122,23],[108,21],[105,10],[100,2],[103,1],[98,8],[92,22],[80,15],[77,8],[72,20],[66,25],[57,25],[50,30],[56,26],[52,16],[44,12],[35,28],[33,31],[28,36],[26,41],[20,40],[15,38],[10,44],[3,43],[-5,36]],
  [[-17,21],[-10,36],[10,37],[32,31],[35,28],[43,12],[51,12],[40,-5],[40,-15],[35,-25],[20,-35],[12,-18],[9,-1],[-8,4],[-17,14]],
  [[114,-22],[130,-12],[142,-11],[153,-26],[150,-38],[138,-35],[115,-34]],
  [[-5,50],[2,52],[-3,58],[-6,56]],
  [[130,31],[141,38],[142,44],[138,36]],
  [[95,5],[105,-6],[120,-9],[140,-8],[130,-1],[110,-1]],
];
/** Illustrative nodes only. They are not real locations of attacks or members. */
const NODES: readonly Point[] = [[-100,40],[-60,-15],[-3,50],[20,5],[55,25],[78,22],[105,35],[135,-25],[30,55],[-120,50]];
const ARCS: readonly (readonly [number, number])[] = [[0,2],[2,5],[5,6],[1,3],[4,7],[8,0],[9,6],[3,4]];
const land = LAND.map(toPath).join("");
const arc = ([a, b]: readonly [number, number]) => {
  const [x1, y1] = project(NODES[a]);
  const [x2, y2] = project(NODES[b]);
  const cy = Math.min(y1, y2) - Math.hypot(x2 - x1, y2 - y1) * 0.35;
  return `M${x1} ${y1}Q${(x1 + x2) / 2} ${cy} ${x2} ${y2}`;
};
/** Decorative dot-matrix world map with simulated suspicious activity. Carries no data. */
export function ThreatMap({ className, plain = false }: { className?: string; plain?: boolean }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false" className={className}>
      <defs>
        <pattern id="threat-dots" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
          <circle cx="1.2" cy="1.2" r="0.7" className="fill-muted" />
        </pattern>
      </defs>
      <path d={land} fill="url(#threat-dots)" opacity="0.55" />
      {!plain && ARCS.map((a, i) => (
        <path key={i} d={arc(a)} pathLength={1} className="threat-arc fill-none stroke-primary" strokeWidth="0.6" style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
      {!plain && NODES.map((n, i) => {
        const [x, y] = project(n);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r="1.6" className="threat-ping fill-none stroke-primary" strokeWidth="0.5" style={{ animationDelay: `${i * 0.4}s` }} />
            <circle cx={x} cy={y} r="1.2" className="fill-primary" />
          </g>
        );
      })}
    </svg>
  );
}
