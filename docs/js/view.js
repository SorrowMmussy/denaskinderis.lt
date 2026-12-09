/* How big everything is on this screen, and where the camera is.

   There are two shots. On the ride the camera stands back: the whole train, a lot of landscape.
   When he climbs out at a stop it moves in on him, so his face and hands are big enough to act with.
   Everything on the stage is drawn in "wide shot" pixels; the close-up is one zoom applied on top.
   The paintings are far away, so they grow much less than the platform does. */

import { clamp, mix } from './maths.js';

export const PAINTING_SHAPE = 2400 / 1018;   // the paintings are this much wider than they are tall
const BACK_SHARE = 0.14;              // how much of the zoom the far landscape takes part in

export const view = {
  width: 0,
  height: 0,
  small: false,          // a phone-sized screen
  dpr: 1,
  ground: 0,             // the rails sit this far above the bottom edge
  railY: 0,
  earthY: 0,             // where feet stand: on the verge, a little in front of the rails
  engineWidth: 0,
  manHeight: 0,
  paintingWidth: 0,
  frontX: 0,             // where the engine's buffers stop on screen
  standX: 0,             // where he stands on screen while he talks

  closeZoom: 1,          // the zoom of the close-up
  pivotX: 0,             // the point on the stage that the zoom leaves where it is
  pivotY: 0,
  zoom: 1,               // the zoom right now: 1 on the ride, closeZoom at a stop
  backZoom: 1,           // the same for the paintings
};

export function measure() {
  view.width = document.documentElement.clientWidth;
  view.height = window.innerHeight;
  view.small = view.width < 700;
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);

  view.ground = view.small ? 84 : 120;
  view.railY = view.height - view.ground;
  view.earthY = view.height - view.ground * 0.74;

  view.engineWidth = view.small ? 150 : Math.min(clamp(view.width * 0.2, 180, 330), view.height * 0.34);
  view.manHeight = view.engineWidth * (view.small ? 0.42 : 0.37);

  // Tall enough to cover the screen, and always wider than it, so there is something to ride past.
  view.paintingWidth = Math.max(view.height * PAINTING_SHAPE, view.width * 1.18);

  view.frontX = view.width * (view.small ? 0.64 : 0.36);
  view.standX = view.width * (view.small ? 0.4 : 0.42);

  // The close-up: he fills about a quarter of the screen's height, with his feet near the bottom.
  const closeMan = view.small ? clamp(view.height * 0.2, 120, 190) : clamp(view.height * 0.26, 150, 260);
  const feetAt = view.height - (view.small ? view.height * 0.1 : view.height * 0.13);
  view.closeZoom = closeMan / view.manHeight;
  view.pivotX = view.standX;
  view.pivotY = (feetAt - view.earthY * view.closeZoom) / (1 - view.closeZoom);
  moveCamera(0);
}

/* 0 is the wide shot, 1 the close-up. */
export function moveCamera(closeness) {
  view.zoom = mix(1, view.closeZoom, closeness);
  view.backZoom = 1 + (view.zoom - 1) * BACK_SHARE;
}

/* Where a point of the stage ends up on the screen. */
export function onScreen(x, y) {
  return [view.pivotX + (x - view.pivotX) * view.zoom, view.pivotY + (y - view.pivotY) * view.zoom];
}

/* The same for a point of a painting. The paintings grow from the rail line, under his feet. */
export function backOnScreen(x, y) {
  return [view.pivotX + (x - view.pivotX) * view.backZoom, view.railY + (y - view.railY) * view.backZoom];
}

/* And back: which point of a painting is under this point of the screen. */
export function backFromScreen(x, y) {
  return [view.pivotX + (x - view.pivotX) / view.backZoom, view.railY + (y - view.railY) / view.backZoom];
}

/* Point a canvas at the stage (close-up included), or at the paintings. */
export function aimAtStage(ctx) {
  const scale = view.dpr * view.zoom;
  ctx.setTransform(scale, 0, 0, scale, view.dpr * view.pivotX * (1 - view.zoom), view.dpr * view.pivotY * (1 - view.zoom));
}

export function aimAtPaintings(ctx) {
  const scale = view.dpr * view.backZoom;
  ctx.setTransform(scale, 0, 0, scale, view.dpr * view.pivotX * (1 - view.backZoom), view.dpr * view.railY * (1 - view.backZoom));
}

export function aimAtScreen(ctx) {
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
}

/* The edges of the screen, in stage pixels: what the close-up can actually see. */
export function seen() {
  return {
    left: view.pivotX - view.pivotX / view.zoom,
    right: view.pivotX + (view.width - view.pivotX) / view.zoom,
    top: view.pivotY - view.pivotY / view.zoom,
    bottom: view.pivotY + (view.height - view.pivotY) / view.zoom,
  };
}
