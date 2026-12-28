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
The comfortable place of a foot is below the hips, with the knee bent, and anywhere between narrow and wide.
Then the muscles relax and gravity does the rest.
A placed hand or foot holds the ground until its button is pressed again. A strong pull makes it slide.
A hand or foot that can not reach the target relaxes, drops, and holds the place where it lands.
A hand or foot placed on the other side of the body turns the body over, towards that side.

## Energy

- A muscle has a largest force, and the force shrinks as the muscle moves faster.
- The energy that all the muscles together may add in one step has a limit: `tune.power`, in watts.
- A placed hand or foot has more friction, and the ground may also pull it, up to a limit. It has no attachment point.
- Every movement is damped.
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
