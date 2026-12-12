import { populationReports } from '../src/data-atlas-population.js';
import { buildCensusReports } from './data-atlas-census.js';
import { buildHistoryReports } from './data-atlas-history.js';
import { buildSnapshotReports } from './data-atlas-snapshots.js';

let reportsPromise;

export function buildDataAtlasReports() {
  reportsPromise ??= Promise.all([
    buildCensusReports(),
    buildHistoryReports(),
    buildSnapshotReports(),
  ]).then(([census, history, snapshots]) => [...populationReports, ...census, ...history, ...snapshots]);
  return reportsPromise;
}
