// 🎮 Astro Yazz - Juego Arcade Retro con Power-Ups

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let keys = {};
let bullets = [];
let enemyBullets = [];
let enemies = [];
let stars = [];
let powerUps = []; // 🎁 nuevos power-ups

// 🚀 Parámetros estándar (modo único, fácil)
let player = { x: 180, y: canvas.height - 60, width: 50, height: 20, speed: 3 };
let score = 0;
let level = 1;
lives = 10; // número inicial de vidas
document.getElementById("lives").textContent = "Vidas: " + lives;
let enemyDirection = 1;
let gameOver = false;
let levelUp = false;
let powerUpMultiplier = 1;    // multiplicador por power-ups consecutivos

// 🔧 Parámetros fijos de dificultad
let enemySpeedBoost = 0.6;     // enemigos lentos al inicio
let enemyShootRate = 0.001;    // disparan poco
let playerBulletSpeed = 6;     // disparos rápidos
let enemyBulletSpeed = 2;      // balas enemigas lentas
let powerUpFallSpeed = 1;      // caída lenta de power-ups

// 🚀 Iniciar juego desde pantalla de inicio
document.getElementById("startBtn").addEventListener("click", () => {
  document.getElementById("startScreen").style.display = "none";
  restartGame();
  update();
});

// 🏆 High Score (Ranking local)
let highScore = localStorage.getItem("highScore") || 0;
document.getElementById("highScore").textContent = "High Score: " + highScore;

// Estados de power-ups
let hasShield = false;
let tripleShot = false;

// 🎶 Música retro dinámica y efectos
let bgMusic = null;

const musicTracks = {
  low: new Audio("music_low.mp3"),     // tranquila (niveles 1–3)
  mid: new Audio("music_mid.mp3"),     // rápida (niveles 4–6)
  high: new Audio("music_high.mp3")    // intensa (niveles 7+)
};

// 🔊 Sonidos especiales
const sfx = {
  powerUp: new Audio("sfx_powerup.wav"),
  explosion: new Audio("sfx_explosion.wav"),
  shoot: new Audio("sfx_shoot.mp3")
};

// Configuración para loop y volumen
Object.values(musicTracks).forEach(track => {
  track.loop = true;
  track.volume = 0.5;
});
Object.values(sfx).forEach(sound => {
  sound.volume = 0.7;
});

// 🎶 Cambiar música según nivel
function updateMusic(level) {
  let newTrack;

  if (level <= 3) newTrack = musicTracks.low;
  else if (level <= 6) newTrack = musicTracks.mid;
  else newTrack = musicTracks.high;

  // ✅ Solo cambiar si es diferente a la actual
  if (bgMusic !== newTrack) {
    if (bgMusic) {
      bgMusic.pause();
      bgMusic.currentTime = 0;
    }
    bgMusic = newTrack;
    bgMusic.play();
  }
}

// 🎮 Controles
document.addEventListener("keydown", e => {
  if (e.key === " ") e.preventDefault(); // evitar scroll
  keys[e.key] = true;
});
document.addEventListener("keyup", e => keys[e.key] = false);

// 🌌 Fondo dinámico por nivel
function getBackgroundColor(level) {
  if (level % 3 === 1) return "#220033"; // púrpura estrellado
  if (level % 3 === 2) return "#001133"; // azul cósmico
  return "#000000"; // negro clásico
}

// 🌌 Estrellas de fondo
function createStars() {
  stars = Array.from({ length: 50 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: 1 + Math.random() * 2
  }));
}

function drawStars() {
  ctx.fillStyle = getBackgroundColor(level);
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#fff";
  stars.forEach(s => {
    ctx.fillRect(s.x, s.y, s.size, s.size);
    s.y += 0.5;
    if (s.y > canvas.height) {
      s.y = 0;
      s.x = Math.random() * canvas.width;
    }
  });
}

// 🌌 Nebulosas y planetas en niveles altos
function drawAtmosphere() {
  // Nebulosa a partir del nivel 5
  if (level >= 5) {
    let gradient = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, 50,
      canvas.width / 2, canvas.height / 2, 300
    );
    gradient.addColorStop(0, "rgba(128,0,255,0.3)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Planeta a partir del nivel 7
  if (level >= 7) {
    ctx.fillStyle = "#3344aa";
    ctx.beginPath();
    ctx.arc(120, 150, 60, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ✨ Partículas de explosión
let particles = [];

function createExplosion(x, y, color = "#ffcc00") {
  for (let i = 0; i < 15; i++) {
    particles.push({
      x, y,
      dx: (Math.random() - 0.5) * 4,
      dy: (Math.random() - 0.5) * 4,
      life: 30,
      color
    });
  }
}
function updateParticles() {
  particles.forEach(p => {
    p.x += p.dx;
    p.y += p.dy;
    p.life--;
  });
  particles = particles.filter(p => p.life > 0);
}

function drawParticles() {
  particles.forEach(p => {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 2, 2);
  });
}

// 🏆 Actualizar marcador y High Score
function updateScoreDisplay() {
  document.getElementById("score").textContent = "Puntos: " + score;

  if (score > highScore) {
    highScore = score;
    localStorage.setItem("highScore", highScore);
    document.getElementById("highScore").textContent = "High Score: " + highScore;
  }
}

// ✨ Animaciones retro HUD
function flashLevel() {
  let levelEl = document.getElementById("level");
  levelEl.classList.add("flash");
  setTimeout(() => levelEl.classList.remove("flash"), 1000);
}

function flashLives() {
  let livesEl = document.getElementById("lives");
  livesEl.classList.add("flashGreen");
  setTimeout(() => livesEl.classList.remove("flashGreen"), 1000);
}

// 👾 Crear enemigos según nivel
function createEnemies(level) {
  enemies = [];

  // 🌀 Mini‑jefe cada 3 niveles (a partir del 6)
  if (level > 3 && level % 3 === 0) {
    enemies.push({
      x: canvas.width / 2 - 40,
      y: 100,
      width: 80,
      height: 60,
      hp: 5,              // vida extra del jefe
      isBoss: true,       // marca especial
      canShoot: true      // jefes siempre disparan
    });

  } else if (level === 1) {
    // Rectángulo clásico (enemigos no disparan aún)
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        enemies.push({
          x: 60 + col * 50,
          y: 50 + row * 40,
          width: 30,
          height: 20,
          hp: 1,
          isBoss: false,
          canShoot: false // 🔧 nivel 1 aún no disparan
        });
      }
    }

  } else if (level === 2) {
    // Triángulo (enemigos no disparan aún)
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col <= row; col++) {
        enemies.push({
          x: 150 + col * 40 - row * 20,
          y: 50 + row * 40,
          width: 30,
          height: 20,
          hp: 1,
          isBoss: false,
          canShoot: false // 🔧 nivel 2 aún no disparan
        });
      }
    }

  } else if (level === 3) {
    // Círculo clásico (enemigos ya disparan)
    let centerX = canvas.width / 2;
    let centerY = 200;
    let radius = 100;
    for (let i = 0; i < 12; i++) {
      let angle = (i / 12) * 2 * Math.PI;
      enemies.push({
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
        width: 30,
        height: 20,
        hp: 1,
        isBoss: false,
        canShoot: true // 🔧 desde nivel 3 ya disparan
      });
    }

  } else if (level === 4) {
    // Trapecio
    for (let row = 0; row < 4; row++) {
      let cols = 6 + row;
      for (let col = 0; col < cols; col++) {
        enemies.push({
          x: 40 + col * 40,
          y: 50 + row * 40,
          width: 30,
          height: 20,
          hp: 1,
          isBoss: false,
          canShoot: true // 🔧 a partir de nivel 3 ya disparan
        });
      }
    }

  } else if (level === 5) {
    // Corazón aproximado
    let heartCoords = [
      [200, 100], [180, 120], [220, 120],
      [160, 140], [240, 140],
      [180, 160], [220, 160],
      [200, 180]
    ];
    heartCoords.forEach(([x, y]) => {
      enemies.push({
        x, y,
        width: 30,
        height: 20,
        hp: 1,
        isBoss: false,
        canShoot: true
      });
    });

  } else {
    // Niveles > 5: aleatorio con margen
    for (let i = 0; i < 12; i++) {
      enemies.push({
        x: 40 + Math.random() * (canvas.width - 80), // margen de 40px
        y: 50 + Math.random() * 200,
        width: 30,
        height: 20,
        hp: 1,
        isBoss: false,
        canShoot: true
      });
    }
  }
}
// ✨ Estado de parpadeo retro del jugador
let playerHit = false;
let hitTimer = 0;

function drawPlayer() {
  if (playerHit) {
    hitTimer--;
    if (hitTimer % 10 < 5) {
      // ✨ Dibujar con transparencia para efecto de parpadeo
      ctx.globalAlpha = 0.4;
    }
    if (hitTimer <= 0) {
      playerHit = false;
    }
  }

  ctx.fillStyle = hasShield ? "#00ff00" : "#00ffcc";
  ctx.fillRect(player.x, player.y, player.width, player.height);

  // Resetear transparencia
  ctx.globalAlpha = 1.0;
}

// 👾 Dibujar enemigos
function drawEnemies() {
  enemies.forEach(e => {
    if (e.isBoss) {
      ctx.fillStyle = "#9900ff"; // púrpura para mini‑jefe
      ctx.fillRect(e.x, e.y, e.width, e.height);
    } else {
      ctx.fillStyle = "#ff0066"; // enemigos normales
      ctx.fillRect(e.x, e.y, e.width, e.height);
    }
  });
}

// 🔫 Dibujar balas
function drawBullets() {
  ctx.fillStyle = "#ffff00";
  bullets.forEach(b => ctx.fillRect(b.x, b.y, 4, 10));
}
function drawEnemyBullets() {
  ctx.fillStyle = "#ff0000";
  enemyBullets.forEach(b => ctx.fillRect(b.x, b.y, 4, 10));
}

// 🎁 Dibujar power-ups
function drawPowerUps() {
  powerUps.forEach(p => {
    if (p.type === "shield") ctx.fillStyle = "#00ff00"; // verde
    else if (p.type === "triple") ctx.fillStyle = "#ffcc00"; // amarillo
    else if (p.type === "life") ctx.fillStyle = "#ff0000"; // rojo ❤️
    else if (p.type === "bomb") ctx.fillStyle = "#00aaff"; // azul 💥

    ctx.beginPath();
    ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
    ctx.fill();

    // ✨ Borde retro brillante
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

// 🏆 Puntos por kill sin combo, solo multiplicador de power-ups
function awardKillPoints(isBoss) {
  const basePoints = isBoss ? 100 : 10;
  const pointsEarned = basePoints * powerUpMultiplier;

  score += pointsEarned;
  updateScoreDisplay(); // ✅ ahora también actualiza el High Score
}

// 🔫 Actualizar balas del jugador
function updateBullets() {
  // Mover balas hacia arriba
  bullets.forEach(b => b.y -= playerBulletSpeed);

  // Filtrar balas que siguen en pantalla
  bullets = bullets.filter(b => {
    if (b.y <= 0 || b.dead) {
      return false;
    }
    return true;
  });

  // Colisión con enemigos
  bullets.forEach(b => {
    if (b.dead) return; // evita múltiples colisiones en un mismo frame
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (
        b.x < e.x + e.width &&
        b.x + 4 > e.x &&
        b.y < e.y + e.height &&
        b.y + 10 > e.y
      ) {
        b.dead = true; // marca bala como usada
        b.y = -10;

        if (e.isBoss) {
          // 🌀 Mini‑jefe: tiene vida extra
          e.hp--;

          // 🔊 Sonido de explosión reiniciado
          sfx.explosion.currentTime = 0;
          sfx.explosion.play();

          createExplosion(e.x + e.width / 2, e.y + e.height / 2, "#9900ff"); // partículas púrpura

          if (e.hp <= 0) {
            enemies.splice(i, 1);
            awardKillPoints(true); // puntos por boss

            // ✨ Feedback visual extra al derrotar boss
            flashLevel(); // parpadeo dorado en HUD

            // Siempre suelta un power-up al morir
            let type = ["shield", "triple", "life", "bomb"][Math.floor(Math.random() * 4)];
            powerUps.push({ x: e.x + e.width / 2, y: e.y, type });
          }
        } else {
          // 👾 Enemigos normales
          enemies.splice(i, 1);
          awardKillPoints(false); // puntos por enemigo normal

          // 🔊 Sonido de explosión reiniciado
          sfx.explosion.currentTime = 0;
          sfx.explosion.play();

          createExplosion(e.x + e.width / 2, e.y + e.height / 2); // partículas amarillas

          // 🎁 Probabilidad de soltar power-up
          if (Math.random() < 0.15) {
            let rand = Math.random();
            let type;
            if (rand < 0.25) type = "shield";   // 🛡️ escudo
            else if (rand < 0.5) type = "triple"; // 🔫 triple disparo
            else if (rand < 0.75) type = "life";   // ❤️ vida extra
            else type = "bomb";                   // 💥 bomba

            powerUps.push({ x: e.x + e.width / 2, y: e.y, type });
          }
        }
        break; // 🔑 rompe el loop de enemigos, evita doble colisión
      }
    }
  });
}
// 👾 Movimiento enemigos con dificultad progresiva (modo infinito)
function updateEnemies() {
  // Factor base según cantidad de enemigos restantes
  let factor = (1 + (18 - enemies.length) * 0.05) * enemySpeedBoost;

  // Velocidad máxima más alta en modo infinito
  factor = Math.min(factor, 6);

  // Mover enemigos horizontalmente
  enemies.forEach(e => e.x += enemyDirection * factor);

  // Si algún enemigo toca los bordes, invertir dirección y bajar
  if (enemies.some(e => e.x > canvas.width - 40 || e.x < 20)) {
    enemyDirection *= -1;
    enemies.forEach(e => e.y += 20);
  }
}

// 🔫 Disparar jugador
function shoot() {
  if (tripleShot) {
    // Triple disparo: tres balas con ligera separación
    bullets.push({ x: player.x + player.width / 2 - 2, y: player.y });
    bullets.push({ x: player.x + player.width / 2 - 12, y: player.y });
    bullets.push({ x: player.x + player.width / 2 + 8, y: player.y });
  } else {
    // Disparo normal: una sola bala
    bullets.push({ x: player.x + player.width / 2 - 2, y: player.y });
  }

  // 🔊 Sonido retro de disparo
  sfx.shoot.currentTime = 0; // reinicia para disparos rápidos
  sfx.shoot.play();
}

// 🔫 Disparos enemigos
function enemiesShoot() {
  enemies.forEach(e => {
    // A partir del nivel 3 los enemigos pueden disparar
    if (level >= 3) e.canShoot = true;

    if (e.canShoot) {
      if (e.isBoss && Math.random() < enemyShootRate * 5) {
        // 🌀 Mini‑jefe dispara en abanico (más probabilidad que los normales)
        enemyBullets.push({ x: e.x + e.width / 2 - 20, y: e.y });
        enemyBullets.push({ x: e.x + e.width / 2, y: e.y });
        enemyBullets.push({ x: e.x + e.width / 2 + 20, y: e.y });
      } else if (!e.isBoss && Math.random() < enemyShootRate) {
        // 👾 Enemigos normales disparan con probabilidad baja
        enemyBullets.push({ x: e.x + e.width / 2, y: e.y });
      }
    }
  });
}

function updateEnemyBullets() {
  // Mover balas enemigas hacia abajo
  enemyBullets.forEach(b => b.y += enemyBulletSpeed);
  enemyBullets = enemyBullets.filter(b => b.y < canvas.height);

  // Colisión con el jugador
  enemyBullets.forEach(b => {
    if (
      b.x < player.x + player.width &&
      b.x + 4 > player.x &&
      b.y < player.y + player.height &&
      b.y + 10 > player.y
    ) {
      if (hasShield) {
        // 🛡️ Escudo absorbe el golpe
        hasShield = false;

        sfx.explosion.currentTime = 0;
        sfx.explosion.play();

        createExplosion(player.x + player.width / 2, player.y, "#00ff00"); // partículas verdes
      } else {
        // Jugador recibe daño
        lives--;
        document.getElementById("lives").textContent = "Vidas: " + lives;

        sfx.explosion.currentTime = 0;
        sfx.explosion.play();

        createExplosion(player.x + player.width / 2, player.y, "#ff0000"); // partículas rojas
        playerHit = true;   // ✨ activar parpadeo retro
        hitTimer = 30;      // parpadea durante ~0.5 segundos

        if (lives <= 0) {
          gameOver = true;
        }
      }

      // Eliminar bala tras impacto
      b.y = canvas.height + 10;
    }
  });
}

// 🎁 Actualizar power-ups
function updatePowerUps() {
  // Mover power-ups hacia abajo con velocidad fija
  powerUps.forEach(p => p.y += powerUpFallSpeed);

  // Filtrar los que siguen en pantalla
  powerUps = powerUps.filter(p => {
    if (p.y >= canvas.height) {
      // ❌ Power-up perdido → reinicia multiplicador
      powerUpMultiplier = 1;
      return false;
    }
    return true;
  });

  // Colisión con el jugador
  powerUps.forEach((p, i) => {
    if (
      p.x > player.x &&
      p.x < player.x + player.width &&
      p.y > player.y &&
      p.y < player.y + player.height
    ) {
      activatePowerUp(p.type); // activa efecto
      powerUps.splice(i, 1);   // elimina el power-up atrapado
    }
  });
}
// 🎁 Activar power-up
function activatePowerUp(type) {
  sfx.powerUp.currentTime = 0;
  sfx.powerUp.play();

  powerUpMultiplier++;

  if (type === "shield") {
    hasShield = true;

  } else if (type === "triple") {
    tripleShot = true;
    setTimeout(() => tripleShot = false, 10000);

  } else if (type === "life") {
    // ❤️ Vida extra: máximo 10
    if (lives < 10) {
      lives++;
      document.getElementById("lives").textContent = "Vidas: " + lives;
      flashLives();
    }

  } else if (type === "bomb") {
    enemies.forEach(e => {
      createExplosion(e.x + e.width / 2, e.y + e.height / 2, "#00aaff");
    });

    score += enemies.length * 10 * powerUpMultiplier;
    updateScoreDisplay();

    enemies = [];

    sfx.explosion.currentTime = 0;
    sfx.explosion.play();
  }
}

// 🔄 Reiniciar juego
function restartGame() {
  score = 0;
  level = 1;
  lives = 10; // ✅ número inicial de vidas

  powerUpMultiplier = 1;

  // Actualizar HUD
  document.getElementById("score").textContent = "Puntos: 0";
  document.getElementById("level").textContent = "Nivel: 1";
  document.getElementById("lives").textContent = "Vidas: " + lives;
  document.getElementById("highScore").textContent = "High Score: " + highScore;

  // Reiniciar jugador y estados
  player.x = 180;
  player.y = canvas.height - 60;
  bullets = [];
  enemyBullets = [];
  powerUps = [];
  enemies = [];
  enemyDirection = 1;
  gameOver = false;
  hasShield = false;
  tripleShot = false;
  playerHit = false;
  hitTimer = 0;

  // Crear enemigos y estrellas iniciales
  createEnemies(level);
  createStars();

  // 🎶 Música dinámica según nivel
  updateMusic(level);
}

// 📝 Mensajes retro
function showMessage(text) {
  ctx.fillStyle = "#ffcc00";
  ctx.font = "16px 'Press Start 2P'";
  ctx.textAlign = "center";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
}

// 🔄 Loop principal
function update() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawStars();
  drawAtmosphere();

  if (!gameOver) {
    if (keys["ArrowLeft"] && player.x > 0) player.x -= player.speed;
    if (keys["ArrowRight"] && player.x < canvas.width - player.width) player.x += player.speed;
    if (keys[" "] && bullets.length < 5) {
      shoot();
      keys[" "] = false;
    }

    drawPlayer();
    drawEnemies();
    drawBullets();
    drawEnemyBullets();
    drawPowerUps();

    updateBullets();
    updateEnemies();
    updateEnemyBullets();
    updatePowerUps();
    enemiesShoot();

    updateParticles();
    drawParticles();

    if (enemies.some(e => e.y > canvas.height - 100)) {
      lives = 0;
      document.getElementById("lives").textContent = "Vidas: 0";
      gameOver = true;
      powerUpMultiplier = 1;
      updateScoreDisplay();
    }

    if (enemies.length === 0 && !levelUp) {
      levelUp = true;
      setTimeout(() => {
        level++;
        document.getElementById("level").textContent = "Nivel: " + level;
        flashLevel();
        enemyBullets = [];
        bullets = [];
        enemyDirection = 1;
        createEnemies(level);
        updateMusic(level);
        levelUp = false;
      }, 1000);
    }
  } else {
    showMessage("👾 Game Over Astro!");
  }

  requestAnimationFrame(update);
}

// 🚀 Iniciar juego
createEnemies(level);
createStars();
update();