import { fail, result, xmlDocument, named, xmlEscape } from '@/lib/browserTools/common';
const pair = (lon, lat, elevation) => { const value = [Number(lon), Number(lat)]; if (!Number.isFinite(value[0]) || !Number.isFinite(value[1]) || Math.abs(value[0]) > 180 || Math.abs(value[1]) > 90) throw fail('Koordinat harus berupa longitude −180…180 dan latitude −90…90.'); if (elevation !== undefined && elevation !== '' && Number.isFinite(Number(elevation))) value.push(Number(elevation)); return value; };
function validate(feature) {
  const geometry = feature?.geometry; if (!geometry || !['Point', 'LineString', 'MultiLineString', 'Polygon', 'MultiPolygon', 'MultiPoint'].includes(geometry.type)) throw fail('Geometri GeoJSON tidak didukung; gunakan Point, LineString, Polygon, atau bentuk Multi.');
  const visit = values => typeof values[0] === 'number' ? pair(...values) : values.map(visit); visit(geometry.coordinates); return feature;
}
export function readGeography(text, from) {
  if (from === 'geojson') { const value = JSON.parse(text); return (value.type === 'FeatureCollection' ? value.features : value.type === 'Feature' ? [value] : [{ type: 'Feature', properties: {}, geometry: value }]).map(validate); }
  const doc = xmlDocument(text), features = [];
  if (from === 'gpx') {
    const point = node => pair(node.getAttribute('lon'), node.getAttribute('lat'), named(node, 'ele')[0]?.textContent);
    named(doc, 'wpt').forEach(node => features.push({ type: 'Feature', properties: { name: named(node, 'name')[0]?.textContent || '' }, geometry: { type: 'Point', coordinates: point(node) } }));
    ['trkseg', 'rte'].forEach(tag => named(doc, tag).forEach(node => { const coordinates = named(node, tag === 'rte' ? 'rtept' : 'trkpt').map(point); if (coordinates.length > 1) features.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } }); }));
  } else {
    named(doc, 'Placemark').forEach(node => ['Point', 'LineString', 'Polygon'].forEach(type => named(node, type).forEach(geometry => {
      const parse = child => (named(child, 'coordinates')[0]?.textContent || '').trim().split(/\s+/).filter(Boolean).map(item => pair(...item.split(',')));
      const coordinates = type === 'Polygon' ? named(geometry, 'LinearRing').map(parse) : parse(geometry);
      if (coordinates.length) features.push({ type: 'Feature', properties: { name: named(node, 'name')[0]?.textContent || '' }, geometry: { type, coordinates: type === 'Point' ? coordinates[0] : coordinates } });
    })));
  }
  if (!features.length) throw fail('Tidak ditemukan koordinat GPX/KML yang dapat dikonversi.'); return features;
}
function lines(geometry) { if (geometry.type === 'Point') return [[geometry.coordinates]]; if (geometry.type === 'LineString' || geometry.type === 'MultiPoint') return [geometry.coordinates]; if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat(); return geometry.coordinates; }
function kmlGeometry(geometry) {
  const coordinates = values => values.map(value => value.join(',')).join(' ');
  if (geometry.type.startsWith('Multi')) return `<MultiGeometry>${geometry.coordinates.map(values => kmlGeometry({ type: geometry.type.slice(5), coordinates: values })).join('')}</MultiGeometry>`;
  if (geometry.type === 'Polygon') return `<Polygon>${geometry.coordinates.map((ring, index) => `<${index ? 'inner' : 'outer'}BoundaryIs><LinearRing><coordinates>${coordinates(ring)}</coordinates></LinearRing></${index ? 'inner' : 'outer'}BoundaryIs>`).join('')}</Polygon>`;
  return `<${geometry.type}><coordinates>${coordinates(geometry.type === 'Point' ? [geometry.coordinates] : geometry.coordinates)}</coordinates></${geometry.type}>`;
}
export default async function geography(file, tool) {
  const features = readGeography(await file.text(), tool.source), ext = tool.target;
  if (ext === 'geojson') return result(file, JSON.stringify({ type: 'FeatureCollection', features }, null, 2), ext, 'application/geo+json');
  if (ext === 'csv') { const rows = ['feature,part,point,longitude,latitude,elevation']; features.forEach((feature, index) => lines(feature.geometry).forEach((line, part) => line.forEach((coordinate, point) => rows.push([index + 1, part + 1, point + 1, ...coordinate].join(','))))); return result(file, rows.join('\r\n'), ext, 'text/csv;charset=utf-8'); }
  const body = ext === 'kml' ? `<kml xmlns="http://www.opengis.net/kml/2.2"><Document>${features.map(feature => `<Placemark><name>${xmlEscape(feature.properties?.name || '')}</name>${kmlGeometry(feature.geometry)}</Placemark>`).join('')}</Document></kml>` : `<gpx version="1.1" creator="Konvertin" xmlns="http://www.topografix.com/GPX/1/1">${features.map(feature => feature.geometry.type === 'Point' ? `<wpt lat="${feature.geometry.coordinates[1]}" lon="${feature.geometry.coordinates[0]}"><name>${xmlEscape(feature.properties?.name || '')}</name></wpt>` : `<trk><name>${xmlEscape(feature.properties?.name || '')}</name>${lines(feature.geometry).map(line => `<trkseg>${line.map(value => `<trkpt lat="${value[1]}" lon="${value[0]}">${value[2] !== undefined ? `<ele>${value[2]}</ele>` : ''}</trkpt>`).join('')}</trkseg>`).join('')}</trk>`).join('')}</gpx>`;
  return result(file, `<?xml version="1.0" encoding="UTF-8"?>${body}`, ext, ext === 'gpx' ? 'application/gpx+xml' : 'application/vnd.google-earth.kml+xml', 'Koordinat dikonversi; gaya peta, properti khusus, dan timestamp tidak disalin. Polygon menjadi jejak saat diekspor ke GPX.');
}