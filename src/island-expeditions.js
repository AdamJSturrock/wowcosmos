import { northernExpeditions } from './island-expeditions-north.js';
import { southernExpeditions } from './island-expeditions-south.js';

// Client charts give each island its local layout. Most expedition islands’
// positions on the world chart are schematic.
export const islandExpeditions = [...northernExpeditions, ...southernExpeditions].map(chart => ({
  ...chart,
  expedition: true,
  subtitle: chart.tutorial ? 'Island Expedition tutorial' : 'Island Expedition · Estimated location',
  description: chart.tutorial
    ? 'The expedition tutorial starts on the Uncharted Island.'
    : 'Battle for Azeroth expedition destination. The map shows its approximate position on Azeroth.',
  source: 'https://worldofwarcraft.blizzard.com/en-us/news/21959894',
}));
