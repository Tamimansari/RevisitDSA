const techniques = [
  ['bfs', 'BFS', []],
  ['grid', 'Shortest path on a grid', ['bfs']],
  ['binary', 'Binary search', []],
  ['feasible', 'Feasibility check', []],
  ['answer', 'Binary search on the answer', ['binary', 'feasible']]
];

export function emptyLibrary() {
  return {
    version: 2,
    techniques: techniques.map(([id, name, needs]) => ({ id, name, prerequisiteIds: [...needs] })),
    problems: [],
    relations: []
  };
}

const examples = [
  ['Lantern Rings', 'Easy', [['bfs', 'Visit lamps one layer at a time.']]],
  ['Harbor Tiles', 'Medium', [
    ['bfs', 'Queue adjacent tiles once.'],
    ['grid', 'Count layers to the pier.']
  ]],
  ['Signal Dial', 'Easy', [['binary', 'Halve the range of dial settings.']]],
  ['Fog Limit', 'Hard', [
    ['answer', 'Try a visibility threshold.'],
    ['feasible', 'Check whether the pier is reachable.'],
    ['bfs', 'Explore only visible tiles.']
  ]]
];

export function withExamples(library, makeId) {
  const resolved = new Map();
  // Reserve all seed IDs before matching by name, regardless of seed order.
  const seedIds = new Set(techniques.map(([id]) => id));
  for (const [id, name] of techniques) {
    let match = library.techniques.find(t => t.id === id);
    if (!match) {
      match = library.techniques.find(t => t.name.toLowerCase() === name.toLowerCase());
      if (match && seedIds.has(match.id)) {
        throw new Error('Rename “' + name + '” and add it as a separate technique before loading examples.');
      }
    }
    if (!match) throw new Error('Add “' + name + '” to Techniques before loading examples.');
    resolved.set(id, match.id);
  }
  const added = examples.map(([title, difficulty, steps]) => ({
    id: makeId(), title, difficulty, platform: 'Practice', status: 'planned',
    steps: steps.map(([key, note]) => ({
      id: makeId(), techniqueId: resolved.get(key), note, review: null
    }))
  }));
  return { ...library, problems: [...library.problems, ...added] };
}
