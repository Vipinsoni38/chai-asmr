# Chai ASMR

**[▶ Play it in your browser](https://vipinsoni38.github.io/chai-asmr/)**

[![Milk pours into a brass pan of simmering chai on a kitchen counter by a rainy window](screenshot.png)](https://vipinsoni38.github.io/chai-asmr/)

A slow, relaxing chai making game. Make one cup by touching the things on the counter, while it rains outside. There is no timer and no way to lose. Made for phones, and best with headphones.

## How to play

Touch a thing once and it does the rest. Go in any order; if something is still busy, the next thing waits its turn.

| Touch | And it |
|---|---|
| The jug or the milk | Pours enough for one cup |
| The stove knob | Lights the flame, or turns it off |
| The mortar | Crushes the ginger and elaichi and tips them in |
| A masala | Tosses in a pinch |
| The tea tin | Shakes in a spoon, then the gas comes on |
| The sugar | Adds a spoonful |
| The pan | Stirs, then boils three times |
| The pan again | Strains the chai into the glass |

Touch the jug, milk or tea again for a little more, or while it is pouring to stop early.

A faint green edge shows what could come next, but any order works. The small counter in the corner opens a checklist of what your chai has so far.

On a keyboard, press Tab to move between things and Space to use them.

## What makes a good cup

The finished cup gets a score out of 100:

- **Ingredients, 40:** water, tea, milk and sugar.
- **Boils, 20:** three is just right.
- **Colour, 20:** a warm caramel. The gold line on the little glass shows how much to pour.
- **Fragrance, 20:** crushed ginger and elaichi, plus a couple of other spices.

You can share the finished cup on X, with a few warm words and the link.

## Run it on your computer

Open `index.html` in a browser. There is nothing to install or build.

## How it is made

Plain HTML, CSS and JavaScript. There are no image or sound files in the game: the kitchen is drawn on a canvas, and the game records its own sounds with Web Audio when the page opens, then plays those recordings back so it stays light on phones.

- `audio.js`: the sounds
- `draw.js`: the kitchen and everything in it
- `score.js`: the right amounts, and how the cup is judged
- `share.js`: the words for sharing
- `game.js`: what each touch does, the simulation, the camera and input

After changing a script or the stylesheet, raise its `?v=` number in `index.html` so browsers fetch the new one.

Made by [@vipinsoni38](https://x.com/vipinsoni38).
