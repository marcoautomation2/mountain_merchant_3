# Mountain merchant 3

A physics study for a first person walking and climbing game.
Only one simulated body on the ground: sit, lie down, turn over, crawl.
There is no backpack and there are no objects.

Play: https://marcoautomation2.github.io/mountain_merchant_3/

You need a desktop browser, a keyboard and a mouse.

- `A` and `D`: left foot and right foot.
- Left and right mouse button: left arm and right arm.
- Hold, look at the place to reach, release.
- `V` side view, `C` view from behind, `F` forces, `T` slow motion, `R` start again, `P` copy the state.

## The rule

When a hand or a foot lands, the body moves until that hand or foot is in its comfortable place next to the body.
The comfortable place of a hand is beside the shoulder.
The comfortable place of a foot is below the hips, with the knee bent.
Then the muscles relax and gravity does the rest.
A hand or foot placed on the other side of the body turns the body over, towards that side.

## Energy

- A muscle has a largest force, and the force shrinks as the muscle moves faster.
- A placed hand or foot only brakes. It does not pull back to the place where it landed.
- Every movement is damped.
- The contact forces are the minimum of one convex function. Each round of the solver can only lower that function, so a round that stops early is still safe.
- A step that would make two solids overlap is shortened.

## Files

- `vec.js` vectors, and sine and exponential with the same digits on every machine.
- `tree.js` the joints, the shapes and the masses of the body.
- `soup.js`, `field.js` the ground.
- `contact.js` the distances between shapes.
- `system.js` the solver.
- `body.js` the rule, the muscles and the commands.
- `record.js` the state as a text, and the replay of such a text.
- `view.js`, `game.js`, `index.html` the page.
