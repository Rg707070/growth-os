"use client";

import DomainNode from "./DomainNode";

const domains = [
  {
    id: 1,
    name: "AI",
    x: -220,
    y: -140,
    progress: 72
  },
  {
    id: 2,
    name: "Fitness",
    x: 240,
    y: -100,
    progress: 54
  },
  {
    id: 3,
    name: "Business",
    x: 260,
    y: 160,
    progress: 81
  },
  {
    id: 4,
    name: "Psychology",
    x: -260,
    y: 180,
    progress: 63
  }
];

export default function OrbitMap() {
  return (
    <div className="absolute inset-0">

      {domains.map((domain) => (
        <DomainNode
          key={domain.id}
          domain={domain}
        />
      ))}

    </div>
  );
}