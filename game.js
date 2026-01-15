const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const AudioSys = {
    ctx: null,
    init() { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); },
    play(f, t, d) {
        if (!this.ctx) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = t; o.frequency.setValueAtTime(f, this.ctx.currentTime);
        g.gain.setValueAtTime(0.1, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + d);
        o.connect(g); g.connect(this.ctx.destination);
        o.start(); o.stop(this.ctx.currentTime + d);
    },
    shoot() { this.play(400, 'sawtooth', 0.1); },
    explode() { this.play(100, 'square', 0.3); }
};

const Game = {
    state: 'MENU',
    width: 0, height: 0,
    score: 0, // Inimigos abatidos
    lives: 3, 
    credits: parseInt(localStorage.getItem('neon_credits')) || 0, // Carrega moedas do celular
    lastTime: 0,
    player: { x: 0, y: 0, w: 45, h: 45, vx: 0, vy: 0, speed: 400 }
};

let bullets = [];
let enemies = [];

function updateUI() {
    document.getElementById('score-val').innerText = Game.score;
    document.getElementById('lives-val').innerText = Game.lives;
    document.getElementById('credits-val').innerText = Game.credits;
    localStorage.setItem('neon_credits', Game.credits); // Salva moedas
}

function update(dt) {
    if (Game.state !== 'PLAYING') return;

    Game.player.x += Game.player.vx * Game.player.speed * dt;
    Game.player.y += Game.player.vy * Game.player.speed * dt;
    
    // Limites da tela
    Game.player.x = Math.max(0, Math.min(Game.width - Game.player.w, Game.player.x));
    Game.player.y = Math.max(0, Math.min(Game.height - Game.player.h, Game.player.y));

    // Spawn de inimigos
    if (Math.random() < 0.02) {
        enemies.push({ x: Math.random() * (Game.width - 35), y: -40, speed: 180 + (Game.score), hp: 1 });
    }

    bullets.forEach((b, i) => {
        b.y -= 750 * dt;
        if (b.y < 0) bullets.splice(i, 1);
    });

    enemies.forEach((en, i) => {
        en.y += en.speed * dt;

        // Bala acerta Inimigo
        bullets.forEach((b, j) => {
            if (b.x > en.x && b.x < en.x + 35 && b.y > en.y && b.y < en.y + 35) {
                bullets.splice(j, 1);
                enemies.splice(i, 1);
                Game.score++;    // Conta o abate
                Game.credits += 20; // Dá moedas
                AudioSys.explode();
                updateUI();
            }
        });

        // Inimigo acerta Player
        if (en.x < Game.player.x + Game.player.w && en.x + 35 > Game.player.x &&
            en.y < Game.player.y + Game.player.h && en.y + 35 > Game.player.y) {
            enemies.splice(i, 1);
            Game.lives--; // Perde vida
            AudioSys.explode();
            updateUI();
            if (Game.lives <= 0) {
                Game.state = 'GAMEOVER';
                document.getElementById('game-over-screen').classList.remove('hidden');
            }
        }

        if (en.y > Game.height) enemies.splice(i, 1);
    });
}

function draw() {
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, Game.width, Game.height);

    if (Game.state === 'PLAYING') {
        // Jogador
        ctx.fillStyle = '#00f2ff';
        ctx.fillRect(Game.player.x, Game.player.y, Game.player.w, Game.player.h);
        // Inimigos
        ctx.fillStyle = '#ff007a';
        enemies.forEach(en => ctx.fillRect(en.x, en.y, 35, 35));
        // Balas
        ctx.fillStyle = '#39ff14';
        bullets.forEach(b => ctx.fillRect(b.x, b.y, 4, 15));
    }
}

function loop(time) {
    const dt = (time - Game.lastTime) / 1000;
    Game.lastTime = time;
    update(dt);
    draw();
    requestAnimationFrame(loop);
}

function initInput() {
    const bind = (id, vx, vy) => {
        const el = document.getElementById(id);
        el.onpointerdown = (e) => { e.preventDefault(); Game.player.vx = vx; Game.player.vy = vy; };
        el.onpointerup = () => { Game.player.vx = 0; Game.player.vy = 0; };
    };
    bind('btn-up', 0, -1); bind('btn-down', 0, 1);
    bind('btn-left', -1, 0); bind('btn-right', 1, 0);
    
    document.getElementById('btn-shoot').onpointerdown = (e) => {
        e.preventDefault();
        if(Game.state === 'PLAYING') {
            bullets.push({ x: Game.player.x + (Game.player.w/2) - 2, y: Game.player.y });
            AudioSys.shoot();
        }
    };
}

window.onload = () => {
    Game.width = canvas.width = window.innerWidth;
    Game.height = canvas.height = window.innerHeight;
    initInput();
    updateUI();

    document.getElementById('start-btn').onclick = () => {
        AudioSys.init();
        document.getElementById('menu-screen').style.display = 'none';
        Game.state = 'PLAYING';
        requestAnimationFrame(loop);
    };

    document.getElementById('restart-btn').onclick = () => {
        location.reload(); 
    };
};