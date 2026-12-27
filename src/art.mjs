// Small, fixed-resolution illustrations drawn entirely in the browser.
const ink = '#162441';
const palette = {
  '#': ink, w: '#fffdf3', b: '#a2ccff', s: '#547ae6', d: '#304eab',
  g: '#71f6d0', y: '#ffda70', o: '#f5a451', p: '#ff9191'
};

function sprite(context, x, y, rows, scale = 1) {
  rows.forEach((row, j) => {
    [...row].forEach((cell, i) => {
      if (cell === '.') return;
      context.fillStyle = palette[cell];
      context.fillRect(x + i * scale, y + j * scale, scale, scale);
    });
  });
}

const robot = [
  '............####............',
  '...........#yyyy#...........',
  '...........#ywoo#...........',
  '............####............',
  '.............##.............',
  '.....##################.....',
  '....#wwwwwwwwwwwwwwwwww#....',
  '...#wwwwwwwwwwwwwwwwwwwb#...',
  '...#ww################wb#...',
  '.###w##################b###.',
  '#yy#w##################b#yy#',
  '#yo#w####gg######gg####b#yo#',
  '#yo#w####gg######gg####b#yo#',
  '#oo#w####gg######gg####b#oo#',
  '.###w##pp##########pp##b###.',
  '...#ww######gggg######bb#...',
  '...#bww##############bbb#...',
  '....#bbbbbbbbbbbbbbbbbb#....',
  '.....##################.....',
  '......#ww#bssssssb#ww#......',
  '.....##################.....',
  '....#w#bbbbbbbbbbbbbb#b#....',
  '...#ww#bssssssssssssd#wb#...',
  '...#wb#bssssssssssssd#bb#...',
  '....###bssswwsswwsssd###....',
  '....#s#bsswsssssswssd#s#....',
  '...#sd#bssswwsswwsssd#ds#...',
  '...#dd#bssssssssssssd#dd#...',
  '....###dddddddddddddd###....',
  '.....##################.....',
  '.....#bbbbbbbbbbbbbbbb#.....',
  '......################......'
];

function landscape(context) {
  function block(x, y, width, height, color) {
    context.fillStyle = color;
    context.fillRect(x, y, width, height);
  }

  // Rounded sun and stepped clouds above the mountains.
  for (let y = -13; y <= 13; y++) {
    const half = Math.round(Math.sqrt(175 - y * y));
    block(95 - half, 35 + y, half * 2, 1, '#ffda70');
  }
  for (const [x, y] of [[20, 32], [80, 10], [193, 21], [113, 42]]) {
    block(x, y, 37, 3, '#fffef8');
    block(x + 5, y - 4, 24, 5, '#fffef8');
    block(x + 11, y - 7, 11, 4, '#fffef8');
    block(x + 33, y + 4, 10, 2, '#fffef8');
  }
  for (const [x, top] of [[49, 54], [79, 39], [203, 36], [235, 49]]) {
    for (let step = 0; step < 20; step++) {
      const y = top + step * 3;
      block(x - step * 4, y, 5 + step * 4, 3, step < 4 ? '#fffef8' : '#94c8f4');
      block(x + 5, y, step * 4, 3, step < 3 ? '#e7f6ff' : '#72a8e5');
    }
  }
  for (let x = 0; x < 240; x += 2) {
    const y = Math.max(96 - x, 63 + Math.round(5 * Math.sin(x / 14)));
    block(x, y, 2, 35, '#6da7cb');
  }
  for (const [x, y, size] of [[29, 77, 1], [53, 74, 2], [69, 78, 1],
    [97, 74, 2], [113, 75, 1], [193, 74, 2], [214, 77, 3], [232, 77, 2]]) {
    block(x, y - 7, size * 2, 10, '#33576b');
    for (let tier = 0; tier < 3; tier++) {
      for (let i = 0; i <= 3 + tier; i++) {
        const top = y + (tier * 3 + i - 14) * size;
        block(x - i * size, top, (i + 1) * size, size, '#379682');
        block(x + size, top, i * size, size, '#24736f');
      }
    }
  }
  for (let x = 0; x < 240; x += 4) {
    const y = Math.max(96 - Math.floor(x / 2), 77 + Math.round(2 * Math.sin(x / 15)));
    block(x, y, 4, 22, '#4cb089');
    block(x, y, 4, 5, '#94dd83');
    if (x % 12 === 0) block(x, y + 9, 3, 2, '#81d880');
  }
  for (const x of [48, 86, 100, 201, 222]) {
    sprite(context, x, 76, ['.ww.', 'wyyw', '.ww.', '..#.', '.##.']);
  }
  block(120, 81, 66, 4, '#2f886b');
  sprite(context, 125, 18, robot, 2);
  for (const [x, y] of [[112, 23], [186, 13], [187, 37]]) {
    sprite(context, x, y, ['..#..', '..y..', '#yyy#', '..y..', '..#..']);
  }
}

export function drawArtwork() {
  landscape(document.getElementById('scene').getContext('2d'));
  const book = document.getElementById('book').getContext('2d');
  sprite(book, 3, 11, [
    '...#####..#####...',
    '.##wwwww##wwwww##.',
    '#s#wwwww##wwwww#s#',
    '#s#wbbbw##wbbbw#s#',
    '#s#wwwww##wwwww#s#',
    '#s#wbbww##wwbbw#s#',
    '#s#wwwww##wwwww#s#',
    '#s######bb######s#',
    '#sssssss##sssssss#',
    '.################.'
  ], 2);
  sprite(book, 16, 0, ['....##....', '...#yy#...', '...#yy#...', '.##yyyy##.',
    '#yyyyyyyy#', '.##yyyy##.', '...#oo#...', '....##....']);
  sprite(book, 2, 5, ['.s.', 'sss', '.s.']);
  sprite(book, 35, 2, ['..s..', '..s..', 'sssss', '..s..', '..s..']);
}
