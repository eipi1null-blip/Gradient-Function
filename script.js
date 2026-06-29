(function () {
  "use strict";

  const canvas = document.getElementById("graph");
  const ctx = canvas.getContext("2d");
  const adjustMode = document.getElementById("adjustMode");
  const moveMode = document.getElementById("moveMode");
  const resetButton = document.getElementById("resetButton");
  const slopeOutput = document.getElementById("slopeOutput");

  const bounds = { xMin: -0.9, xMax: 4.9, yMin: -1.5, yMax: 1.5 };
  const defaultHandles = [
    { x: -0.15, y: -0.08 },
    { x: 0.7, y: -0.58 },
    { x: 2.1, y: 0.18 },
    { x: 3.95, y: -0.12 }
  ];

  let handles = defaultHandles.map((point) => ({ ...point }));
  let moveX = defaultHandles[0].x;
  let derivativeDots = [];
  let activeDrag = null;
  let pixelRatio = 1;
  let plot = null;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * pixelRatio));
    canvas.height = Math.max(1, Math.round(rect.height * pixelRatio));
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    draw();
  }

  function updatePlot() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const margin = {
      left: Math.max(44, Math.min(86, width * 0.17)),
      right: Math.max(28, width * 0.035),
      top: Math.max(24, height * 0.04),
      bottom: Math.max(24, height * 0.06)
    };
    plot = {
      width,
      height,
      left: margin.left,
      right: width - margin.right,
      top: margin.top,
      bottom: height - margin.bottom
    };
  }

  function toScreen(point) {
    const xScale = (plot.right - plot.left) / (bounds.xMax - bounds.xMin);
    const yScale = (plot.bottom - plot.top) / (bounds.yMax - bounds.yMin);
    return {
      x: plot.left + (point.x - bounds.xMin) * xScale,
      y: plot.bottom - (point.y - bounds.yMin) * yScale
    };
  }

  function fromScreen(point) {
    const xScale = (plot.right - plot.left) / (bounds.xMax - bounds.xMin);
    const yScale = (plot.bottom - plot.top) / (bounds.yMax - bounds.yMin);
    return {
      x: bounds.xMin + (point.x - plot.left) / xScale,
      y: bounds.yMin + (plot.bottom - point.y) / yScale
    };
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lagrangeBasis(i, x) {
    let result = 1;
    for (let j = 0; j < handles.length; j += 1) {
      if (j !== i) {
        result *= (x - handles[j].x) / (handles[i].x - handles[j].x);
      }
    }
    return result;
  }

  function curveY(x) {
    return handles.reduce((sum, point, index) => sum + point.y * lagrangeBasis(index, x), 0);
  }

  function slopeAt(x) {
    const h = 0.0005;
    const left = curveY(x - h);
    const right = curveY(x + h);
    return (right - left) / (2 * h);
  }

  function addDerivativeDot(x) {
    const dot = { x, y: slopeAt(x) };
    const previous = derivativeDots[derivativeDots.length - 1];
    if (!previous || Math.hypot(previous.x - dot.x, previous.y - dot.y) > 0.025) {
      derivativeDots.push(dot);
    }
  }

  function drawAxes() {
    const axis = "#3d3f45";
    const zero = toScreen({ x: 0, y: 0 });
    ctx.save();
    ctx.strokeStyle = axis;
    ctx.fillStyle = axis;
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(plot.left, zero.y);
    ctx.lineTo(plot.right, zero.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(zero.x, plot.bottom);
    ctx.lineTo(zero.x, plot.top + 6);
    ctx.stroke();

    drawArrow(plot.right, zero.y, 0);
    drawArrow(zero.x, plot.top + 6, -Math.PI / 2);

    ctx.font = "700 24px Georgia, serif";
    ctx.fillText("x", plot.right - 22, zero.y - 12);
    ctx.fillText("y", zero.x + 14, plot.top + 34);
    ctx.font = "700 18px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let x = 0; x <= 4; x += 1) {
      const tick = toScreen({ x, y: 0 });
      ctx.beginPath();
      ctx.moveTo(tick.x, zero.y);
      ctx.lineTo(tick.x, zero.y + 7);
      ctx.stroke();
      ctx.fillText(String(x), tick.x - (x === 0 ? 12 : 0), zero.y + 10);
    }
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    [-1, 1].forEach((y) => {
      const tick = toScreen({ x: 0, y });
      ctx.beginPath();
      ctx.moveTo(zero.x - 7, tick.y);
      ctx.lineTo(zero.x, tick.y);
      ctx.stroke();
      ctx.fillText(String(y), zero.x - 15, tick.y);
    });
    ctx.restore();
  }

  function drawArrow(x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-18, -8);
    ctx.lineTo(-18, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCurve() {
    ctx.save();
    ctx.strokeStyle = "#6078b9";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= 360; i += 1) {
      const x = bounds.xMin + (i / 360) * (bounds.xMax - bounds.xMin);
      const screen = toScreen({ x, y: curveY(x) });
      if (i === 0) {
        ctx.moveTo(screen.x, screen.y);
      } else {
        ctx.lineTo(screen.x, screen.y);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawDerivativeTrace() {
    ctx.save();
    ctx.fillStyle = "rgba(101, 64, 164, 0.72)";
    derivativeDots.forEach((dot) => {
      const screen = toScreen(dot);
      if (screen.y < plot.top - 20 || screen.y > plot.bottom + 20) {
        return;
      }
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawTangent(x, y, slope) {
    const x1 = bounds.xMin;
    const x2 = bounds.xMax;
    const y1 = y + slope * (x1 - x);
    const y2 = y + slope * (x2 - x);
    const p1 = toScreen({ x: x1, y: y1 });
    const p2 = toScreen({ x: x2, y: y2 });
    ctx.save();
    ctx.setLineDash([10, 9]);
    ctx.strokeStyle = "#7a7d82";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.restore();
  }

  function drawPoint(point, fill, radius, halo) {
    const screen = toScreen(point);
    ctx.save();
    if (halo) {
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, radius + 18, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(238, 51, 72, 0.16)";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(238, 51, 72, 0.95)";
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(screen.x, screen.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = "#18191d";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawHandles() {
    if (!adjustMode.checked) {
      return;
    }
    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = "rgba(238, 51, 72, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    handles.forEach((point, index) => {
      const screen = toScreen(point);
      if (index === 0) {
        ctx.moveTo(screen.x, screen.y);
      } else {
        ctx.lineTo(screen.x, screen.y);
      }
    });
    ctx.stroke();
    ctx.restore();
    handles.forEach((point) => drawPoint(point, "#ee3348", 11, false));
  }

  function draw() {
    updatePlot();
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    drawAxes();
    drawDerivativeTrace();
    drawCurve();

    const x = clamp(moveX, bounds.xMin + 0.08, bounds.xMax - 0.08);
    const y = curveY(x);
    const slope = slopeAt(x);
    drawTangent(x, y, slope);
    drawPoint({ x, y }, "#ee3348", 14, true);
    if (derivativeDots.length > 0) {
      drawPoint({ x, y: slope }, "#6540a4", 10, false);
    }
    drawHandles();
    slopeOutput.value = `Slope of tangent: ${slope.toFixed(5)}`;
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function nearestHandle(screenPoint) {
    let nearest = null;
    let nearestDistance = 24;
    handles.forEach((point, index) => {
      const screen = toScreen(point);
      const distance = Math.hypot(screen.x - screenPoint.x, screen.y - screenPoint.y);
      if (distance < nearestDistance) {
        nearest = index;
        nearestDistance = distance;
      }
    });
    return nearest;
  }

  function onPointerDown(event) {
    canvas.setPointerCapture(event.pointerId);
    const screenPoint = pointerPosition(event);
    const graphPoint = fromScreen(screenPoint);
    if (adjustMode.checked) {
      const handleIndex = nearestHandle(screenPoint);
      if (handleIndex !== null) {
        activeDrag = { type: "handle", index: handleIndex };
        return;
      }
    }
    if (moveMode.checked) {
      activeDrag = { type: "move" };
      moveX = clamp(graphPoint.x, bounds.xMin + 0.08, bounds.xMax - 0.08);
      addDerivativeDot(moveX);
      draw();
    }
  }

  function onPointerMove(event) {
    const graphPoint = fromScreen(pointerPosition(event));
    if (!activeDrag) {
      return;
    }
    if (activeDrag.type === "move") {
      moveX = clamp(graphPoint.x, bounds.xMin + 0.08, bounds.xMax - 0.08);
      addDerivativeDot(moveX);
    }
    if (activeDrag.type === "handle") {
      const leftLimit = activeDrag.index === 0 ? bounds.xMin + 0.08 : handles[activeDrag.index - 1].x + 0.2;
      const rightLimit = activeDrag.index === handles.length - 1 ? bounds.xMax - 0.08 : handles[activeDrag.index + 1].x - 0.2;
      handles[activeDrag.index] = {
        x: clamp(graphPoint.x, leftLimit, rightLimit),
        y: clamp(graphPoint.y, bounds.yMin + 0.08, bounds.yMax - 0.08)
      };
      derivativeDots = [];
    }
    draw();
  }

  function onPointerUp(event) {
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    activeDrag = null;
  }

  adjustMode.addEventListener("change", () => {
    if (adjustMode.checked) {
      moveMode.checked = false;
    }
    if (!adjustMode.checked && !moveMode.checked) {
      moveMode.checked = true;
    }
    draw();
  });

  moveMode.addEventListener("change", () => {
    if (moveMode.checked) {
      adjustMode.checked = false;
    }
    if (!adjustMode.checked && !moveMode.checked) {
      adjustMode.checked = true;
    }
    draw();
  });

  resetButton.addEventListener("click", () => {
    handles = defaultHandles.map((point) => ({ ...point }));
    moveX = defaultHandles[0].x;
    derivativeDots = [];
    adjustMode.checked = false;
    moveMode.checked = true;
    draw();
  });

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("resize", resizeCanvas);
  if ("ResizeObserver" in window) {
    new ResizeObserver(resizeCanvas).observe(canvas);
  }

  resizeCanvas();
}());
