// Guided demo stories for judges. Each step sets simulation state through the page API and shows a caption.
// api: { setScenario, selectRoute, act(type), focus(id), move(id, status), reset, layers(patch), enable(patch) }
export const STORIES = [
  {
    id: 'walk',
    title: 'A 9 pm walk home',
    blurb: 'How the same corridor reads by day and by night, and why the route choice changes.',
    steps: [
      { caption: 'It is 2 pm. Priya, a second-year student at MIT-WPU, wants to reach Vanaz Metro. Route A is the obvious shortcut down the inner lane.', do: (a) => { a.reset(); a.setScenario('day'); a.selectRoute('A') } },
      { caption: 'By day only footpath and signage reports count on Route A. Lighting reports are ignored, because they do not affect a daytime walk.', do: (a) => a.focus('FP-001') },
      { caption: 'Now it is 9 pm and Priya is leaving the library. Four broken streetlights on the same lane start to count. Route A’s concern score jumps.', do: (a) => { a.setScenario('night'); a.focus('SL-016') } },
      { caption: 'Route C is longer, but passes fewer reported concerns tonight. We never say it is safe. We say “fewer reported issues”.', do: (a) => { a.selectRoute('C'); a.focus(null) } },
      { caption: 'After 11 pm, with almost nobody about, isolated stretches weigh more. This is the hour women tell us they most want information, and get the least.', do: (a) => a.setScenario('low') },
    ],
  },
  {
    id: 'fix',
    title: 'Fix the lane',
    blurb: 'An institution acts on the repeat hazards and citizens close the loop.',
    steps: [
      { caption: 'Night, Route A. The ward office opens the twin and sees what women students have reported for weeks: four broken poles and a dug-up footpath on one 400 m stretch.', do: (a) => { a.reset(); a.setScenario('night'); a.selectRoute('A'); a.focus('SL-016') } },
      { caption: 'They simulate repairing the two worst-reported poles. Each one moves to “awaiting citizen confirmation”, not straight to fixed.', do: (a) => { a.act('streetlight'); a.act('streetlight') } },
      { caption: 'Then the footpath and the missing crossing sign. Watch the route concern score and the impact strip update live.', do: (a) => { a.act('footpath'); a.act('signage') } },
      { caption: 'A woman who walks this lane nightly confirms the pole works. Only now does it count as resolved and feed time-to-action.', do: (a) => { a.focus('SL-016'); a.move('SL-016', 'repaired') } },
      { caption: 'Another says the second pole is still dark. It reopens publicly. The institution cannot close without action.', do: (a) => { a.focus('SL-007'); a.move('SL-007', 'reported') } },
      { caption: 'Result, clearly labelled simulated: Route A down from 25 to around 15, corridor concerns cut by about a quarter.', do: (a) => a.focus(null) },
    ],
  },
  {
    id: 'hour',
    title: 'Same street, different hour',
    blurb: 'Route B through Mayur Colony across three scenarios, with the layer filters.',
    steps: [
      { caption: 'Route B at 2 pm, the way a Cummins hostel resident takes to the metro: three concerns, mostly footpath and a stray-dog hazard near Mayur Colony.', do: (a) => { a.reset(); a.setScenario('day'); a.selectRoute('B'); a.focus('HZ-002') } },
      { caption: 'At 9 pm three broken poles and one isolated stretch join in. Seven concerns.', do: (a) => { a.setScenario('night'); a.focus('IS-003') } },
      { caption: 'A user who only cares about lighting can say so. Turn the other categories off and the score becomes a lighting-only view.', do: (a) => { a.enable({ footpath: false, signage: false, hazard: false, isolated: false }); a.focus(null) } },
      { caption: 'Turn them back on. Improve public lighting on the park edge and the isolated stretch stops counting.', do: (a) => { a.enable({ footpath: true, signage: true, hazard: true, isolated: true }); a.act('isolated') } },
      { caption: 'Every number here is simulated demo data. The point is the mechanism: scenario-aware scores, visible repairs, citizen confirmation.', do: (a) => a.setScenario('low') },
    ],
  },
]
