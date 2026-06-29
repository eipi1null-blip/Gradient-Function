# Tangent Gradient Explorer

A dependency-free HTML canvas applet for exploring a curve, tangent line, tangent gradient, and the derivative trace.

## Use

- Tick **Adjust curve** and drag the red handles to reshape the original curve.
- Tick **Move point** and drag across the graph to move the red point along the curve.
- The dashed line is the tangent at the red point.
- As you move the red point, purple dots trace the slope of the tangent as a derivative graph.

## Deploy on GitHub Pages

1. Create a GitHub repository.
2. Add `index.html`, `styles.css`, `script.js`, and this `README.md` to the repository root.
3. In GitHub, open **Settings > Pages**.
4. Set **Source** to **Deploy from a branch**, choose `main`, and choose `/root`.
5. Save. GitHub will publish the applet at the Pages URL shown on that settings page.

Because the applet uses only static files, no build step or package installation is required.
