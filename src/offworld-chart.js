// Outland and Argus charts use illustrated perspective. Use a single reveal
// of the source chart around those fragments instead of its rectangular page.
export function softenOffworldChart(image, world) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const center = world === 'draenor' ? [.53, .46] : [.51, .5];
  context.save();
  context.scale(canvas.width, canvas.height);
  context.translate(...center);
  context.scale(world === 'argus' ? .68 : .69, world === 'draenor' ? .64 : .67);
  const fade = context.createRadialGradient(0, 0, .61, 0, 0, 1);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(.48, '#fffe');
  fade.addColorStop(1, '#fff0');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = fade;
  context.fillRect(-2, -2, 4, 4);
  context.restore();
  return canvas;
}
