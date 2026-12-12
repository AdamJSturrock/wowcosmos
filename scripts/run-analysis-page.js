export function renderRunAnalysis() {
  return `<section class="run-analysis" id="mythic-spec-usage" aria-labelledby="mythic-spec-usage-title" data-run-analysis>
    <h2 id="mythic-spec-usage-title">Analyze your Mythic+ runs</h2>
    <p>See which specializations appeared in the timed runs you supply. Analysis runs in your browser.</p>
    <noscript><p>Enable JavaScript to analyze your CSV.</p></noscript>
    <form class="run-analysis-form" data-run-analysis-form hidden novalidate>
      <label for="mythic-run-csv">Run data as CSV</label>
      <p id="mythic-run-format">Use the header <code>run_id,key_level,role,spec,timed</code>. Enter one row per player slot and reuse the run ID for everyone in that run. Use Tank, Healer or Damage for role and true or false for timed.</p>
      <textarea id="mythic-run-csv" data-run-analysis-csv aria-describedby="mythic-run-format mythic-run-status" rows="7" spellcheck="false" autocapitalize="none" wrap="off"></textarea>
      <div class="run-analysis-controls">
        <label>Role
          <select data-run-analysis-role>
            <option value="">All roles</option>
            <option>Tank</option>
            <option>Healer</option>
            <option>Damage</option>
          </select>
        </label>
        <label>Minimum key level
          <input type="number" data-run-analysis-min-key min="1" step="1" inputmode="numeric" placeholder="Any">
        </label>
        <button type="submit" class="run-analysis-primary">Analyze runs</button>
        <button type="button" data-run-analysis-example>Load example CSV</button>
      </div>
      <p class="run-analysis-status" id="mythic-run-status" data-run-analysis-status role="status" aria-atomic="true"></p>
    </form>
    <div class="run-analysis-results" data-run-analysis-results hidden>
      <table>
        <caption>Representation among matching timed player slots</caption>
        <thead><tr>
          <th scope="col">Spec</th>
          <th scope="col">Role</th>
          <th scope="col">Slots</th>
          <th scope="col">Share</th>
          <th scope="col">Runs</th>
        </tr></thead>
        <tbody data-run-analysis-table></tbody>
      </table>
    </div>
  </section>`;
}
