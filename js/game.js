// //scape protocol - Copyright (C) 2026 Giovanna Cardoso Takingami
// Licensed under the GNU GPL v3.0. See the LICENSE file for details.

const instruction = document.querySelector(".game-instruction");
const walkingSprites = [
  "./assets/images/characters/FalkronWalkingA.png",
  "./assets/images/characters/FalkronWalkingB.png",
];
const character = document.querySelector(".game-scene__character");
let walkFrame = 0;
let characterPosition = 6;
let gameStarted = false;
let groundMoving = false;
let groundPosition = 0;
const ground = document.querySelector(".game-ground");
let worldSpeed = 4;
let score = 0;
const scoreElement = document.querySelector(".game-hud__score");
const jumpTotalTime = 1000;
const maximumJumpHeight = Math.min(window.innerHeight * 0.35, 300);
let startTime;
let isJumping = false;
const downSprites = [
  "./assets/images/characters/FalkronDownA.png",
  "./assets/images/characters/FalkronDownB.png",
];
let isDown = false;
let minePosition;
const mine = document.querySelector(".game-scene__obstacle--mine");
let isGameOver = false;
let walkInterval;
let scoreInterval;
const tolerance = 15;
const restartButton = document.querySelector(".game-over__restart-btn");
const gameOver = document.querySelector(".game-over");
const scoreRecordElement = document.querySelector(".game-hud__record");
let bestScore = Number(localStorage.getItem("scape-protocol-best-score"));
if (bestScore !== 0) {
  scoreRecordElement.classList.remove("hidden");
  scoreRecordElement.textContent = bestScore.toString().padStart(5, "0");
}
let dronePosition = -350;
const drone = document.querySelector(".game-scene__obstacle--drone");
const key = document.querySelector(".game-instruction__key");
const instructionText = document.querySelector(".game-instruction__text");
let characterGroundPosition;
let activeObstacle = "mine";
let speedRatio = 1;

function walk() {
  changeSprites();
  walkInterval = setInterval(() => {
    changeSprites();
  }, 250);
  moveCharacter();
}

function changeSprites() {
  //Altera os sprites caso o comando de agachar estiver sendo usado
  const sprites = isDown ? downSprites : walkingSprites;
  if (!isJumping) {
    //Altera a proporção do personagem dependendo das sprites a serem usadas
    character.style.width = isDown
      ? "clamp(180px, 13vw, 220px)"
      : "clamp(140px, 9vw, 230px)";
    walkFrame = (walkFrame + 1) % 2;
    character.src = sprites[walkFrame];
  }
}

//Aumenta a posição horizontal do personagem
function moveCharacter() {
  if (characterPosition < 30) {
    characterPosition += 0.25;
    character.style.left = characterPosition + "%";
    requestAnimationFrame(moveCharacter);
  } else {
    //Chão assume o movimento
    if (!groundMoving) {
      groundMoving = true;
      moveGround();
      //Mina começa a se movimentar
      minePosition = -mine.getBoundingClientRect().width;
      moveMine();
      setTimeout(() => {
        if (!isGameOver) {
          //Deixa a instrução visível
          instruction.style.display = "flex";
          instruction.style.opacity = "1";
          //Instrução some
          setTimeout(() => {
            instruction.style.opacity = "0";
            setTimeout(() => {
              instruction.style.display = "none";
            }, 500);
          }, 3000);
        }
      }, 7000);
    }
  }
}

function moveGround() {
  if (!isGameOver) {
    const deltaPercent = (worldSpeed / (window.innerWidth * 2)) * 100;
    groundPosition -= deltaPercent;
    if (groundPosition <= -50) {
      groundPosition = 0;
    }
    ground.style.transform = `translateX(${groundPosition}%)`;
    requestAnimationFrame(moveGround);
  }
}

function startScore() {
  scoreInterval = setInterval(() => {
    score += 1;
    scoreElement.textContent = score.toString().padStart(5, "0");
    if (score % 10 === 0 && score > 30) {
      worldSpeed += 0.5;
      speedRatio = worldSpeed / 4;
    }
  }, 1000);
}

function jump() {
  if (isJumping) return;
  characterGroundPosition = parseFloat(getComputedStyle(character).bottom);
  startTime = performance.now();
  isJumping = true;
  //Altera a sprite do personagem
  character.src = "./assets/images/characters/FalkronJumping.png";
  //Altera a proporção do personagem
  character.style.width = "clamp(130px, 10vw, 160px)";
  requestAnimationFrame(loopJump);
}

function loopJump(now) {
  const timePassed = now - startTime;
  const progress = timePassed / jumpTotalTime;
  const extraHeight = maximumJumpHeight * 4 * progress * (1 - progress);
  if (progress >= 1) {
    character.style.bottom = "";
    isJumping = false;
  } else {
    character.style.bottom = `${characterGroundPosition + extraHeight}px`;
    requestAnimationFrame(loopJump);
  }
}
function spawnObstacle() {
  if (Math.random() < 0.5) {
    activeObstacle = "mine";
    moveMine();
  } else {
    activeObstacle = "drone";
    moveDrone();
  }
}

function moveMine() {
  if (activeObstacle === "mine") {
    minePosition += worldSpeed;
    mine.style.right = minePosition + "px";
    if (minePosition >= window.innerWidth) {
      activeObstacle = null;
      //Reseta a posição da mina
      minePosition = -mine.getBoundingClientRect().width;
      setTimeout(
        () => {
          spawnObstacle();
        },
        randomNumber(2000 / speedRatio, 4000 / speedRatio),
      );
    }
  }
  if (checkCollision(character, mine)) {
    isGameOver = true;
    character.src = "./assets/images/characters/FalkronGameOverMine.png";
    character.style.width = "clamp(160px, 12vw, 210px)";
    character.style.bottom = `${characterGroundPosition - 5}px`;
    //O personagem para de andar
    clearInterval(walkInterval);
    //O score para de contar
    clearInterval(scoreInterval);
    //A tela de Game Over se torna visível
    gameOver.style.display = "flex";
    //O recorde se torna visível
    scoreRecordElement.classList.remove("hidden");
    //salva o melhor score do usuário
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem("scape-protocol-best-score", `${score}`);
    }
    //Escreve o recorde na tela
    scoreRecordElement.textContent = bestScore.toString().padStart(5, "0");
  }
  if (!isGameOver && activeObstacle === "mine") {
    requestAnimationFrame(moveMine);
  }
}

function randomNumber(min, max) {
  return Math.random() * (max - min) + min;
}

function checkCollision(element1, element2) {
  const rect1 = element1.getBoundingClientRect();
  const rect2 = element2.getBoundingClientRect();
  return !(
    rect1.right - tolerance < rect2.left + tolerance ||
    rect2.right - tolerance < rect1.left + tolerance ||
    rect1.bottom - tolerance < rect2.top + tolerance ||
    rect2.bottom - tolerance < rect1.top + tolerance
  );
}

function moveDrone() {
  if (activeObstacle === "drone") {
    dronePosition += worldSpeed;
    drone.style.right = dronePosition + "px";
    if (dronePosition >= window.innerWidth) {
      activeObstacle = null;
      //Reseta a posição do drone
      dronePosition = -350;
      setTimeout(
        () => {
          spawnObstacle();
        },
        randomNumber(2000 / speedRatio, 4000 / speedRatio),
      );
    }
  }
  if (checkCollision(character, drone)) {
    isGameOver = true;
    character.src = "./assets/images/characters/FalkronGameOverDrone.png";
    character.style.width = "clamp(190px, 30vh, 245px)";
    character.style.bottom = `${characterGroundPosition - 5}px`;
    //O personagem para de andar
    clearInterval(walkInterval);
    //O score para de contar
    clearInterval(scoreInterval);
    //A tela de Game Over se torna visível
    gameOver.style.display = "flex";
    //O recorde se torna visível
    scoreRecordElement.classList.remove("hidden");
    //salva o melhor score do usuário
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem("scape-protocol-best-score", `${score}`);
    }
    //Escreve o recorde na tela
    scoreRecordElement.textContent = bestScore.toString().padStart(5, "0");
  }
  if (!isGameOver && activeObstacle === "drone") {
    requestAnimationFrame(moveDrone);
  }
}

//Lógica do espaço
document.addEventListener("keydown", (event) => {
  if (isGameOver) return;
  if (event.code === "Space") {
    event.preventDefault();
    if (!gameStarted) {
      gameStarted = true;
      //Some a instrução
      instruction.style.opacity = "0";
      setTimeout(() => {
        instruction.style.display = "none";
        //Troca a instrução
        key.src = "./assets/images/ui/ArrowKey.png";
        instructionText.textContent = "PARA ABAIXAR";
      }, 500);

      //Personagem começa a andar
      walk();
      //Score começa a contar
      startScore();
    }
    //Personagem pula
    jump();
  }
});

//lógica da seta para baixo
document.addEventListener("keydown", (event) => {
  if (isGameOver) return;
  if (event.code === "ArrowDown") {
    event.preventDefault();
    isDown = true;
  }
});

document.addEventListener("keyup", (event) => {
  if (isGameOver) return;
  if (event.code === "ArrowDown") {
    isDown = false;
  }
});

//Lógica do botão de restart
restartButton.addEventListener("click", () => {
  window.location.href = "game.html";
});
