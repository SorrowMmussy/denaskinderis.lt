/* The red pill: a small command line into the workshop. What it prints about the lab is his own text
   from the earlier version of this site, almost word for word. It can be typed into, and every command
   is also a button, so it works on a phone and without a keyboard. */

const PROMPT = 'denas@attic:~$';
const KEEPS = 40;                        // lines of output it remembers

const FILES = {
  rack: 'A rack cabinet in the attic: a Synology NAS, mirrored disks, battery backup and more than 20 Docker containers. It hosts my own Git server with CI, PostgreSQL, MinIO storage, photos and films.',
  network: 'My machines talk over a private encrypted network, so I can reach the lab from anywhere without opening it to the internet.',
  'home-hub': 'My own web app for running a household: budget, tasks, invoices, workouts, meal plans and gifts. Each part is a plug-in module with its own repo and tests.',
  ops: 'The same habits as at work, in miniature: hourly health checks, a status board, backups, a change log with a rollback for every change, and an alert on my phone only when something breaks.',
  agents: 'A Linux machine where AI coding agents work around the clock. I set the direction, they write most of the code, and nothing ships until the tests pass. This site was built that way too.',
  'dog.txt': 'Bohemian Shepherd. Black, tan lower legs. Asleep. Do not wake.',
};

const panel = document.querySelector('#term');
const output = document.querySelector('#term-out');
const form = document.querySelector('#term-form');
const input = document.querySelector('#term-in');
const lines = [];
let whenClosed = () => {};

/* What each command answers. null means it prints nothing. */
const COMMANDS = {
  help: () => 'help   ls   cat <name>   whoami   cv   clear   exit',
  ls: () => Object.keys(FILES).join('   '),
  cat: (name) => FILES[name] ?? (name ? `cat: ${name}: no such file. Try ls.` : 'cat what? Try: cat rack'),
  whoami: () => 'denas. The one with the dog.',
  cv() {
    location.href = 'cv.html#workshop';
    return 'Opening the CV.';
  },
  clear() {
    lines.length = 0;
    return null;
  },
  exit() {
    openTerm(false);
    whenClosed();
    return null;
  },
  sudo: () => 'Nice try.',
  rm: () => 'Not on my rack.',
};

function print(line) {
  lines.push(line);
  if (lines.length > KEEPS) lines.shift();
}

function show() {
  output.textContent = lines.join('\n');               // as text: whatever was typed is shown, never run
  output.scrollTop = output.scrollHeight;
}

function run(typed) {
  const [name, ...rest] = typed.trim().split(/\s+/);
  if (!name) return;
  print(`${PROMPT} ${typed.trim()}`);
  const command = Object.hasOwn(COMMANDS, name.toLowerCase()) ? COMMANDS[name.toLowerCase()] : null;
  const answer = command ? command(rest.join(' ').replace(/\/$/, '')) : `${name}: command not found. Try help.`;
  if (answer !== null) print(answer);
  show();
}

export function setUpTerm({ onClose }) {
  whenClosed = onClose;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    run(input.value);
    input.value = '';
  });
  for (const key of panel.querySelectorAll('[data-run]')) {
    key.addEventListener('click', () => run(key.dataset.run));
  }
}

export function termIsOpen() {
  return panel.classList.contains('is-open');
}

export function openTerm(open) {
  if (open === termIsOpen()) return;
  panel.classList.toggle('is-open', open);
  if (!open) {
    if (panel.contains(document.activeElement)) document.activeElement.blur();
    return;
  }
  if (lines.length === 0) print('Welcome to the workshop. Type help, or press a command below.');
  show();
  // Where there is a keyboard the cursor goes straight to the prompt; the page's own keys (j, k, s) then leave typing alone.
  if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
}
