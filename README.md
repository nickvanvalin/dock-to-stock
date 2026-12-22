# Dock to Stock

**[▶ Play Dock to Stock](https://nickvanvalin.github.io/dock-to-stock/)** in your browser. No download needed.

A playable factory simulator that follows material from the receiving dock to finished goods.

Run an 8-hour shift, change how the plant works, then break things and watch the floor, the line and the shift P&L react.

- **10 plant designs**: lean pull, traditional push, mobile robots, kitting, cross-docking, vendor-managed inventory and more
- **6 missions**: stop the scrap, fix a line running too fast, keep parts moving when the tugger breaks down, and other goals to beat in one shift
- **7 systems to change**: kanban or push, FIFO or LIFO, tugger, forklifts, robots or kit cart, line speed, truck schedule and more
- **6 disruptions**: machine breakdown, late supplier truck, quality spike, operator out, rush order, delivery vehicle down
- **Tap anything on the floor** to learn what it does and what to watch

## Play it

Open `index.html` in any modern browser. Works on desktop and mobile. No install or build step.

New here? Open the **Missions** tab and start with **First shift**. Use the 8x button to finish a shift in about a minute.

## How it was built

Built with Claude as an AI pair programmer. Plain HTML, CSS and JavaScript with the Canvas API for graphics and the Web Audio API for sound, so there are no outside code libraries or image files.

This is a teaching model with illustrative numbers. It does not depict any real company's plant.

The `.claude/` folder holds a small agent setup for changes: a manager that plans the work, a **coder** agent that makes the change, and a **tester** agent that checks it and can't edit code itself.
