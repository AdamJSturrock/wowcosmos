export const specUsageGuide = {
  slug: 'mythic-plus-spec-usage',
  title: 'Mythic+ specialization usage analyzer',
  summary: 'Paste a sample of Mythic+ runs, filter by role and minimum Keystone level, and see which specializations appeared in the timed runs.',
  reviewed: '2026-12-12',
  tool: 'spec-usage',
  sections: [
    {
      heading: 'Prepare one row for each player slot',
      paragraphs: [
        'Use the same run ID for every teammate in a run and record its Keystone level and timing result consistently. Include the role and specialization that player used for that run. Enter separate rows when two teammates played the same specialization.',
      ],
    },
    {
      heading: 'Compare the same kind of run',
      paragraphs: [
        'Use a sample from one game patch or date range. Apply the same minimum Keystone level when comparing samples. Filter to a single role to see how its slots were distributed. Distinct run counts and slot counts answer different questions when a party uses the same specialization twice.',
      ],
    },
    {
      heading: 'Read the sample size alongside the share',
      paragraphs: [
        'Each percentage is the share of matching timed player slots. That tells you what appeared in the runs you entered. Strong conclusions about performance also need suitable measurements, such as matched encounter outcomes, group context and enough comparable runs.',
      ],
    },
  ],
  related: ['mythic-plus', 'classes', 'raids'],
};
