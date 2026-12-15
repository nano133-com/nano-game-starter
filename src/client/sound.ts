// The game's sounds. The starter has none. A game that adds sound puts every audio context (`new AudioContext()`) and every audio or
// video element that plays (`new Audio()`) in this list, and takes an element out when it is over (`sounds.delete(voice)`).
// `main.ts` ("leaving the page") hands the list to the package's `quietWhenHidden`, so a hidden tab is silent and the sound waits behind
// the Paused card. Never add a `visibilitychange` handler of your own for a sound.

import type { Sound } from "@nano133/nanoterra/input";

export const sounds = new Set<Sound>();
