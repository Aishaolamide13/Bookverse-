"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Icon } from "./Icon";

const SLIDES = [
  {
    image: "/img/onboarding-discover.webp",
    alt: "A reader settles into a burgundy armchair with tea, a brass lamp and stacks of books",
    step: "Step one · Discover",
    title: "A shelf that knows your taste.",
    body: "Browse hand-picked rooms by mood, genre and author. Read a free sample in the browser before you spend a naira.",
    points: ["Free samples in every paid book", "Recommendations that learn as you read", "Filter by genre, rating and price"],
  },
  {
    image: "/img/onboarding-voice.webp",
    alt: "A reader writes a review with a fountain pen while rating cards float around them",
    step: "Step two · Your voice",
    title: "Say what the story did to you.",
    body: "Rate, review and keep a private reading journal. Writers see honest notes from real readers, not a scoreboard.",
    points: ["Ratings and written reviews", "Private notes on every chapter", "Reading goals and streaks"],
  },
  {
    image: "/img/onboarding-community.webp",
    alt: "Three friends share books in a reading nook, one reading on a tablet and one with headphones",
    step: "Step three · Company",
    title: "Reading is better in company.",
    body: "Join a reading room, meet local readers and attend events. Authors can also bring their own circle with them.",
    points: ["Rooms in your city or online", "Live events and group reads", "Message readers and writers directly"],
  },
];

export function Onboarding() {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const startX = useRef<number | null>(null);
  const last = SLIDES.length - 1;

  const go = (next: number) => setIndex(Math.max(0, Math.min(last, next)));

  return (
    <div
      className="onboard"
      role="group"
      aria-roledescription="carousel"
      aria-label="How BookVerse works"
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(index + 1);
        if (event.key === "ArrowLeft") go(index - 1);
      }}
    >
      <div className="onboard-shell">
        <div
          className="onboard-viewport"
          onTouchStart={(event) => {
            startX.current = event.touches[0].clientX;
          }}
          onTouchMove={(event) => {
            if (startX.current === null) return;
            setDrag(event.touches[0].clientX - startX.current);
          }}
          onTouchEnd={() => {
            if (Math.abs(drag) > 48) go(index + (drag < 0 ? 1 : -1));
            setDrag(0);
            startX.current = null;
          }}
        >
          <div
            className="onboard-track"
            style={{ transform: `translateX(calc(${-index * 100}% + ${drag}px))` }}
          >
            {SLIDES.map((slide, i) => (
              <article
                key={slide.step}
                className={`onboard-slide${i === index ? " current" : ""}`}
                aria-hidden={i !== index}
              >
                <div className="onboard-art">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={slide.image} alt={slide.alt} loading={i === 0 ? "eager" : "lazy"} />
                </div>
                <div className="onboard-copy">
                  <span className="onboard-step">{slide.step}</span>
                  <h2>{slide.title}</h2>
                  <p>{slide.body}</p>
                  <ul className="onboard-points">
                    {slide.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="onboard-bar">
          <button
            type="button"
            className="onboard-arrow"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label="Previous step"
          >
            <Icon name="arrow" size={15} style={{ transform: "rotate(180deg)" }} />
          </button>

          <div className="onboard-dots">
            {SLIDES.map((slide, i) => (
              <button
                key={slide.step}
                type="button"
                className={`onboard-dot${i === index ? " active" : ""}`}
                aria-label={`Go to ${slide.step}`}
                aria-current={i === index}
                onClick={() => go(i)}
              />
            ))}
          </div>

          {index === last ? (
            <Link href="/register" className="btn btn-sm btn-gold">
              Get started <Icon name="arrow" size={14} />
            </Link>
          ) : (
            <button type="button" className="btn btn-sm" onClick={() => go(index + 1)}>
              Next step <Icon name="arrow" size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="onboard-foot">
        <span className="tiny muted">
          Step {index + 1} of {SLIDES.length}
        </span>
        <Link href="/discover" className="tiny muted">
          Skip the tour
        </Link>
      </div>
    </div>
  );
}
