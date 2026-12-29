import fixture from './fixtures/project-registry.json' with { type: 'json' };

export function synthetic(count) {
  const palette = ['#ffe189', '#a797ff', '#6fe2da', '#fd977d', '#78baff', '#de89d9'];
  const projects = Array.from({ length: count }, (_, i) => {
    const id = 'fixture-' + String(i).padStart(2, '0');
    return { ...fixture.projects[0], id, slug: 'synthetic-' + i, featured: i === 1,
      title: i === 3 ? 'Synthetic world with an unusually long descriptive label' : 'Fixture ' + (i + 1),
      visual: { seed: i % 3, scale: [.5, 1, 2][i % 3], orbitGroup: i % 5 + 1,
        palette: ['#102343', palette[i % palette.length]] } };
  });
  const studies = Object.fromEntries(projects.map(p => [p.id, {
    problem: 'Synthetic ' + p.id, design: 'Test only', tradeoffs: 'Test only',
    implementation: 'Synthetic', limitations: 'Illustrative only'
  }]));
  return { registry: { schemaVersion: 1, projects }, studies };
}
