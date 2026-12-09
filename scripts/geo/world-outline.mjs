// Makes src/assets/geo/world-110m.json, the country outlines Live View's map draws: Natural Earth
// 1:110m (public domain), from the `world-atlas` npm package's countries-110m.json (TopoJSON), as a
// small GeoJSON FeatureCollection without Antarctica, coordinates to two decimals.
//
//   node scripts/geo/world-outline.mjs <path to countries-110m.json> src/assets/geo/world-110m.json
import { readFileSync, writeFileSync } from 'node:fs'
const [, , input, output] = process.argv
const topo = JSON.parse(readFileSync(input, 'utf8'))
const { scale, translate } = topo.transform
const round = (n) => Math.round(n * 100) / 100
const arcs = topo.arcs.map((arc) => {
  let x = 0, y = 0
  return arc.map(([dx, dy]) => { x += dx; y += dy; return [round(x * scale[0] + translate[0]), round(y * scale[1] + translate[1])] })
})
const ring = (indexes) => {
  const points = []
  for (const index of indexes) {
    const arc = index < 0 ? [...arcs[~index]].reverse() : arcs[index]
    points.push(...(points.length ? arc.slice(1) : arc))
  }
  // Drop points that rounding made equal to the one before.
  const kept = points.filter((p, i) => i === 0 || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1])
  // A ring that crosses the antimeridian (Fiji, the east of Russia) would be drawn as a line across the
  // whole map: carry its western points past 180° so it stays in one piece.
  const xs = kept.map((p) => p[0])
  return Math.max(...xs) - Math.min(...xs) > 180 ? kept.map(([x, y]) => [x < 0 ? round(x + 360) : x, y]) : kept
}
const features = topo.objects.countries.geometries
  .filter((g) => g.properties.name !== 'Antarctica')
  .map((g) => ({
    type: 'Feature',
    properties: { name: g.properties.name },
    geometry: g.type === 'Polygon'
      ? { type: 'Polygon', coordinates: g.arcs.map(ring) }
      : { type: 'MultiPolygon', coordinates: g.arcs.map((polygon) => polygon.map(ring)) },
  }))
writeFileSync(output, JSON.stringify({ type: 'FeatureCollection', features }))
console.log(features.length, 'countries')
