'use client';

import { useEffect } from "react";

// Scroll animation for the home page. Without JavaScript or with "reduce motion", the page is simply static.
// Mark up content with data-reveal (rises in), data-reveal-group (children rise in one after another)
// or data-slide="left|right" (slides in as you scroll).
export function HomeScrollStory() {
    useEffect(() => {
        let cancelled = false;
        let revert: (() => void) | undefined;

        (async () => {
            const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
            if (cancelled) return;
            gsap.registerPlugin(ScrollTrigger);

            const media = gsap.matchMedia();
            media.add("(prefers-reduced-motion: no-preference)", () => {
                // Leave anything already on screen alone, so it does not blink
                const isBelow = (el: Element) => el.getBoundingClientRect().top > window.innerHeight;
                const all = (selector: string) => gsap.utils.toArray<HTMLElement>(selector).filter(isBelow);

                for (const el of all("[data-reveal]")) {
                    gsap.from(el, {
                        opacity: 0,
                        y: 32,
                        duration: 0.7,
                        ease: "power3.out",
                        clearProps: "all",
                        scrollTrigger: { trigger: el, start: "top 88%", once: true },
                    });
                }
                for (const group of all("[data-reveal-group]")) {
                    gsap.from(group.children, {
                        opacity: 0,
                        y: 40,
                        duration: 0.6,
                        stagger: 0.08,
                        ease: "power3.out",
                        clearProps: "all",
                        scrollTrigger: { trigger: group, start: "top 85%", once: true },
                    });
                }
                for (const el of all("[data-slide]")) {
                    gsap.from(el, {
                        opacity: 0.2,
                        x: el.dataset.slide === "left" ? -64 : 64,
                        ease: "none",
                        scrollTrigger: { trigger: el, start: "top 95%", end: "top 45%", scrub: 0.5 },
                    });
                }
            });
            revert = () => media.revert();
        })();

        return () => {
            cancelled = true;
            revert?.();
        };
    }, []);

    return null;
}
