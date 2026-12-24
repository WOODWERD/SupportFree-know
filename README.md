# Support-free print library

An interactive library of 19 ways to design FDM 3D prints that need no support material. Pick a technique, change its sizes, and the page slices the shape and shows which areas hold themselves up, which ones bridge, and which ones hang in the air.

**Nothing here has been test-printed yet.** The results come from geometry alone. Print a small test piece before you rely on one.

## Use it

**[Open the library](https://woodwerd.github.io/SupportFree-know/)** in your browser. There is nothing to install.

To keep your own copy, download `index.html` and open it. Either way it needs an internet connection, because it loads three.js from cdnjs and its fonts from Google Fonts.

## What is in it

- **Turn it or split it:** orientation, splitting, pins, dovetails
- **Reshape the face:** chamfered ledges, soft edges, corners, teardrop holes, arches, stacking feet, threads
- **Bridge it:** bed-face recesses, counterbores, screw bosses
- **Moving parts:** print-in-place hinges, sliders, latches, living hinges
- **Build in the help:** snap-off fins

Each technique has a version that fails or struggles next to one that is designed to print, plus design rules, sources, and parameters you can copy into Autodesk Fusion.

## How the check works

Each shape is cut into layers, and each layer is compared with the one below. A face passes if it stays inside your slope limit, or if it can stretch between two solid edges inside your bridge limit. The defaults are 45° from vertical, a 10 mm bridge and 0.2 mm layers, and you can change all three.

The check does not model cooling, filament or print speed.

Angles on the page are measured from vertical. Bambu Studio and OrcaSlicer measure slope from horizontal, so 35° in the slicer is 55° here.

## Your settings and print log

Sizes, limits and the print test log are saved in your own browser and are not sent anywhere, so other people cannot see your log.

## Help improve it

Test prints are the most useful thing to share. Open an issue with the technique, the sizes, your printer and filament, and how it came out.

To add or change a technique, edit the `LIB` list in `index.html`. Each shape is a function `f(x, y, z)` that is negative inside the part and positive outside, with the print bed at `z = 0`.

## Credits

Made by WOODWERD with Claude. Sources for the design rules are linked on the page under each technique. 3D view by [three.js](https://threejs.org) (MIT).

## License

[MIT](LICENSE)
