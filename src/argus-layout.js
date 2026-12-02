// The Argus overview shows the three land fragments in perspective. The
// published detail maps have different coastlines and framing, so their
// landmark anchors are for navigation and cannot register the whole artwork.
// All positions are normalized to their own source image.
export const argusLayouts = {
  'eredath-macaree': {
    bounds: [.298, .048, .754, .619],
    anchor: [.492, .252],
    detailAnchor: [.435, .375],
  },
  krokuun: {
    bounds: [.534, .392, .973, .960],
    anchor: [.742, .675],
    detailAnchor: [.374, .495],
  },
  'antoran-wastes': {
    bounds: [.027, .373, .488, .960],
    anchor: [.232, .648],
    detailAnchor: [.325, .465],
  },
};
