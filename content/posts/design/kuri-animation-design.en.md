---
title: "Designing SVG animations for my blog's mascot"
date: "2026-10-02T00:00:00+09:00"
draft: false
tags: [Animation, Design, Frontend, Web]
description: "I used SVG to animate my blog's mascot, which is based on a chestnut craft my daughter and I made. The concept was a relaxed body with quick eyes. This post covers how I designed its gaze, blinks, and jumps, and how I check the motion."
---

The chestnut mascot on this blog is based on something my daughter and I made together at a craft event that used natural materials. I'm very attached to it, and I've used it as the blog's mascot ever since. It doesn't have an official name yet, but my daughter called it "Kuricchi" (*kuri* is Japanese for chestnut).

This post covers what I looked into while animating Kuricchi's SVG, and how I approached the design and implementation.
It started out as a static SVG, but now it follows the pointer with its eyes, blinks, and jumps when you click it.

I didn't want it to just move. I wanted its movements to be appealing enough for people to grow fond of it. I'll go through how I designed the character's personality and the timing (easing) of its movements, what I learned while bouncing ideas off ChatGPT, and the details I cared about in the implementation.

I used AI for the research, experiments, and writing in this post.

## TL;DR

- **Putting the character of the movement into words (the concept)**
  - Work backward from the character's personality, and write down in advance how it moves (how timing and reactions differ from part to part) as the basis for the design
- **Designing movement that feels alive**
  - **Gaze**: for movement whose target keeps changing, use a spring model to carry position and velocity over smoothly
  - **Blinks**: make closing and opening asymmetric (close fast, open slowly), and add random variation to the intervals
  - **Jumps**: check the speed where movements connect, not only the shape of the poses, and separate the parts that should flow smoothly from the parts that should have impact
- **Checking objectively for what feels off**
  - Get the overall impression at normal speed, and pin down small oddities you can't follow by eye with graphs of position and velocity or by stepping through frames

## Deciding on a concept

To design the animations, I first thought about what kind of personality I wanted the movement to express. The concept I arrived at was "relaxed body, quick eyes."

With its half-closed eyes, it looks like it's spacing out, but its mind is sharp and it's alert to what's going on around it. That was the character I wanted, so I kept the body fairly still and showed its reactions mainly through eye movement. When it jumps, on the other hand, I put in a proper crouch as anticipation and squash and stretch on landing, so that you can feel the weight of its body.

The body and both legs are drawn as a single SVG path, so the legs can't move on their own. That's why its everyday movements combine the movement of this whole-body path with that of the left and right pupils and eyelids.

## How the SVG is animated

This blog is built with Astro, so the SVG is placed inline in a component. I implemented the animations by combining CSS with standard browser APIs.

| Mechanism | What it handles |
| --- | --- |
| CSS `@keyframes` | Movements that repeat at a fixed interval, such as breathing and the "z"s while it sleeps |
| Web Animations API | Movements that a trigger starts or ends, such as the entrance, jumps, blinks, and sleep |
| `requestAnimationFrame` | The gaze, which is calculated and updated in real time to match the pointer's position |

With CSS keyframes and the Web Animations API, you specify the key poses and the time between them, and the browser interpolates the rest. Easing determines how that interpolation speeds up and slows down. I set it to suit the nuance of each movement, such as a blink that closes fast and opens slowly, or the crouch before a jump.

Following the pointer is different, because its position keeps changing as the user moves it. I can't play back keyframes decided in advance, so I work out where the eyes should be on every frame with a spring physics calculation.

I also considered using a library such as Framer Motion, but I only needed three things: movements that repeat, movements that play when an event fires, and following the pointer. CSS and the Web Animations API cover the first two well enough, and I figured that a small spring function of my own would cover the gaze, so I didn't use an external library.

## Designing the eye movement

My early design notes had a simple plan: the gaze would follow with a CSS `transition: 420ms`, and a blink would just swap between images of open and closed eyes. From there, I worked with ChatGPT to give it livelier timing, refining it with ideas from human eye movement and the principles of animation.

### Saccades and the speed of the eyes

What drew my attention to saccades was a Japanese post by Kanna (kanna3939), "[MMD: Mastering the animation of doing nothing](https://note.com/kanna3939/n/ne6f78c5dd276)." Its section on moving the gaze explains why it's important to animate the way a gaze shifts in an instant and then stops dead.

A saccade is the eye movement you make when you quickly shift your gaze from one target to another. It's said to typically last only 20 to 100 ms.[^1]

For this mascot too, eyes that dart toward what they want to see fit the concept (quick eyes) better than eyes that drift slowly. The next challenge was how to get that crisp shift of the gaze.

### Following the pointer with a spring

I wanted to borrow from saccades to give the impression of eyes darting toward what they want to see, but I struggled with how to make them follow a target that keeps moving, like the pointer.

Looking into it with ChatGPT's help, I learned that a spring model is easy to work with. It calculates the position from a force that pulls toward the target combined with a brake (damping).

The spring calculation isn't how the human eye actually works. But it carries over the current velocity even when the pointer suddenly changes direction, and it makes it easy to create movement that closes in fast and settles cleanly. That was exactly what I was after, so I decided to use it.

These are the parameters I set.

| Parameter | Value | Role |
| --- | --- | --- |
| Stiffness | 260 | How strongly the eyes are pulled toward the target position |
| Damping | 30 | How strongly their momentum is held back (the brake) |
| Mass | 1 | The mass used in the calculation (fixed at 1 here) |

I wanted quick reactions, but if the pupils overshoot and jitter back and forth, the calm expression is lost. So I aimed for a balance where they close in fast and then stop without wobbling.

The damping ratio[^2] for these values works out to `30 / (2 × √260) ≈ 0.93`, which is quite close to critical damping (a damping ratio of 1), where the movement stops in the shortest time without oscillating. How the stop feels depends not only on the stiffness but also on how it's combined with the damping.

### Calculating the spring and updating the position

Here's the implementation that moves the pupils with these parameters.

It uses `requestAnimationFrame` to run the calculation every frame, in time with the browser's rendering.[^6]

The time between frames (delta time) varies with the display's refresh rate and the load, so I calculate velocity and position from the time elapsed since the previous frame. To keep the calculation from breaking down when there's a gap, for example because of dropped frames, I cap the elapsed time at 32 ms and integrate internally in steps of up to 1/120 of a second.

```ts
function createSpring(onChange: (value: number) => void, stiffness = 260, damping = 30) {
  let value = 0;
  let velocity = 0;
  let target = 0;
  let frame = 0;
  let previous = 0;

  const step = (now: number) => {
    let dt = previous ? Math.min((now - previous) / 1000, 0.032) : 1 / 60;
    previous = now;
    // Integrate in steps of up to 1/120 s so it doesn't diverge when frames are far apart
    while (dt > 0) {
      const h = Math.min(dt, 1 / 120);
      velocity += (-stiffness * (value - target) - damping * velocity) * h;
      value += velocity * h;
      dt -= h;
    }
    if (Math.abs(value - target) > 0.0005 || Math.abs(velocity) > 0.0005) {
      onChange(value);
      frame = requestAnimationFrame(step);
    } else {
      value = target;
      velocity = 0;
      frame = 0;
      previous = 0;
      onChange(value);
    }
  };

  return (next: number) => {
    target = next;
    if (!frame) frame = requestAnimationFrame(step);
  };
}
```

## Designing the blink

### How fast it closes and opens

The blink is asymmetric, with different times for closing and opening. Human blinks have also been reported to close faster than they open.[^3]

I set the closing time to 65 ms, the time it stays closed to 25 ms, and the opening time to 140 ms. The easing also makes the eyelid speed up as it closes and come to a gentle stop as it opens.

The white eyelid comes down together with its outline and hides the pupil. I also made the pupil slip slightly upward while the eye is closing. That makes the whole eye feel connected, rather than having only the eyelid slide.

This is what the blink actually looks like. (To make it easier to see, the GIF pauses after each blink before repeating.)

![A blink that closes fast and opens slowly](/images/kuri-animation-design/kuri-blink.gif)

Below is a single blink (230 ms) laid out at intervals of about 1/60 of a second.

![A filmstrip of the blink at intervals of 1/60 of a second](/images/kuri-animation-design/kuri-blink-filmstrip.png)

### The interval between blinks

If it blinked at the same interval every time, the regular rhythm would stand out. So I draw the interval from an exponential distribution that starts at 2.2 seconds, and give it a 12% chance of blinking twice in a row.

## Designing sleep

### Getting drowsy before falling asleep

When it falls asleep, its eyelids don't close all the way in one go. They grow heavy, lift once, and then close. I added this moment before it drops off to suit its half-closed eyes and easygoing personality.

The whole eyelid animation takes 1.7 seconds. The eyelids close about 55% of the way in the first 40% of the time, lift back to 20% closed at the 60% mark (so the eyes are about 80% open again), and then close completely. I used `--ease-doze` for the part where they lift and `--ease-drift-off` for the final close, so that the closing isn't monotonous.

Before it falls asleep, its gaze returns to the front, and while it's asleep it doesn't follow the pointer. Right after its eyes close, the body widens and flattens a little, as if it has gone limp.

![The mascot lifting its eyelids once before falling asleep](/images/kuri-animation-design/kuri-sleep.gif)

### How fast it wakes up

It falls asleep slowly, but when it wakes up, its eyes open quickly, in 160 ms. If you click it while it's asleep, it opens its eyes and jumps, and after a while it falls asleep again. I wanted a clear contrast between how gently it drifts off and how quickly it reacts to a click.

## Designing the jump

### Anticipation and landing

The jump is a 620 ms animation that goes through eight key poses. The mascot crouches before jumping, takes off, passes the apex, falls, squashes on landing, and then returns to its original shape.

Besides moving up and down, it stretches vertically at takeoff and squashes flat and wide on landing, which gives it a sense of weight. To avoid extreme changes in area, I kept the area ratio, the product of `scaleX` and `scaleY`, between 0.94 and 1.06.

Here are the eight poses side by side.

![The eight key poses of the jump](/images/kuri-animation-design/kuri-jump-key-poses.png)
*From left: rest, anticipation, takeoff, apex, fall, landing, rebound, rest*

### The path through the air and easing

In the air, I calculate the keyframes from a parabola and interpolate linearly between them. The parabola itself already includes slowing down on the way up and speeding up on the way down, so adding easing that slows down near the apex on top of it can make the hang time feel too long. That's why the airborne part has no extra easing.

I only apply easing to the parts where the ground exerts a force, such as the crouch and push-off before the jump and the rebound after landing.

### Speed around takeoff

If you create the push-off and the movement through the air separately, the speed can change abruptly where they meet. So I adjusted the final speed of the push-off to flow smoothly into the initial speed in the air.

Specifically, I increased the distance the body rises during the push-off from 0.16 to 0.24 times the jump height, and also adjusted the final speed of `--ease-push` to match. By combining distance and easing, I could tune how much it accelerates within the same amount of time.

Measured frame by frame, the ratio between the speeds before and after takeoff went from 1.62 to 1.11.

Here are the jumps before and after the adjustment, as GIFs that play in 20 ms steps. The movement is short, so the difference may be hard to see at normal speed. I use the GIFs to check the overall impression, and check the speed difference at the boundary with the curves and measurements described later.

![The jump before adjusting the push-off and takeoff speed](/images/kuri-animation-design/kuri-jump-before.gif)
*Before*

![The jump after adjusting the push-off and takeoff speed](/images/kuri-animation-design/kuri-jump-after.gif)
*After*

I still feel that the push-off before the jump doesn't come across strongly enough. I'd like to improve it a little more so that it looks like it's really pushing off the ground.

## Combining movements

### Entrance

At the top of the page, it pokes its head up from below a horizontal line, overshoots a little, and then lands. The entrance animation takes 540 ms.

![The mascot poking its head up from below the line and landing](/images/kuri-animation-design/kuri-enter.gif)

### Priority

If following the pointer and breathing overlap with a jump, the movement I want to show gets lost in the clutter. To keep the movements clear, I set the following priorities.

1. Entrance and jump
2. Blink
3. Gaze
4. Breathing and looking around

During the entrance and jumps, the lower-priority movements stop. Usually its eyes react to you, and when it jumps, you can focus on the action of the whole body.

### Reduced motion

When `prefers-reduced-motion: reduce` is set, breathing, looking around, following the pointer, the entrance, and jumps are all turned off. Clicking the sleeping mascot also behaves differently: it opens its eyes without jumping and then goes back to sleep.

## How I check the animations

Alongside designing the movements, I set up a way to check them objectively. So that I can keep comparing the spots that bother me, I have Playwright scripts that capture frames one at a time and take measurements.

### What I look at, in order

I first watch a movement at normal speed to get the overall impression, and then break it down into poses and paths.

| Step | What to check |
| --- | --- |
| Normal speed | The impression of the character, the speed of the movement, and the pauses |
| Key poses | Whether the important poses, such as anticipation and landing, are readable |
| Silhouette | How the movements of the body and the eyes each look |
| Onion skin[^4] | Spacing and paths, by overlaying neighboring frames |
| Velocity curves | How position, scale, and velocity change over time |

Below are two versions, one with only the body and one with the body faded so that the eyes stand out. They let me check when the body and the eyes each move.

![Key poses with only the body, and with the body faded to show the eyes](/images/kuri-animation-design/kuri-jump-silhouette.png)
*Top: only the body (eyes hidden). Bottom: the eyes (body made translucent)*

### Reading the curves

Even if I get the feeling that an animation sped up for an instant, it's hard to spot the exact frame by eye alone. Plotting position and velocity along a time axis shows me where the change happens.

Below are the curves for position, velocity, and scale during a jump. The horizontal axis is time, with the start at the left edge and the end, at 620 ms, at the right. The ones to look at are the vertical position in blue and the vertical velocity in purple.

![Curves for position, velocity, and scale during the jump](/images/kuri-animation-design/kuri-jump-curves.en.png)
*The dots are about 1/60 of a second apart. Each line has its own vertical scale, so look at how each value changes instead of comparing heights or swings between lines*

In SVG coordinates, down is positive, so the lower the blue line goes, the higher the mascot is on screen. The bottom of the blue line, near the center, is the apex of the jump.

It's the same for the purple velocity line: moving up the screen is negative, and falling is positive. After takeoff, the stretch where the purple line climbs back toward zero (the level where it starts at the left edge) shows the rise slowing down, and the stretch where it continues above that level shows the fall speeding up under gravity. The line changes suddenly at landing because hitting the ground stops the fall.

What I want to check here isn't whether the whole curve is smooth, because there are places, such as the landing, where the velocity should change suddenly. What matters is finding unintended sudden changes in velocity where things should connect smoothly, such as the transition from the push-off into the air.

This chart is for comparing the shape of the changes. I check the exact speed ratios, and whether they pass, with the measurements below.

### What I check with numbers

Besides looking at the animation, I also use objective numbers to check things like ground contact and changes in speed. These are the criteria I set to suit this mascot's size and movements.

| Item | Criterion |
| --- | --- |
| Ground contact | While it's on the ground, it shifts vertically by 0.5 CSS px or less |
| Area | The area ratio from scaling (scaleX × scaleY) is 0.94 to 1.06 |
| Landing | Its downward speed keeps increasing over the last 4 frames before landing |
| Takeoff | The ratio between the speeds of the frames before and after takeoff is 1.6 or less |
| Blink | At least 2 frames partway through closing, and 1 to 2 frames fully closed |

I pause the animation from Playwright and set the time with the Web Animations API's `currentTime`[^5] to capture and measure the pose in each frame. I tuned the movements until they met these criteria.

## Closing thoughts

Even with the same single SVG, the impression a character gives changes a lot depending on which parts you move, how fast you move them, and where you stop them. Settling on "relaxed body, quick eyes" gave me a basis for deciding how to set up each movement.

## References

You can play the mascot's current movements in the design system catalog (in Japanese).

<https://kjr020.dev/design-system/foundations/#motion>

[^1]: The speed of a large saccade (an eye movement that quickly shifts the gaze) can exceed 500 degrees per second, and saccades are said to typically last 20 to 100 ms. Sushant Puri, Aasef G Shaikh, "[Basic and translational neuro-ophthalmology of visually guided saccades: disorders of velocity](https://pmc.ncbi.nlm.nih.gov/articles/PMC6377082/)," Expert Review of Ophthalmology, 2017 (checked October 2026)
[^2]: The strength of the damping, expressed as a multiple of critical damping, which stops the movement in the shortest time without overshooting. With stiffness k, damping c, and mass m, it's c / (2√(km)). Below 1, the movement overshoots and oscillates as it comes to a stop. At 1, it stops in the shortest time without overshooting. [Damped Oscillations - OpenStax](https://openstax.org/books/university-physics-volume-1/pages/15-5-damped-oscillations) (checked October 2026)
[^3]: A study that optically measured spontaneous blinking in healthy adults reported that, in every participant, the eyelids closed 40 to 47% faster than they opened. Sforza C, et al., "[Spontaneous blinking in healthy persons: an optoelectronic study of eyelid motion](https://pubmed.ncbi.nlm.nih.gov/18565090/)," Ophthalmic & Physiological Optics, 2008 (checked October 2026)
[^4]: An animation technique that shows several frames at once, layered translucently. It's used to compare neighboring poses and their spacing. [Onion Skin Docker - Krita Manual](https://docs.krita.org/en/reference_manual/dockers/onion_skin.html) (checked October 2026)
[^5]: `Animation.currentTime` is a property for getting and setting an animation's current time in milliseconds, whether it's playing or paused. [Animation: currentTime property](https://developer.mozilla.org/en-US/docs/Web/API/Animation/currentTime) (checked October 2026)
[^6]: An API that asks the browser to call a callback before the next repaint. To keep the movement going, you schedule the next call inside the callback. [Window: requestAnimationFrame() method - MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) (checked October 2026)
