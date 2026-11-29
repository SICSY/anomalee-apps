import { useEffect } from "react";
import { gsap, registerGsap, ScrollTrigger } from "@/lib/gsap";
import { getScenePreset, sceneState, triggerCupStir, type SceneKey } from "@/lib/sceneState";
import { clamp } from "@/lib/utils";

const isMobileViewport = () => window.matchMedia("(max-width: 767px)").matches;

const isInteractiveTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return Boolean(target.closest("a, button, input, textarea, select, iframe, [data-no-drag]"));
};

export function SceneScrollController() {
  useEffect(() => {
    registerGsap();

    let activeKey: SceneKey = "hero";
    let resizeFrame = 0;
    let dragStartX = 0;
    let dragStartY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let draggedDistance = 0;

    const applyPreset = (key: SceneKey, duration = 1.2) => {
      activeKey = key;
      sceneState.activeSection = key;
      const preset = getScenePreset(key, isMobileViewport());
      const { bgTop, bgBottom, glow, ...numeric } = preset;

      sceneState.bgTop = bgTop;
      sceneState.bgBottom = bgBottom;
      sceneState.glow = glow;

      const isFooterBrake = key === "location";
      gsap.to(sceneState, {
        ...numeric,
        duration: isFooterBrake ? Math.max(duration, 1.55) : duration,
        ease: isFooterBrake ? "back.out(1.65)" : "power2.inOut",
        overwrite: "auto",
      });

      if (isFooterBrake) {
        triggerCupStir(0.75);
      }
    };

    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-scene]"));

    const triggers = sections
      .map((element) => {
        const key = element.dataset.scene as SceneKey | undefined;
        if (!key) {
          return null;
        }

        return ScrollTrigger.create({
          trigger: element,
          start: "top 65%",
          end: "bottom 35%",
          onEnter: () => applyPreset(key),
          onEnterBack: () => applyPreset(key),
        });
      })
      .filter((trigger): trigger is ScrollTrigger => Boolean(trigger));

    const velocityTrigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        sceneState.velocity = self.getVelocity();
      },
    });

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || isInteractiveTarget(event.target)) {
        return;
      }
      sceneState.isDragging = true;
      dragStartX = event.clientX;
      dragStartY = event.clientY;
      lastDragX = event.clientX;
      lastDragY = event.clientY;
      draggedDistance = 0;
    };

    const onPointerMove = (event: PointerEvent) => {
      sceneState.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointerY = (event.clientY / window.innerHeight) * 2 - 1;

      if (sceneState.isDragging) {
        const dx = event.clientX - lastDragX;
        const dy = event.clientY - lastDragY;
        draggedDistance += Math.hypot(dx, dy);
        lastDragX = event.clientX;
        lastDragY = event.clientY;

        sceneState.dragRotY = clamp(sceneState.dragRotY + dx * 0.0085, -1.6, 1.6);
        sceneState.dragRotX = clamp(sceneState.dragRotX + dy * 0.0055, -0.55, 0.55);
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!sceneState.isDragging) {
        return;
      }
      sceneState.isDragging = false;
      const totalMoved = Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY);
      // A quick tap/click on empty 3D space stirs the drink
      if (totalMoved < 6 && draggedDistance < 6 && !isInteractiveTarget(event.target)) {
        triggerCupStir(1.0);
      }
    };

    const onResize = () => {
      window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(() => applyPreset(activeKey, 0.6));
    };

    const onRefresh = () => applyPreset(activeKey, 0);

    applyPreset("hero", 0.8);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("resize", onResize);
    ScrollTrigger.addEventListener("refresh", onRefresh);

    return () => {
      window.cancelAnimationFrame(resizeFrame);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("resize", onResize);
      ScrollTrigger.removeEventListener("refresh", onRefresh);
      gsap.killTweensOf(sceneState);
      triggers.forEach((trigger) => trigger.kill());
      velocityTrigger.kill();
    };
  }, []);

  return null;
}
