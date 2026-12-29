# Liberty High

**Play it: https://redpanda-netizen.github.io/liberty-high/**

First-person high school chase game (Three.js + Vite). One school week, Monday to Friday, to take down the vice principal, Dr. Cat.

The school is a big square of halls round a courtyard: two floors, two crossing skybridges, and a staircase in every corner. Everything in it is made up.

    ./play.sh        # start the game and open it
    npm test         # check the map and the rules, and have a bot play every day (a few minutes)
    npm run build

You need [Node](https://nodejs.org) 22 or newer. Run `npm install` once first.

## The week

- Monday: tutorial and Chapter One. Meet Arjun, return Mr. Yoder's lens cap, schedule classes, steal your phone back. Nobody chases you until you take it; the getaway then teaches the juke, hit-stick and spin.
- Tuesday to Thursday: three classes (the languages are English, French and German), study hall, lunch, and one piece of evidence a day. The Janitor, Super Buff and Gorlock each guard one.
- Friday: take the intercom key, survive a level 5 chase, tell the whole school.

"Pick a day" on the title screen jumps to any day without touching your save.

There is no money. Nick lends one piece of gear a day (three on Friday), food is free, and getting caught costs a ten-minute lecture. You cannot be late: when the bell rings the clock stops until you sit down in class. Get caught with the evidence (or your phone, on Monday) and you lose it and go back to the end of your last class (on Monday, to the bell). Side quests are switched off: set `SIDE_QUESTS` in `src/campus.js` to bring them back.

## Controls

WASD move, mouse look, Shift sprint, C crouch, Space talk, E (one press) for doors and hiding, Q pick up, left click punch / throw a carrot / take a photo (camera up), 1 juke, 2 hit-stick, 3 spin, 4-8 use items, P messages, F camera (mouse wheel or + and - to zoom), G photo album, T switch the marker between class and evidence, M map, Esc pause.

- **Touchscreen:** phones and tablets get on-screen controls, held sideways. The left thumb walks (push all the way out to sprint), dragging on the right looks round, and everything else is a button. On a laptop with a touchscreen they appear when you touch the screen and go away when you use the mouse.
- **On wheels:** two Janitors on mop carts and two Gorlocks in wheelchairs roll round the halls every day, one of each per floor. Janitors only care about level 2 trouble and up, Gorlocks level 4 and up. On Monday they are just scenery. The hit-stick knocks a Gorlock out of his wheelchair, but not once he is standing.
- **Quiet knockout:** crouch, creep up behind a teacher who has not noticed you, and left click. They sleep for 45 seconds and no chase starts, unless somebody else sees it. It does not work on Dr. Cat, Super Buff or Gorlock.
- **Scuffles:** left click a student to start one (from Tuesday on). Three quick hits send them flying, and juke, hit-stick and spin all work. Step back when they wind up. Others gather to watch. If a teacher sees it, a chase starts. Every second win raises athleticism.
- **Crash outs:** get nothing at all right in a class and the teacher snaps. Beat them to move on. It never starts a chase, and the clock waits. Lose or walk out, and you can talk to them for a rematch. The numbers are `DUEL` in `src/brawl.js`.
- **Breaking free:** when a teacher grabs you in a chase, mash Space. Faster is better, but it can still fail, and each grab in the same chase is harder to escape.
- **Candid photos:** F raises the camera. The viewfinder names what it sees, shows the stars you would get and says how to do better. Fill the frame, centre them, do not cut them off, and take it before they notice you. The album (G) keeps your best picture of 24 different moments. Show Mr. Yoder in Photography: 4 moments earn a flash that dazzles chasers, 8 a 6x lens, 14 athleticism, and all 24 the Golden Camera. In front of staff, the camera counts as having your phone out.
- **Slow motion:** in a chase, time slows for a moment when someone gets close, so there is time for a juke, hit-stick or spin.

## Where things are

- `src/maps/square.js`: the school as data. Rooms, doors, bins, where the story happens, and directions.
- `src/classic/`: the look. Textures, furniture, blocky people, and the renderer.
- `src/photo.js`: the camera, the 24 `MOMENTS`, how stars are given, and Mr. Yoder's `REWARDS`.
- `src/story.js`: Monday, step by step, with all the dialogue.
- `src/days.js`: Tuesday to Friday. The daily schedule, each day's evidence, and the finale.
- `src/campus.js`: what every day shares. Arjun, the coffee shop, Nick's gear (`GOODS`), lunch, phone contacts, side quests, free roam.
- `src/minigames.js`: the classes and the coffee shift.
- `src/sim.js`: rules, notice bar, chases, moves. `LEVELS` sets who turns up at each wanted level and how often. `ESCAPE_TIME` is how long you must stay out of sight (15 s).
- `src/staff.js`: how staff roam, see, chase and attack. `TYPES` has their speeds and health.
- `src/combat.js`: punches, carrots, items.
- `src/brawl.js`: scuffles with students. `BRAWL` sets how tough they are.
- `src/grip.js`: quiet knockouts, breaking free and slow motion, with the numbers that set how hard they are.
- `src/credits.js`: the credits, after the ending or from the title screen. `SHOTS` is the whole film: names, who is running, and the camera. The song is `SONGS.credits` in `src/audio.js`.
- `src/touch.js`: touchscreen controls, and the `WORDS` that turn "Press E" into "Tap". New text that names a key may need a line there; `tools/check-touch.js` says so.
- `src/nav.js`, `src/physics.js`, `src/world.js`: pathfinding, collision and line of sight, building the school.
- `src/people.js`, `src/intro.js`, `src/audio.js`: moving the characters, the intro pictures, sound.
- `src/main.js`: menus, HUD, input, saves.

None of the game rules touch three.js, so the scripts in `tools/` can play the game without a browser.
