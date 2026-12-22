# Coordinates
Metres, seconds and kilograms. Origin on centre of bed. X right, Y up, Z toward the player. Fixed gravity −9.81 m/s². Three and Rapier share coordinates. Chute at front left.

## Contact model
The interior spans x ±1.50 and z ±1.11. A stepped bed supports the rear rows. The front-left hole has no supporting floor. The cosmetic dark well hides objects as they descend. The body origin must cross y −0.27 inside the opening before removal and delivery. An invalid or escaped body enters a recovery path instead of earning a prize.

Run at 90 Hz with at most 12 steps per animation frame. The cap deliberately slows the simulation under severe stalls. CCD and a 5 m/s safety bound apply to dynamic prizes. Collision masks separate toys, the driven mechanism and fixed cabinet. Compound spheres use independently specified mass properties, friction and damped rigid rotation.

A driven hub and nine oriented capsule links share endpoints with the visible metal fingers. This avoids a stiff chain of mobile joint constraints. The hub, multiple fingers or a shelf stop descent. Each finger stalls independently at the contacted surface. A two-or-more-finger contact set within an 11 mm pad tolerance enables a damped spring at the measured patch centroid in body coordinates. The limit depends on patch spread, number of supporting contacts, material grip and friction. Rapier integrates mass, changes in load, torque, gravity and collisions. The grip releases beyond 103 mm stretch or with no nearby finger. Collision impulses over 2.6 N equivalent per finger back-drive that finger on lift or transport. Opening over the chute clears support and the fingers physically withdraw. No random draw or reference to player history.

READY or POSITIONING accepts a drop. DESCENDING, CONTACT, CLOSING, GRIPPING, LIFTING, TRANSPORTING, RELEASING, RETURNING and COMPLETE advance on fixed steps. RECOVERING clears the grip. A four-second state watchdog prevents indefinite motion. A pause stops ticking. The model approximates joints and fabric. Fine features like whiskers are decorative. Pad tolerance, compound shape fit and the visual match at shelf edges need continued review on real phones.
