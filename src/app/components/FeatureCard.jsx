"use client";

import { useEffect, useRef, useState } from "react";
import { LuUserCheck, LuShieldCheck, LuLock, LuBuilding2, LuInbox, LuKeyRound } from "react-icons/lu";

const iconMap = {
  "Fluxo de cliente": LuUserCheck,
  "Fluxo de agente": LuShieldCheck,
  "Segurança por padrão": LuLock,
  "Empresa isolada": LuBuilding2,
  "Triagem simples": LuInbox,
  "Convite por código": LuKeyRound,
};

export default function FeatureCard({ title, description, delay = 0, theme = "dark", icon }) {
  const ref = useRef(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  // Animação pulada (reduced motion, sem IntersectionObserver ou fora da tela
  // ao desmontar): o card precisa ficar visível mesmo sem receber a classe.
  const [revealSkipped, setRevealSkipped] = useState(false);
  const IconComponent = iconMap[icon || title] || LuShieldCheck;

  useEffect(() => {
    const element = ref.current;
    if (!element || hasAnimated) return;

    // Respeitar preferência de animação reduzida
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      setRevealSkipped(true);
      setHasAnimated(true);
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          // A classe vai para o <article>, não para o wrapper criado pelo
          // observer: com `entry.target` a animação pegava no wrapper e o card
          // seguia em opacity: 0.
          element.classList.add("animate-reveal");
          setHasAnimated(true);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });

    observer.observe(element);

    return () => {
      if (element) {
        observer.unobserve(element);
      }
    };
  }, [hasAnimated]);

  return (
    <article
      ref={ref}
      data-revealed={hasAnimated ? "true" : "false"}
      className={`hover-lift group h-full rounded-xl border border-border-default bg-surface p-4 sm:p-5 transition-colors duration-200 hover:border-border-strong ${
        revealSkipped ? "" : hasAnimated ? "animate-reveal" : "scroll-reveal"
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-default bg-subtle text-text-primary transition-transform duration-300 group-hover:scale-105">
        <IconComponent size={17} />
      </div>
      <h2 className="text-sm sm:text-base font-bold text-text-primary">{title}</h2>
      <p className="mt-1.5 text-[13px] sm:text-sm leading-relaxed text-text-secondary">
        {description}
      </p>
    </article>
  );
}
