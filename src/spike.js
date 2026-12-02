// TEMPORARY (T1.1 spike): a test drawing to verify the window is fully
// transparent. Removed in T2.4.
const canvas = document.getElementById('garland');
const ctx = canvas.getContext('2d');

function draw() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);

  ctx.strokeStyle = '#2f5d2f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.lineTo(innerWidth, 3);
  ctx.stroke();

  const colors = ['#e53935', '#43a047', '#1e88e5', '#fdd835', '#fff3c4'];
  for (let x = 40, i = 0; x < innerWidth; x += 80, i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x, 30, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

addEventListener('resize', draw);
draw();
