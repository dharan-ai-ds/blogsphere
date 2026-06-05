import { useEffect, useId, useRef, useState } from "react";

export function FlickeringGrid({
  squareSize = 4,
  gridGap = 6,
  flickerChance = 0.05,
  color = "#6B7280",
  maxOpacity = 0.2,
  className,
}) {
  const canvasRef = useRef(null);
  const id = useId();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animFrame;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const cols = () => Math.ceil(canvas.width / (squareSize + gridGap));
    const rows = () => Math.ceil(canvas.height / (squareSize + gridGap));

    let opacities = Array.from({ length: cols() * rows() }, () => Math.random() * maxOpacity);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const c = cols(), r = rows();
      opacities = opacities.map(op => {
        if (Math.random() < flickerChance) return Math.random() * maxOpacity;
        return op;
      });
      for (let i = 0; i < c; i++) {
        for (let j = 0; j < r; j++) {
          const idx = i * r + j;
          ctx.fillStyle = color;
          ctx.globalAlpha = opacities[idx] || 0;
          ctx.fillRect(i * (squareSize + gridGap), j * (squareSize + gridGap), squareSize, squareSize);
        }
      }
      animFrame = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(animFrame);
      window.removeEventListener("resize", resize);
    };
  }, [squareSize, gridGap, flickerChance, color, maxOpacity]);

  return <canvas ref={canvasRef} className={className} style={{ width: "100%", height: "100%" }} />;
}
