# Mountain merchant 3

A physics study for a first person walking and climbing game.
Only one simulated body on the ground: sit, lie down, turn over, crawl.
There is no backpack and there are no objects.

Play: https://marcoautomation2.github.io/mountain_merchant_3/

You need a desktop browser, a keyboard and a mouse.

- `A` and `D`: left foot and right foot.
- Left and right mouse button: left arm and right arm.
- Hold, look at the place to reach, release.
- `V` side view, `C` view from behind, `F` forces, `T` slow motion, `R` start again, `G` fall from a T pose, `P` copy the state.

## The rule

When a hand or a foot lands, the body moves until that hand or foot is in its comfortable place next to the body.
The comfortable place of a hand is beside the shoulder.
The comfortable place of a foot is below the hips, with the knee bent, and anywhere between narrow and wide.
There is one movement for every limb: the hand or foot moves to a place relative to the body.
When the hand or foot is free, the hand or foot moves. When the hand or foot is on the ground, the body moves.
Then the muscles relax: each joint is a soft spring with a damper, and the springs pull to a star shape.
At the start he holds a sitting posture, until the first hand or foot lands.
A placed hand holds the ground until its button is pressed again. A strong pull makes it slide.
A placed foot holds the ground by friction only.
A hand or foot that can not reach the target relaxes, drops, and holds the place where it lands.
A hand or foot placed on the other side of the body turns the body over, towards that side.
A hand or foot swings around its shoulder or hip on its own side, and never behind the back.
While a moving hand or foot is under the trunk, the trunk lifts that side.

## Muscles and tendons

Muscles turn joints: a hand or foot moves because the shoulder or hip, and the elbow or knee, turn.
The knee and the elbow point to their own side, so a leg comes forward beside the body and not over it.
The muscle bends the knee with full strength up to `tune.short`, and there it stops sharply, with the heel about 30 cm from the butt. Only weight can bend the knee more.
A tendon is a cord with a fixed length between a point of the pelvis and a point of the leg: slack when short, a sharp stop when at full length.
The front tendon of the thigh crosses hip and knee: the straighter the hip, the less the knee bends.
The back tendon of the thigh crosses hip and knee: the straighter the knee, the less the hip bends.
The ghost of a foot stops where the leg stops: beside the trunk, and not higher than the hips.

## Eyes

The camera is in the eyes, and the eyes can turn at most `tune.eyes` radians away from the face.
The neck turns the face to the target, and the trunk helps when the neck is not enough.
When the body can not turn more, the camera stops.

## Energy

- A muscle has a largest force, and the force shrinks as the muscle moves faster.
- The energy that all the muscles together may add in one step has a limit: `tune.power`, in watts.
- A placed hand or foot has more friction, and the ground may also pull it, up to a limit. It has no attachment point.
- A relaxed joint is a spring with a damper: it gives back at most the energy stored in it.
- The contact forces are the minimum of one convex function. Zero forces give zero, and each round of the solver can only lower that function. So the energy after a step is at most the energy before the step plus the muscle limit, also when the solver stops early.
- Parts that are too close, and joints past their limit, are corrected in a separate step that changes the positions and not the speeds.
- A step that would make two solids overlap is shortened, and the speeds are reduced by the same factor.

## Files

- `vec.js` vectors, and sine and exponential with the same digits on every machine.
- `tree.js` the joints, the shapes and the masses of the body.
- `soup.js`, `field.js` the ground.
- `contact.js` the distances between shapes.
- `system.js` the solver.
- `body.js` the rule, the muscles and the commands.
- `record.js` the state as a text, and the replay of such a text.
- `view.js`, `game.js`, `index.html` the page.
