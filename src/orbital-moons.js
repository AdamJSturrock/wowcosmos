const turn = Math.PI * 2;

export function moonOrbits(id, count) {
  const nathreza = id === 'nathreza';
  return Array.from({ length: count }, (_, index) => {
    const sun = nathreza && index === count - 1;
    const lane = nathreza ? index % 4 : index;
    return {
      sun,
      phase: nathreza ? index * 2.399963 : [.30, 1.39, 2.89, 3.72][index],
      distance: sun ? 1.72 : 1.29 + lane * .105,
      size: sun ? .14 : nathreza ? .054 + (index % 5) * .008 : .106 + (index % 3) * .024,
      speed: (sun ? 23 : 17 + lane * 5) * 1000,
      tilt: .48 + lane * .083,
    };
  });
}

export function projectMoonOrbit(orbit, elapsed, yaw = 0) {
  const angle = orbit.phase + elapsed * turn / orbit.speed + yaw;
  const planeX = Math.cos(angle) * orbit.distance;
  const planeY = Math.sin(angle) * orbit.distance * Math.sin(orbit.tilt);
  const rotation = -.30;
  return {
    x: planeX * Math.cos(rotation) - planeY * Math.sin(rotation),
    y: planeX * Math.sin(rotation) + planeY * Math.cos(rotation),
    z: Math.sin(angle) * Math.cos(orbit.tilt),
  };
}

export function drawOrbitingMoons(canvas, orbits, elapsed, planetRadius, yaw = 0, opaqueCenter = planetRadius) {
  const ctx = canvas.getContext('2d');
  const center = canvas.width / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const projected = orbits.map(orbit => ({ ...orbit, ...projectMoonOrbit(orbit, elapsed, yaw) }))
    .sort((a, b) => a.z - b.z);
  for (const { x, y, z, size, sun } of projected) {
    const px = center + x * planetRadius, py = center + y * planetRadius;
    const radius = (size * planetRadius) * (1 + z * .1);
    ctx.save();
    if (z < 0 && Math.hypot(x, y) * planetRadius < opaqueCenter + radius * 1.8) {
      ctx.beginPath();
      ctx.rect(0, 0, canvas.width, canvas.height);
      ctx.moveTo(center + opaqueCenter, center);
      ctx.arc(center, center, opaqueCenter, 0, turn);
      ctx.clip('evenodd');
    }
    if (sun) {
      const glow = ctx.createRadialGradient(px, py, 0, px, py, radius * 2.3);
      glow.addColorStop(0, '#e4ff98');
      glow.addColorStop(.45, '#aff05ddd');
      glow.addColorStop(1, '#8ae24b00');
      ctx.fillStyle = glow;
      ctx.fillRect(px - radius * 2.3, py - radius * 2.3, radius * 4.6, radius * 4.6);
    }
    const shade = ctx.createRadialGradient(px - radius * .38, py - radius * .42, radius * .03, px, py, radius);
    shade.addColorStop(0, sun ? '#f2ffbf' : '#f5dfaf');
    shade.addColorStop(.49, sun ? '#bcf774' : '#c6b38e');
    shade.addColorStop(1, sun ? '#4c9529' : '#4d445e');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, turn);
    ctx.fill();
    ctx.restore();
  }
}
