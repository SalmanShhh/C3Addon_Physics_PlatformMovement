// Floors and walls made of several objects side by side: tiles, blocks, lifts.
//
// Physics can catch a character on the side of the next floor or the edge of
// the next wall block, although they are flush. This happens when a corner has
// only just crossed the seam at the moment Physics looks at it.

import { getStepGravity } from "./jumpThru.js";

// Distance to look ahead at least, as Physics keeps objects about 1px apart.
const LOOK_AHEAD = 2;
// At a seam the contacts ahead are in line. A real obstacle touches further away too.
const MAX_SPREAD = 2;

/**
 * After Physics stepped: move on if it stopped the character at nothing.
 * @param {number[]} contactsX - contact points relative to the character
 * @param {number[]} contactsY
 * @returns {"floor"|"left"|"right"|null} the floor or wall that had the seam
 */
export function crossSeam(beh, contactsX, contactsY) {
  const { _phys: phys, _slopeFloor: slopeFloor, instance: inst } = beh;
  if (!contactsX.length || slopeFloor.beforeX === null || slopeFloor.slope !== 0) return null;

  const isWalking = beh._wasOnFloor && !beh._launched;
  const speed = isWalking ? slopeFloor.beforeX : slopeFloor.beforeY + getStepGravity(beh);
  const side = Math.sign(speed);
  const along = isWalking ? contactsX : contactsY;
  const across = (isWalking ? contactsY : contactsX).filter((_, i) => along[i] * side > 0);
  if (!across.length || Math.max(...across) - Math.min(...across) > MAX_SPREAD) return null;

  const newSpeed = isWalking ? phys.getVelocityX() : phys.getVelocityY();
  if (newSpeed * side >= Math.abs(speed) / 2) return null;
  // The rest of the way it should have moved on this tick.
  const rest = speed * inst.dt - (isWalking ? inst.x - slopeFloor.oldX : inst.y - slopeFloor.oldY);
  if (rest * side <= 0) return null;

  const ahead = Math.max(Math.abs(rest), LOOK_AHEAD) * side;
  if (beh._movingFloor.isBlocked(isWalking ? ahead : 0, isWalking ? 0 : ahead)) return null;
  if (isWalking) {
    phys.teleport(inst.x + rest, inst.y);
    phys.setVelocity(speed, phys.getVelocityY());
    return "floor";
  }
  phys.teleport(inst.x, inst.y + rest);
  phys.setVelocity(phys.getVelocityX(), speed);
  return across[0] < 0 ? "left" : "right";
}
