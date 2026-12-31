'use client';

import type { PointerEvent, ReactNode } from "react";

const MAX_TILT_DEG = 9;

// Tilts its content in 3D towards the mouse. The resting sway and "reduce motion" handling are in globals.css.
export function Tilt3D({ children }: { children: ReactNode }) {
    const handleMove = (e: PointerEvent<HTMLDivElement>) => {
        if (e.pointerType !== "mouse") return;
        const box = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width - 0.5;
        const y = (e.clientY - box.top) / box.height - 0.5;
        e.currentTarget.style.setProperty("--tilt-x", `${-y * 2 * MAX_TILT_DEG}deg`);
        e.currentTarget.style.setProperty("--tilt-y", `${x * 2 * MAX_TILT_DEG}deg`);
    };

    const handleLeave = (e: PointerEvent<HTMLDivElement>) => {
        e.currentTarget.style.removeProperty("--tilt-x");
        e.currentTarget.style.removeProperty("--tilt-y");
    };

    return (
        <div className="tilt-3d" onPointerMove={handleMove} onPointerLeave={handleLeave}>
            <div className="tilt-3d-card">{children}</div>
        </div>
    );
}
