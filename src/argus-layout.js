// The Argus overview shows the three land fragments in perspective. The
// published detail maps have different coastlines and framing, so their
// landmark anchors are for navigation and cannot register the whole artwork.
// All positions are normalized to their own source image.
export const argusLayouts = {
  'eredath-macaree': {
    bounds: [.459, .095, .772, .529],
    anchor: [.624, .263],
    detailAnchor: [.411, .335],
  },
  krokuun: {
    bounds: [.423, .543, .815, .990],
    anchor: [.602, .641],
    detailAnchor: [.374, .495],
  },
  'antoran-wastes': {
    bounds: [.020, .160, .461, .905],
    anchor: [.292, .472],
    detailAnchor: [.306, .450],
  },
};
