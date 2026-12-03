/* =========================================
   RICHARD — PAGE INTERACTIONS
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // ENTRANCE TRANSITION
    const transition = document.getElementById("worldTransition");

    if (transition) {
        document.body.classList.add("transition-active");

        window.setTimeout(() => {
            transition.classList.add("finished");
            document.body.classList.remove("transition-active");
        }, 1700);

        window.setTimeout(() => {
            transition.remove();
        }, 2800);
    }


    // MOBILE NAVIGATION
    const menuToggle = document.getElementById("rMenuToggle");
    const nav = document.getElementById("rNav");

    if (menuToggle && nav) {
        menuToggle.addEventListener("click", () => {
            const isOpen = nav.classList.toggle("open");

            menuToggle.classList.toggle("open", isOpen);
            menuToggle.setAttribute("aria-expanded", String(isOpen));
            menuToggle.setAttribute(
                "aria-label",
                isOpen ? "Close navigation" : "Open navigation"
            );
        });

        nav.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                nav.classList.remove("open");
                menuToggle.classList.remove("open");
                menuToggle.setAttribute("aria-expanded", "false");
                menuToggle.setAttribute("aria-label", "Open navigation");
            });
        });
    }


    // HEADER SCROLL EFFECT
    const header = document.getElementById("rHeader");

    function updateHeader() {
        if (header) {
            header.style.boxShadow = window.scrollY > 30
                ? "0 8px 30px rgba(0,0,0,0.35)"
                : "none";
        }
    }

    window.addEventListener("scroll", updateHeader, { passive: true });
    updateHeader();


    // SCROLL REVEAL
    const revealElements = document.querySelectorAll(".reveal-r");
    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion || !("IntersectionObserver" in window)) {
        revealElements.forEach(element => element.classList.add("visible"));
    } else {
        const revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -35px 0px"
            }
        );

        revealElements.forEach(element => revealObserver.observe(element));
    }


    // COPYRIGHT YEAR
    const year = document.getElementById("rCurrentYear");
    if (year) {
        year.textContent = new Date().getFullYear();
    }


    // CHAPTER READING CONTROLS
    // Add manuscript chapters to this array when they are ready.
    const chapterPages = [
        {
            label: "CHAPTER 01",
            title: "THE ACCIDENT",
            page: "01",
            paragraphs: [
                "It was one a.m. and Guy Halverson sat in his dark living room. He hadn't moved for over an hour. The accident earlier that evening kept playing over and over in his mind.",
                "The light turned red, but he was in a hurry and accelerated. An orange blur came from his right, and in a split second there was a violent jolt.",
                "Horns blared angrily and he panicked, stepping on the gas and screeching away from the chaos into the darkness.",
                "Why did you run, you idiot? He'd never committed a crime before this and punished himself by imagining years in jail, his career gone, his family gone, his future gone."
            ]
        }
    ];

    let currentPage = 0;

    const previousButton = document.getElementById("previousChapter");
    const nextChapterButton = document.getElementById("nextChapter");
    const chapterContent = document.getElementById("chapterContent");
    const chapterPageNumber = document.getElementById("chapterPageNumber");

    function renderChapter() {
        if (!chapterContent || !chapterPages.length) return;

        const chapter = chapterPages[currentPage];
        chapterContent.replaceChildren();

        const label = document.createElement("span");
        label.className = "chapter-label";
        label.textContent = chapter.label;

        const title = document.createElement("h3");
        title.textContent = chapter.title;

        chapterContent.append(label, title);

        chapter.paragraphs.forEach(text => {
            const paragraph = document.createElement("p");
            paragraph.textContent = text;
            chapterContent.appendChild(paragraph);
        });

        const note = document.createElement("div");
        note.className = "chapter-placeholder-note";
        note.textContent =
            "TEMPORARY PREVIEW TEXT — REPLACE WITH YOUR FINAL MANUSCRIPT.";
        chapterContent.appendChild(note);

        if (chapterPageNumber) {
            chapterPageNumber.textContent = `PAGE ${chapter.page}`;
        }

        if (previousButton) {
            previousButton.disabled = currentPage === 0;
        }

        if (nextChapterButton) {
            nextChapterButton.disabled = currentPage === chapterPages.length - 1;
        }
    }

    if (previousButton) {
        previousButton.addEventListener("click", () => {
            if (currentPage > 0) {
                currentPage--;
                renderChapter();
            }
        });
    }

    if (nextChapterButton) {
        nextChapterButton.addEventListener("click", () => {
            if (currentPage < chapterPages.length - 1) {
                currentPage++;
                renderChapter();
            }
        });
    }

    renderChapter();


    // INTERACTIVE BLUE ATMOSPHERE
    // Keeps the normal system mouse pointer; only the background reacts.
    const blueAmbient = document.getElementById("blueAmbient");
    const blueSparks = document.getElementById("blueSparks");
    const finePointer = window.matchMedia("(pointer: fine)").matches;

    if (blueAmbient && blueSparks && finePointer) {
        let lastX = 0;
        let lastY = 0;
        let lastSparkTime = 0;

        const motionReduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        function createBlueSpark(x, y) {
            const spark = document.createElement("span");
            spark.className = "blue-spark";

            const offsetX = (Math.random() - 0.5) * 35;
            const offsetY = (Math.random() - 0.5) * 35;
            const size = 2 + Math.random() * 3;

            spark.style.left = `${x + offsetX}px`;
            spark.style.top = `${y + offsetY}px`;
            spark.style.width = `${size}px`;
            spark.style.height = `${size}px`;

            blueSparks.appendChild(spark);

            spark.addEventListener("animationend", () => {
                spark.remove();
            }, { once: true });
        }

        document.addEventListener("pointermove", event => {
            if (event.pointerType === "touch") return;

            const mouseX = event.clientX;
            const mouseY = event.clientY;

            blueAmbient.style.setProperty("--mouse-x", `${mouseX}px`);
            blueAmbient.style.setProperty("--mouse-y", `${mouseY}px`);
            blueAmbient.classList.add("active");

            if (motionReduced) return;

            const distance = Math.hypot(
                mouseX - lastX,
                mouseY - lastY
            );
            const now = performance.now();

            if (distance > 20 && now - lastSparkTime > 65) {
                createBlueSpark(mouseX, mouseY);
                lastSparkTime = now;
                lastX = mouseX;
                lastY = mouseY;
            }
        }, { passive: true });

        document.addEventListener("pointerout", event => {
            // Hide the glow only when the pointer leaves the browser viewport.
            if (!event.relatedTarget) {
                blueAmbient.classList.remove("active");
            }
        });

        document.addEventListener("pointerover", event => {
            if (event.pointerType !== "touch") {
                blueAmbient.classList.add("active");
            }
        });
    }


    // =========================================
    // =========================================
    // RICHARD — THE LAST RUN: HELICOPTER PURSUIT
    // Escape on foot, evade aerial gunfire, collect blue crystals.
    // =========================================

    const runnerCanvas = document.getElementById("runnerCanvas");
    const runnerStart = document.getElementById("runnerStart");
    const runnerOverlay = document.getElementById("runnerOverlay");
    const runnerOverlayLabel = document.getElementById("runnerOverlayLabel");
    const runnerOverlayTitle = document.getElementById("runnerOverlayTitle");
    const runnerOverlayText = document.getElementById("runnerOverlayText");
    const runnerDistance = document.getElementById("runnerDistance");
    const runnerCrystals = document.getElementById("runnerCrystals");

    if (runnerCanvas && runnerStart && runnerOverlay &&
        runnerDistance && runnerCrystals) {

        const ctx = runnerCanvas.getContext("2d");
        const GAME_WIDTH = 960;
        const GAME_HEIGHT = 300;
        const GROUND_Y = 244;

        let gameState = "ready";
        let animationFrame = 0;
        let lastFrameTime = 0;
        let elapsed = 0;
        let distance = 0;
        let crystalsCollected = 0;
        let speed = 330;
        let obstacleTimer = 0;
        let crystalTimer = 0;
        let bulletTimer = 0;
        let sceneryOffset = 0;
        let obstacles = [];
        let crystals = [];
        let bullets = [];
        let particles = [];

        const player = {
            x: 112, y: GROUND_Y - 58, width: 30, height: 58,
            velocityY: 0, grounded: true, runTime: 0
        };

        const helicopter = {
            x: 720, y: 42, width: 150, height: 58,
            rotorPhase: 0, recoil: 0
        };

        const gravity = 1900;
        const jumpPower = -690;

        function roundedRect(context, x, y, width, height, radius) {
            const r = Math.min(radius, width / 2, height / 2);
            context.beginPath();
            context.moveTo(x + r, y);
            context.arcTo(x + width, y, x + width, y + height, r);
            context.arcTo(x + width, y + height, x, y + height, r);
            context.arcTo(x, y + height, x, y, r);
            context.arcTo(x, y, x + width, y, r);
            context.closePath();
        }

        function drawBackground() {
            const sky = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
            sky.addColorStop(0, "#101725");
            sky.addColorStop(0.72, "#171923");
            sky.addColorStop(1, "#1c171b");
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

            const moonGlow = ctx.createRadialGradient(790, 72, 4, 790, 72, 250);
            moonGlow.addColorStop(0, "rgba(54,135,185,0.16)");
            moonGlow.addColorStop(1, "rgba(54,135,185,0)");
            ctx.fillStyle = moonGlow;
            ctx.fillRect(520, 0, 440, 250);

            // Night-time city silhouettes.
            for (let i = 0; i < 13; i++) {
                const width = 48 + (i % 4) * 17;
                const height = 65 + ((i * 37) % 75);
                const x = (i * 91 - sceneryOffset * 0.16 % 91);
                const y = GROUND_Y - height;
                ctx.fillStyle = i % 2 ? "rgba(5,9,16,0.72)" : "rgba(10,13,21,0.88)";
                ctx.fillRect(x, y, width, height);

                for (let wy = y + 12; wy < GROUND_Y - 8; wy += 17) {
                    for (let wx = x + 9; wx < x + width - 5; wx += 15) {
                        ctx.fillStyle = ((Math.floor(wx + wy) + i) % 4 === 0)
                            ? "rgba(211,91,79,0.35)"
                            : "rgba(90,157,190,0.22)";
                        ctx.fillRect(wx, wy, 4, 6);
                    }
                }
            }

            // Distant red searchlight sweep.
            const sweepX = 560 + Math.sin(elapsed * 0.55) * 210;
            const beam = ctx.createLinearGradient(sweepX, 40, sweepX - 110, GROUND_Y);
            beam.addColorStop(0, "rgba(210,35,53,0.10)");
            beam.addColorStop(1, "rgba(210,35,53,0)");
            ctx.fillStyle = beam;
            ctx.beginPath();
            ctx.moveTo(sweepX - 12, 48);
            ctx.lineTo(sweepX + 15, 48);
            ctx.lineTo(sweepX - 80, GROUND_Y);
            ctx.lineTo(sweepX - 180, GROUND_Y);
            ctx.closePath();
            ctx.fill();

            // Road and lane marks.
            ctx.fillStyle = "#24252c";
            ctx.fillRect(0, GROUND_Y, GAME_WIDTH, GAME_HEIGHT - GROUND_Y);
            ctx.fillStyle = "#69717d";
            ctx.fillRect(0, GROUND_Y, GAME_WIDTH, 2);
            ctx.fillStyle = "rgba(183,193,204,0.32)";
            for (let i = 0; i < 22; i++) {
                const x = (i * 58 - sceneryOffset * 0.9 % 58 + GAME_WIDTH) % GAME_WIDTH;
                ctx.fillRect(x, GROUND_Y + 18, 22, 2);
            }
        }

        function drawHelicopter() {
            const bob = Math.sin(elapsed * 2.1) * 4;
            const hx = helicopter.x + Math.sin(elapsed * 0.45) * 15;
            const hy = helicopter.y + bob;
            const rotor = Math.sin(helicopter.rotorPhase) * 8;

            ctx.save();
            ctx.translate(hx, hy);

            // Searchlight cone, kept subtle so the runner remains visible.
            const light = ctx.createLinearGradient(-45, 35, -170, 210);
            light.addColorStop(0, "rgba(224,38,61,0.16)");
            light.addColorStop(1, "rgba(224,38,61,0)");
            ctx.fillStyle = light;
            ctx.beginPath();
            ctx.moveTo(-42, 31);
            ctx.lineTo(-20, 31);
            ctx.lineTo(-120, 205);
            ctx.lineTo(-220, 205);
            ctx.closePath();
            ctx.fill();

            // Tail boom.
            ctx.strokeStyle = "#89939e";
            ctx.lineWidth = 8;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(48, 1);
            ctx.lineTo(105, -9);
            ctx.stroke();

            // Tail rotor.
            ctx.strokeStyle = "#c5ccd2";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(106, -22);
            ctx.lineTo(106, 5);
            ctx.moveTo(95, -9);
            ctx.lineTo(117, -9);
            ctx.stroke();

            // Main fuselage.
            const bodyGradient = ctx.createLinearGradient(0, -24, 0, 28);
            bodyGradient.addColorStop(0, "#56616d");
            bodyGradient.addColorStop(0.48, "#252e39");
            bodyGradient.addColorStop(1, "#111820");
            ctx.fillStyle = bodyGradient;
            ctx.strokeStyle = "#aab4bf";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-58, 1);
            ctx.quadraticCurveTo(-51, -24, -15, -27);
            ctx.lineTo(30, -22);
            ctx.quadraticCurveTo(57, -12, 58, 8);
            ctx.quadraticCurveTo(43, 26, 4, 25);
            ctx.lineTo(-43, 20);
            ctx.quadraticCurveTo(-62, 15, -58, 1);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Cockpit glass.
            ctx.fillStyle = "rgba(72,158,196,0.72)";
            ctx.strokeStyle = "rgba(205,231,242,0.75)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(12, -20);
            ctx.quadraticCurveTo(48, -15, 49, 5);
            ctx.lineTo(15, 7);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Gunner silhouette inside the side window.
            ctx.fillStyle = "#10151b";
            ctx.beginPath();
            ctx.arc(-17, -12, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(-24, -5, 15, 18);

            // Rotor mast and spinning blades.
            ctx.strokeStyle = "#aeb8c2";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-5, -25);
            ctx.lineTo(-5, -34);
            ctx.stroke();

            ctx.strokeStyle = "rgba(214,222,229,0.85)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-5 - 105, -35 + rotor);
            ctx.lineTo(-5 + 105, -35 - rotor);
            ctx.stroke();

            // Gun barrel angled down toward the road.
            ctx.strokeStyle = "#d0d5da";
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(-39, 15);
            ctx.lineTo(-57, 35);
            ctx.stroke();

            // Muzzle flash during each burst.
            if (helicopter.recoil > 0) {
                ctx.fillStyle = "rgba(255,88,65,0.95)";
                ctx.shadowColor = "#ff334f";
                ctx.shadowBlur = 18;
                ctx.beginPath();
                ctx.moveTo(-57, 34);
                ctx.lineTo(-71, 42);
                ctx.lineTo(-61, 27);
                ctx.lineTo(-77, 24);
                ctx.closePath();
                ctx.fill();
                ctx.shadowBlur = 0;
            }

            ctx.restore();
        }

        function drawHuman() {
            const bob = player.grounded ? Math.sin(player.runTime * 15) * 2 : 0;
            const stride = player.grounded ? Math.sin(player.runTime * 15) * 12 : 5;
            const x = player.x;
            const y = player.y + bob;

            ctx.save();
            ctx.translate(x, y);
            ctx.shadowColor = "rgba(69,190,245,0.28)";
            ctx.shadowBlur = 9;
            ctx.strokeStyle = "#d6dce3";
            ctx.fillStyle = "#d6dce3";
            ctx.lineWidth = 5;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";

            // Head, hood and torso.
            ctx.beginPath();
            ctx.arc(15, 8, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(15, 17);
            ctx.lineTo(14, 37);
            ctx.stroke();

            // Arms pumping as he escapes.
            ctx.beginPath();
            ctx.moveTo(14, 22);
            ctx.lineTo(5, 30 + stride * 0.35);
            ctx.moveTo(14, 22);
            ctx.lineTo(24, 29 - stride * 0.35);
            ctx.stroke();

            // Running legs.
            ctx.beginPath();
            ctx.moveTo(14, 37);
            ctx.lineTo(7 + stride * 0.45, 51);
            ctx.lineTo(4 + stride * 0.65, 56);
            ctx.moveTo(14, 37);
            ctx.lineTo(22 - stride * 0.45, 49);
            ctx.lineTo(27 - stride * 0.65, 55);
            ctx.stroke();

            // Red backlight on the escaping figure.
            ctx.shadowBlur = 0;
            ctx.strokeStyle = "#bd3948";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(17, 19);
            ctx.lineTo(10, 31);
            ctx.stroke();
            ctx.restore();
        }

        function drawObstacle(box) {
            ctx.save();
            ctx.fillStyle = "rgba(0,0,0,0.32)";
            ctx.fillRect(box.x + 2, GROUND_Y - 2, box.width + 7, 5);

            const gradient = ctx.createLinearGradient(box.x, box.y, box.x + box.width, box.y + box.height);
            gradient.addColorStop(0, "#9a343c");
            gradient.addColorStop(1, "#421a22");
            ctx.fillStyle = gradient;
            roundedRect(ctx, box.x, box.y, box.width, box.height, 3);
            ctx.fill();
            ctx.strokeStyle = "rgba(255,190,190,0.5)";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
        }

        function drawCrystal(crystal) {
            const pulse = 1 + Math.sin(elapsed * 7 + crystal.phase) * 0.12;
            ctx.save();
            ctx.translate(crystal.x, crystal.y);
            ctx.rotate(Math.PI / 4 + Math.sin(elapsed * 2 + crystal.phase) * 0.12);
            ctx.scale(pulse, pulse);
            ctx.shadowColor = "#35c8ff";
            ctx.shadowBlur = 18;
            const gradient = ctx.createLinearGradient(-9, -9, 9, 9);
            gradient.addColorStop(0, "#e5fbff");
            gradient.addColorStop(0.35, "#58dcff");
            gradient.addColorStop(1, "#0879d5");
            ctx.fillStyle = gradient;
            ctx.fillRect(-8, -8, 16, 16);
            ctx.shadowBlur = 0;
            ctx.strokeStyle = "rgba(226,250,255,0.9)";
            ctx.lineWidth = 1;
            ctx.strokeRect(-8, -8, 16, 16);
            ctx.restore();
        }

        function drawBullets() {
            bullets.forEach(bullet => {
                ctx.save();
                ctx.strokeStyle = "rgba(255,63,79,0.42)";
                ctx.lineWidth = 3;
                ctx.shadowColor = "#ff263f";
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.moveTo(bullet.x - bullet.vx * 0.045, bullet.y - bullet.vy * 0.045);
                ctx.lineTo(bullet.x, bullet.y);
                ctx.stroke();

                ctx.fillStyle = "#ffb2a9";
                ctx.beginPath();
                ctx.arc(bullet.x, bullet.y, 3.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
        }

        function drawParticles() {
            particles.forEach(particle => {
                ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
                ctx.fillStyle = particle.color || "#63dfff";
                ctx.shadowColor = particle.color || "#24aaff";
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
        }

        function drawGame() {
            ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
            drawBackground();
            drawHelicopter();
            crystals.forEach(drawCrystal);
            obstacles.forEach(drawObstacle);
            drawBullets();
            drawHuman();
            drawParticles();

            ctx.fillStyle = "rgba(210,220,232,0.55)";
            ctx.font = "700 9px DM Sans, sans-serif";
            ctx.fillText("ESCAPE THE PURSUIT", 24, 25);

            ctx.fillStyle = "rgba(239,64,80,0.72)";
            ctx.font = "700 8px DM Sans, sans-serif";
            ctx.fillText("HOSTILE AIRCRAFT", 790, 25);
        }

        function updateScore() {
            runnerDistance.textContent = String(Math.floor(distance)).padStart(5, "0");
            runnerCrystals.textContent = String(crystalsCollected).padStart(2, "0");
        }

        function spawnObstacle() {
            const height = 28 + Math.random() * 24;
            const width = 23 + Math.random() * 13;
            obstacles.push({ x: GAME_WIDTH + 20, y: GROUND_Y - height, width, height });
        }

        function spawnCrystal() {
            const baseY = GROUND_Y - 75 - Math.random() * 58;
            crystals.push({
                x: GAME_WIDTH + 20, y: baseY,
                phase: Math.random() * Math.PI * 2, collected: false
            });
        }

        function spawnBullet() {
            // Bullets travel diagonally down-left from the helicopter toward the runner's lane.
            const originX = helicopter.x - 57 + Math.sin(elapsed * 0.45) * 15;
            const originY = helicopter.y + 42 + Math.sin(elapsed * 2.1) * 4;
            const targetX = player.x + player.width / 2 + (Math.random() * 70 - 35);
            const targetY = GROUND_Y - 8;
            const dx = targetX - originX;
            const dy = targetY - originY;
            const length = Math.hypot(dx, dy) || 1;
            const velocity = 720;

            bullets.push({
                x: originX, y: originY,
                vx: (dx / length) * velocity,
                vy: (dy / length) * velocity,
                radius: 4
            });
            helicopter.recoil = 0.13;
        }

        function addParticles(x, y, color = "#63dfff", count = 9) {
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count;
                const velocity = 35 + Math.random() * 75;
                particles.push({
                    x, y,
                    vx: Math.cos(angle) * velocity,
                    vy: Math.sin(angle) * velocity,
                    size: 1.5 + Math.random() * 2,
                    life: 0.45, maxLife: 0.45, color
                });
            }
        }

        function overlaps(a, b) {
            return a.x < b.x + b.width &&
                a.x + a.width > b.x &&
                a.y < b.y + b.height &&
                a.y + a.height > b.y;
        }

        function jump() {
            if (gameState === "ready" || gameState === "over") {
                startGame();
                return;
            }
            if (gameState === "playing" && player.grounded) {
                player.velocityY = jumpPower;
                player.grounded = false;
            }
        }

        function startGame() {
            if (animationFrame) cancelAnimationFrame(animationFrame);

            gameState = "playing";
            elapsed = 0;
            distance = 0;
            crystalsCollected = 0;
            speed = 330;
            obstacleTimer = 1.35;
            crystalTimer = 1.8;
            bulletTimer = 1.15;
            sceneryOffset = 0;
            obstacles = [];
            crystals = [];
            bullets = [];
            particles = [];

            player.y = GROUND_Y - player.height;
            player.velocityY = 0;
            player.grounded = true;
            player.runTime = 0;
            helicopter.rotorPhase = 0;
            helicopter.recoil = 0;

            runnerOverlay.classList.add("is-hidden");
            updateScore();
            lastFrameTime = performance.now();
            animationFrame = requestAnimationFrame(gameLoop);
        }

        function endGame(reason = "bullet") {
            gameState = "over";
            cancelAnimationFrame(animationFrame);

            runnerOverlayLabel.textContent = "PURSUIT ENDED";
            runnerOverlayTitle.textContent = reason === "barrier"
                ? "THE ROAD BLOCKED YOU."
                : "THE HUNT CAUGHT UP.";
            runnerOverlayText.textContent =
                `You escaped ${Math.floor(distance)} metres and collected ${crystalsCollected} blue crystals. Try the run again?`;
            runnerStart.innerHTML = 'RUN AGAIN <span>↻</span>';
            runnerOverlay.classList.remove("is-hidden");
        }

        function updateGame(delta) {
            elapsed += delta;
            speed = Math.min(570, 330 + elapsed * 8);
            distance += speed * delta * 0.035;
            sceneryOffset += speed * delta;
            player.runTime += delta;
            helicopter.rotorPhase += delta * 45;
            helicopter.recoil = Math.max(0, helicopter.recoil - delta);

            player.velocityY += gravity * delta;
            player.y += player.velocityY * delta;
            if (player.y >= GROUND_Y - player.height) {
                player.y = GROUND_Y - player.height;
                player.velocityY = 0;
                player.grounded = true;
            }

            obstacleTimer -= delta;
            if (obstacleTimer <= 0) {
                spawnObstacle();
                obstacleTimer = 1.15 + Math.random() * 0.9;
            }

            crystalTimer -= delta;
            if (crystalTimer <= 0) {
                spawnCrystal();
                crystalTimer = 1.45 + Math.random() * 1.15;
            }

            bulletTimer -= delta;
            if (bulletTimer <= 0) {
                spawnBullet();
                bulletTimer = Math.max(0.72, 1.45 - elapsed * 0.012) + Math.random() * 0.42;
            }

            obstacles.forEach(box => { box.x -= speed * delta; });
            obstacles = obstacles.filter(box => box.x + box.width > -10);

            crystals.forEach(crystal => {
                crystal.x -= speed * delta;
                const playerBox = {
                    x: player.x + 3, y: player.y + 3,
                    width: player.width - 5, height: player.height - 5
                };
                const crystalBox = {
                    x: crystal.x - 10, y: crystal.y - 10,
                    width: 20, height: 20
                };
                if (!crystal.collected && overlaps(playerBox, crystalBox)) {
                    crystal.collected = true;
                    crystalsCollected++;
                    addParticles(crystal.x, crystal.y, "#63dfff", 10);
                }
            });
            crystals = crystals.filter(crystal => !crystal.collected && crystal.x > -30);

            bullets.forEach(bullet => {
                bullet.x += bullet.vx * delta;
                bullet.y += bullet.vy * delta;
            });
            bullets = bullets.filter(bullet =>
                bullet.x > -30 && bullet.x < GAME_WIDTH + 30 &&
                bullet.y < GAME_HEIGHT + 30
            );

            particles.forEach(particle => {
                particle.x += particle.vx * delta;
                particle.y += particle.vy * delta;
                particle.vy += 100 * delta;
                particle.life -= delta;
            });
            particles = particles.filter(particle => particle.life > 0);

            const playerHitbox = {
                x: player.x + 5, y: player.y + 4,
                width: player.width - 9, height: player.height - 5
            };

            for (const box of obstacles) {
                const obstacleHitbox = {
                    x: box.x + 2, y: box.y + 2,
                    width: box.width - 4, height: box.height - 2
                };
                if (overlaps(playerHitbox, obstacleHitbox)) {
                    endGame("barrier");
                    return;
                }
            }

            for (const bullet of bullets) {
                // Circle-to-rectangle collision keeps the projectile hitbox fair.
                const nearestX = Math.max(playerHitbox.x,
                    Math.min(bullet.x, playerHitbox.x + playerHitbox.width));
                const nearestY = Math.max(playerHitbox.y,
                    Math.min(bullet.y, playerHitbox.y + playerHitbox.height));
                const dx = bullet.x - nearestX;
                const dy = bullet.y - nearestY;

                if (dx * dx + dy * dy < (bullet.radius + 2) ** 2) {
                    addParticles(bullet.x, bullet.y, "#ff5264", 12);
                    endGame("bullet");
                    return;
                }
            }

            updateScore();
        }

        function gameLoop(timestamp) {
            if (gameState !== "playing") return;
            const delta = Math.min((timestamp - lastFrameTime) / 1000, 0.035);
            lastFrameTime = timestamp;
            updateGame(delta);
            drawGame();

            if (gameState === "playing") {
                animationFrame = requestAnimationFrame(gameLoop);
            }
        }

        runnerStart.addEventListener("click", startGame);

        runnerCanvas.addEventListener("pointerdown", event => {
            event.preventDefault();
            jump();
        });

        document.addEventListener("keydown", event => {
            if (event.code !== "Space" && event.code !== "ArrowUp" && event.code !== "KeyW") return;
            const gameSection = document.getElementById("experience");
            if (gameSection) {
                const rect = gameSection.getBoundingClientRect();
                if (rect.top < window.innerHeight && rect.bottom > 0) {
                    event.preventDefault();
                    jump();
                }
            }
        });

        drawGame();
    }


});
