// These placements group worlds by story connections. They do not represent distance.
export const sharedTerrainLinks = [
  { id: 'shattered-grove', invasion: 'invasion-aurinor', name: 'Aurinor', desktop: [-.039, -.075], compact: [-.044, .057] },
  { id: 'chills-reach', invasion: 'invasion-val', name: 'Val', desktop: [.058, .117], compact: [.075, .059] },
];

export const distantWorldPlacements = [
  { id: 'unnamed-corrupted-world', desktop: [.465,.890,.070], compact: [.405,.888,.082], gate: 'argus' },
  { id: 'nashabor', desktop: [.295, .192, .054], compact: [.180, .391, .055], gate: 'azeroth',
    note: 'Shown near Draenor and the Emerald Dream as a draenei refuge with abundant life. Its distance from Draenor is unknown.' },
  { id: 'shargel', desktop: [.345, .192, .036], compact: [.205, .129, .043], gate: 'argus',
    note: 'Shown with the draenei refuge worlds. The Legion ambushed the Genedar refugees here during their flight from Argus.' },
  { id: 'elunaria', desktop: [.327, .401, .043], compact: [.291, .364, .051], gate: 'elunaria',
    note: 'Shown by the Emerald Dream because it sheltered Eonar the Life-Binder. The playable route comes through Antorus.' },
  { id: 'xandros', desktop: [.580, .644, .051], compact: [.601, .625, .054], gate: 'xandros',
    note: 'Shown on the Nether side of the Void grouping. A portal from alternate Draenor reaches these Legion-destroyed remains.' },
  { id: 'xoroth', desktop: [.908, .635, .043], compact: [.922, .592, .052], gate: 'argus',
    note: 'Shown in the lower-right Legion group. Xoroth is in the Twisting Nether, and Hasabel opens a portal to it from Antorus.' },
  { id: 'rancora', desktop: [.950, .669, .043], compact: [.871, .621, .052], gate: 'argus',
    note: 'Shown with Xoroth because Hasabel opens portals to both. Rancora’s plane and distance are unknown.' },
  { id: 'xerrath', desktop: [.968, .616, .044], compact: [.965, .634, .052], gate: 'argus',
    note: 'Shown as wreckage near Xoroth because the Legion used its destruction to subjugate Xoroth.' },
  { id: 'nihilam', desktop: [.173, .552, .050], compact: [.151, .597, .056], gate: 'argus',
    note: 'Shown alongside the Pantheon in the Great Dark Beyond, where its battle with Sargeras warped Nihilam.' },
  { id: 'centralis', desktop: [.320, .793, .037], compact: [.315, .714, .048], gate: 'argus',
    note: 'Shown with the other worlds the Legion invaded. Gorelix left Centralis lifeless.' },
  { id: 'navane', desktop: [.377, .821, .037], compact: [.407, .753, .048], gate: 'argus',
    note: 'Shown with Centralis and Kerxan through their shared history of Legion invasions.' },
  { id: 'kerxan', desktop: [.434, .793, .037], compact: [.339, .799, .048], gate: 'argus',
    note: 'Shown with the Legion campaign worlds. Its position and surface are unknown.' },
  { id: 'fyzandi', desktop: [.540, .728, .048], compact: [.523, .665, .052], gate: 'azeroth' },
  { id: 'karkora', desktop: [.512, .805, .048], compact: [.458, .698, .052], gate: 'azeroth',
    note: 'Shown toward K’aresh and the Void because Dimensius attacked both worlds. The naaru T’uure saved Karkora.' },
  { id: 'tarratus', desktop: [.963, .821, .046], compact: [.952, .811, .044], gate: 'argus',
    note: 'Shown past the lower-right Legion worlds, alongside the bright sun its keystone describes. Its plane and distance are unknown.' },
];

// Small markers plot reported sightings near the stories that mention them.
const additionalSightings = [
  ['frachtorn', [.681,.765], [.630,.869], 'predacea'],
  ['absolarn', [.765,.095], [.720,.157], 'argus'],
  ['kareth', [.804,.079], [.892,.037], 'argus'],
  ['ruvaraad', [.845,.090], [.967,.211], 'argus'],
  ['unnamed-aldrachi-world', [.054,.782], [.103,.654], 'argus'],
  ['illidan-cemetery-world', [.978,.354], [.973,.345], 'argus'],
  ['illidan-red-ocean-world', [.978,.415], [.828,.379], 'argus'],
  ['illidan-buried-towers-world', [.974,.469], [.973,.465], 'argus'],
  ['unnamed-aliothe-world', [.145,.347], [.034,.368], 'shadowlands'],
  ['unnamed-iriktu-world', [.251,.784], [.231,.743], 'shadowlands'],
  ['unnamed-khaliiq-world', [.106,.574], [.142,.562], 'shadowlands'],
  ['unnamed-murmur-world', [.790,.248], [.678,.288], 'outland'],
  ['unnamed-immolanth-world', [.339,.688], [.335,.567], 'argus'],
  ['unnamed-azgoth-world', [.393,.728], [.404,.602], 'argus'],
  ['unnamed-goremaw-world', [.268,.846], [.255,.801], 'argus'],
  ['unnamed-akaari-world', [.454,.704], [.494,.591], 'argus'],
  ['unnamed-shadowgore-world', [.850,.301], [.873,.349], 'argus'],
  ['unnamed-legion-prison-world', [.675,.948], [.710,.938], 'argus'],
  ['unnamed-first-legion-world', [.358,.764], [.395,.681], 'argus'],
  ['unnamed-felbat-world', [.977,.551], [.956,.519], 'argus'],
  ['unnamed-kruul-domain', [.865,.553], [.860,.556], 'argus'],
  ['seat-of-the-pantheon', [.146,.610], [.117,.706], 'seat-of-the-pantheon'],
  ['shattered-grove', [.845,.687], [.751,.669], 'shadowlands'],
  ['chills-reach', [.816,.789], [.764,.727], 'shadowlands'],
  ['harasamid-sector', [.833,.489], [.753,.379], 'outland'],
  ['xarodi-sector', [.857,.446], [.729,.504], 'outland'],
];

for (const [id, desktop, compact, gate] of additionalSightings) {
  distantWorldPlacements.push({ id, desktop: [...desktop, .030], compact: [...compact, .037], gate, small: true });
}
