// Pin positions and game configuration
const PIN_IDS = ['pin-1', 'pin-2', 'pin-3', 'pin-4', 'pin-5', 'pin-6', 'pin-7', 'pin-8', 'pin-9', 'pin-10'];

const PIN_POSITIONS = [
    {"x": 0, "z": -10, "id": "pin-1"},
    {"x": -0.12, "z": -10.21, "id": "pin-2"},
    {"x": 0.12, "z": -10.21, "id": "pin-3"},
    {"x": -0.24, "z": -10.42, "id": "pin-4"},
    {"x": 0, "z": -10.42, "id": "pin-5"},
    {"x": 0.24, "z": -10.42, "id": "pin-6"},
    {"x": -0.36, "z": -10.63, "id": "pin-7"},
    {"x": -0.12, "z": -10.63, "id": "pin-8"},
    {"x": 0.12, "z": -10.63, "id": "pin-9"},
    {"x": 0.36, "z": -10.63, "id": "pin-10"}
];

const GAME_SETTINGS = {
    maxFrames: 10,
    maxPins: 10,
    minPower: 1,
    maxPower: 10,
    baseForce: 3,
    settleTime: 4000,
    aimRange: 30
};

AFRAME.registerComponent('game-manager', {
    schema: {},
    
    init: function () {
        console.log("Game manager initializing...");
        this.setupEventListeners();
        
        // Wait for scene and physics to be ready
        this.el.sceneEl.addEventListener('loaded', () => {
            console.log("Scene loaded event fired");
            setTimeout(() => {
                this.onSceneLoaded();
            }, 2000); // Give extra time for physics engine
        });
    },

    onSceneLoaded: function() {
        console.log("=== INITIALIZING BOWLING GAME ===");
        
        // Hide loading screen
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            setTimeout(() => {
                loadingScreen.classList.add('hidden');
            }, 1000);
        }
        
        // Initialize game state
        this.power = 5;
        this.aim = 0;
        this.isThrowing = false;
        this.isGameOver = false;
        this.ballSettling = false;
        this.currentPinsDown = 0;
        
        // Get game elements
        this.ball = document.querySelector('#bowling-ball');
        this.pinsContainer = document.querySelector('#pins');
        this.aimIndicator3D = document.querySelector('#aim-indicator-3d');
        
        // Get pins from HTML
        this.pins = PIN_IDS.map(id => {
            const pin = document.querySelector(`#${id}`);
            if (pin) {
                pin.originalPosition = PIN_POSITIONS.find(p => p.id === id);
                pin.fallen = false;
            }
            return pin;
        }).filter(pin => pin !== null);
        
        // Get UI elements
        this.powerValueHUD = document.getElementById('power-value');
        this.aimValueHUD = document.getElementById('aim-value');
        this.currentFrameHUD = document.getElementById('current-frame');
        this.currentThrowHUD = document.getElementById('current-throw');
        this.totalScoreHUD = document.getElementById('total-score');
        this.pinsDownHUD = document.getElementById('pins-down');
        this.frameBreakdownHUD = document.getElementById('frame-breakdown');
        this.gameStatusHUD = document.getElementById('game-status-hud');
        this.gameMessageEl = document.getElementById('game-message');
        this.messageTextEl = document.getElementById('message-text');
        
        // Visual indicators
        this.powerFill = document.getElementById('power-fill');
        this.aimPointer = document.getElementById('aim-pointer');

        this.initialBallPosition = { x: 0, y: 0.5, z: 7 };
        
        console.log(`Found ${this.pins.length} pins`);
        console.log("Ball element:", this.ball ? "Found" : "NOT FOUND");
        
        // Initialize physics after delay
        setTimeout(() => {
            this.initializePhysics();
            setTimeout(() => {
                this.resetGame();
            }, 1000);
        }, 1000);
    },

    initializePhysics: function() {
        console.log("=== INITIALIZING PHYSICS ===");
        
        // Check if physics system is ready
        if (!this.el.sceneEl.systems.physics) {
            console.log("Physics system not ready, retrying...");
            setTimeout(() => this.initializePhysics(), 500);
            return;
        }
        
        console.log("Physics system ready!");
        
        // Initialize ball physics - make sure it has proper physics body
        if (this.ball) {
            console.log("Setting up ball physics...");
            
            // Remove any existing physics body
            if (this.ball.hasAttribute('dynamic-body')) {
                this.ball.removeAttribute('dynamic-body');
            }
            
            // Set physics properties with proper settings for visibility and control
            this.ball.setAttribute('dynamic-body', {
                mass: 5,
                shape: 'sphere',
                sphereRadius: 0.11,
                linearDamping: 0.1,
                angularDamping: 0.1
            });
            
            // Ensure ball is visible and positioned correctly
            this.ball.setAttribute('visible', true);
            this.ball.setAttribute('position', `${this.initialBallPosition.x} ${this.initialBallPosition.y} ${this.initialBallPosition.z}`);
            
            console.log("Ball physics initialized and positioned at starting point");
        }
        
        // Initialize pin physics
        this.pins.forEach((pin, index) => {
            if (pin) {
                console.log(`Setting up physics for ${pin.id}`);
                
                // Remove existing physics
                if (pin.hasAttribute('dynamic-body')) {
                    pin.removeAttribute('dynamic-body');
                }
                
                // Set physics properties
                pin.setAttribute('dynamic-body', {
                    mass: 0.8,
                    shape: 'box'
                });
                
                pin.fallen = false;
            }
        });
        
        console.log("Physics initialization complete!");
    },

    setupEventListeners: function() {
        window.addEventListener('keydown', (e) => {
            if (this.isGameOver) {
                if (e.code === 'KeyR') {
                    this.resetGame();
                }
                return;
            }

            switch(e.code) {
                case 'Space':
                    e.preventDefault();
                    if (!this.isThrowing && !this.ballSettling) {
                        this.throwBall();
                    }
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this.adjustPower(1);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.adjustPower(-1);
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    this.adjustAim(-2);
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.adjustAim(2);
                    break;
                case 'KeyR':
                    this.resetGame();
                    break;
            }
        });
    },

    adjustPower: function(delta) {
        this.power = Math.max(GAME_SETTINGS.minPower, 
                             Math.min(GAME_SETTINGS.maxPower, this.power + delta));
        this.updatePowerDisplay();
        console.log(`Power adjusted to: ${this.power}`);
    },

    adjustAim: function(delta) {
        this.aim = Math.max(-GAME_SETTINGS.aimRange, 
                           Math.min(GAME_SETTINGS.aimRange, this.aim + delta));
        this.updateAimDisplay();
        console.log(`Aim adjusted to: ${this.aim}°`);
    },

    updatePowerDisplay: function() {
        if (this.powerValueHUD) {
            this.powerValueHUD.textContent = this.power;
        }
        
        if (this.powerFill) {
            const powerRatio = this.power / GAME_SETTINGS.maxPower;
            this.powerFill.style.height = `${powerRatio * 100}%`;
        }
    },

    updateAimDisplay: function() {
        if (this.aimValueHUD) {
            this.aimValueHUD.textContent = `${this.aim}°`;
        }
        
        if (this.aimPointer) {
            const aimRatio = (this.aim + GAME_SETTINGS.aimRange) / (2 * GAME_SETTINGS.aimRange);
            this.aimPointer.style.left = `${aimRatio * 100}%`;
        }
        
        if (this.aimIndicator3D) {
            this.aimIndicator3D.setAttribute('rotation', `0 ${this.aim} 0`);
        }
    },

    resetGame: function() {
        console.log("=== STARTING NEW GAME ===");
        
        // Initialize scoring
        this.scorecard = Array(10).fill(null).map(() => ({ 
            throws: [], 
            bonus: '', 
            frameScore: 0,
            isComplete: false
        }));
        this.currentFrame = 0;
        this.currentThrow = 0;
        this.totalScore = 0;
        this.currentPinsDown = 0;
        this.isGameOver = false;
        this.isThrowing = false;
        this.ballSettling = false;
        
        // Reset controls
        this.power = 5;
        this.aim = 0;
        
        this.hideMessage();
        this.resetPins();
        
        setTimeout(() => {
            this.resetBall();
        }, 500);
        
        this.updatePowerDisplay();
        this.updateAimDisplay();
        this.updateUI();
        
        console.log("Game reset complete - Ready to play!");
    },

    resetPins: function() {
        console.log("Resetting pins...");
        
        this.pins.forEach((pin, i) => {
            if (pin && pin.body) {
                const pos = PIN_POSITIONS[i];
                pin.body.position.set(pos.x, 0.2, pos.z);
                pin.body.velocity.set(0, 0, 0);
                pin.body.angularVelocity.set(0, 0, 0);
                pin.body.quaternion.set(0, 0, 0, 1);
                pin.setAttribute('visible', true);
                pin.setAttribute('color', '#ffffff');
                pin.fallen = false;
            }
        });
        
        this.currentPinsDown = 0;
        console.log("All pins reset to standing position");
    },

    resetBall: function() {
        console.log("Resetting ball to starting position...");
        
        if (this.ball && this.ball.body) {
            this.ball.body.position.set(
                this.initialBallPosition.x, 
                this.initialBallPosition.y, 
                this.initialBallPosition.z
            );
            this.ball.body.velocity.set(0, 0, 0);
            this.ball.body.angularVelocity.set(0, 0, 0);
            this.ball.body.quaternion.set(0, 0, 0, 1);
        }
        
        // Force ball position and visibility
        if (this.ball) {
            this.ball.setAttribute('visible', true);
            this.ball.setAttribute('position', `${this.initialBallPosition.x} ${this.initialBallPosition.y} ${this.initialBallPosition.z}`);
        }
        
        this.isThrowing = false;
        this.ballSettling = false;
        
        console.log("Ball reset and visible at starting position");
    },

    throwBall: function() {
        if (!this.ball || !this.ball.body || this.isThrowing) {
            console.log("Cannot throw ball - not ready or already throwing");
            return;
        }

        console.log(`=== THROWING BALL === Power: ${this.power}, Aim: ${this.aim}°`);
        
        this.isThrowing = true;
        this.ballSettling = false;

        // FIXED PHYSICS: Calculate force with proper lane targeting
        const baseForce = 20; // Stronger base force
        const forceMultiplier = baseForce + (this.power - 1) * 3;
        
        // Convert aim from degrees to radians with much smaller effect
        const aimRadians = (this.aim * Math.PI) / 180;
        
        // Apply minimal horizontal force to keep ball on lane
        const forceX = Math.sin(aimRadians) * forceMultiplier * 0.1; // Much smaller multiplier
        const forceZ = -forceMultiplier; // Strong negative Z to go down lane
        const forceY = 0;

        console.log(`Applying CORRECTED force: X=${forceX}, Y=${forceY}, Z=${forceZ}`);

        // Apply impulse force to ball
        const impulse = new CANNON.Vec3(forceX, forceY, forceZ);
        this.ball.body.applyImpulse(impulse, this.ball.body.position);
        
        // Reduce spin to prevent erratic movement
        const spinForce = 1 + this.power * 0.1;
        this.ball.body.angularVelocity.set(0, 0, spinForce);

        console.log("Ball thrown with corrected physics!");
        
        // Show throwing message
        if (this.gameStatusHUD) {
            this.gameStatusHUD.textContent = "Ball rolling down the lane...";
        }

        // Monitor for pin collisions more actively
        this.monitorBallPosition();

        // Wait for ball to settle
        setTimeout(() => {
            this.handleThrowEnd();
        }, GAME_SETTINGS.settleTime);
    },

    monitorBallPosition: function() {
        const checkInterval = setInterval(() => {
            if (!this.ball || this.ballSettling) {
                clearInterval(checkInterval);
                return;
            }

            const ballPos = this.ball.object3D.position;
            console.log(`Ball position: X=${ballPos.x.toFixed(2)}, Y=${ballPos.y.toFixed(2)}, Z=${ballPos.z.toFixed(2)}`);
            
            // Check if ball reached pin area
            if (ballPos.z < -9) {
                console.log("Ball has reached pin area!");
                this.checkPinCollisions();
            }

            // Stop monitoring if ball goes too far or stops
            if (ballPos.z < -12 || Math.abs(ballPos.x) > 1.5) {
                clearInterval(checkInterval);
            }
        }, 200);
    },

    checkPinCollisions: function() {
        if (!this.ball) return;

        const ballPos = this.ball.object3D.position;
        
        this.pins.forEach((pin, index) => {
            if (pin && pin.getAttribute('visible') && !pin.fallen) {
                const pinPos = pin.object3D.position;
                const distance = ballPos.distanceTo(pinPos);
                
                // More generous collision detection
                if (distance < 0.4) {
                    console.log(`COLLISION DETECTED: Ball hit pin ${index + 1}!`);
                    this.knockDownPin(pin, index);
                }
            }
        });
    },

    knockDownPin: function(pin, index) {
        if (pin.fallen) return;

        console.log(`Knocking down pin ${index + 1}`);
        
        // Apply physics force to knock over pin
        if (pin.body) {
            const knockForce = new CANNON.Vec3(
                (Math.random() - 0.5) * 5,
                0,
                -3
            );
            pin.body.applyImpulse(knockForce, pin.body.position);
        }

        // Mark pin as fallen and change color
        pin.fallen = true;
        pin.setAttribute('color', '#ff6666');
        
        // Also knock down nearby pins for more realistic effect
        this.knockDownNearbyPins(index);
    },

    knockDownNearbyPins: function(centerIndex) {
        const centerPos = PIN_POSITIONS[centerIndex];
        
        this.pins.forEach((pin, index) => {
            if (pin && !pin.fallen && index !== centerIndex) {
                const pinPos = PIN_POSITIONS[index];
                const distance = Math.sqrt(
                    Math.pow(centerPos.x - pinPos.x, 2) + 
                    Math.pow(centerPos.z - pinPos.z, 2)
                );
                
                // Knock down pins within range
                if (distance < 0.25 && Math.random() > 0.3) {
                    console.log(`Chain reaction: knocking down pin ${index + 1}`);
                    this.knockDownPin(pin, index);
                }
            }
        });
    },

    handleThrowEnd: function() {
        console.log("=== HANDLING THROW END ===");
        
        this.ballSettling = true;
        
        // Count fallen pins
        const pinsDown = this.countFallenPins();
        console.log(`Pins knocked down this throw: ${pinsDown}`);
        
        this.currentPinsDown = pinsDown;
        this.updateScore(pinsDown);
        this.checkForSpecialThrows(pinsDown);
        
        // Wait a bit then prepare next throw
        setTimeout(() => {
            this.prepareNextThrow();
        }, 2000);
    },

    countFallenPins: function() {
        let fallenCount = 0;
        
        this.pins.forEach((pin, index) => {
            if (!pin) return;
            
            if (pin.fallen) {
                fallenCount++;
            } else {
                // Check physics-based falling
                const position = pin.object3D.position;
                const rotation = pin.object3D.rotation;
                const originalPos = PIN_POSITIONS[index];
                
                // Check if pin has fallen based on position and rotation
                const positionChange = Math.abs(position.x - originalPos.x) + Math.abs(position.z - originalPos.z);
                const rotationChange = Math.abs(rotation.x) + Math.abs(rotation.z);
                const heightDrop = position.y < 0.1;
                
                const isFallen = heightDrop || rotationChange > 0.4 || positionChange > 0.15;
                
                if (isFallen) {
                    pin.setAttribute('color', '#ff6666');
                    pin.fallen = true;
                    fallenCount++;
                    console.log(`Pin ${index + 1} detected as fallen`);
                }
            }
        });
        
        console.log(`Total pins fallen: ${fallenCount}`);
        return fallenCount;
    },

    updateScore: function(pinsDown) {
        const frame = this.scorecard[this.currentFrame];
        frame.throws.push(pinsDown);
        
        const totalPinsThisFrame = frame.throws.reduce((a, b) => a + b, 0);
        
        console.log(`Frame ${this.currentFrame + 1}, Throw ${this.currentThrow + 1}: ${pinsDown} pins (Total: ${totalPinsThisFrame})`);
        
        // Check for strike or spare
        if (this.currentThrow === 0 && totalPinsThisFrame === 10) {
            frame.bonus = 'strike';
            console.log("STRIKE!");
        } else if (this.currentThrow === 1 && totalPinsThisFrame === 10) {
            frame.bonus = 'spare';
            console.log("SPARE!");
        }
        
        this.calculateTotalScore();
        this.updateUI();
    },

    checkForSpecialThrows: function(pinsDown) {
        const frame = this.scorecard[this.currentFrame];
        const totalPinsThisFrame = frame.throws.reduce((a, b) => a + b, 0);
        
        if (this.currentThrow === 0 && totalPinsThisFrame === 10) {
            this.showMessage('STRIKE!', 'strike');
        } else if (this.currentThrow === 1 && totalPinsThisFrame === 10) {
            this.showMessage('SPARE!', 'spare');
        } else if (pinsDown === 0) {
            this.showMessage('Miss - Try adjusting your aim!', 'miss');
        } else {
            this.showMessage(`${pinsDown} pins knocked down!`, 'normal');
        }
    },

    showMessage: function(text, type) {
        console.log(`Showing message: ${text} (${type})`);
        
        if (this.gameStatusHUD) {
            this.gameStatusHUD.textContent = text;
        }
        
        if (this.gameMessageEl && this.messageTextEl) {
            this.messageTextEl.textContent = text;
            this.gameMessageEl.className = `game-message ${type}`;
            
            setTimeout(() => {
                this.hideMessage();
            }, 3000);
        }
    },

    hideMessage: function() {
        if (this.gameMessageEl) {
            this.gameMessageEl.classList.add('hidden');
        }
    },

    calculateTotalScore: function() {
        let totalScore = 0;
        
        for (let i = 0; i < 10; i++) {
            const frame = this.scorecard[i];
            if (!frame || frame.throws.length === 0) continue;
            
            let frameScore = frame.throws.reduce((a, b) => a + b, 0);
            
            // Add bonuses for strikes and spares (simplified)
            if (i < 9) {
                if (frame.bonus === 'strike') {
                    frameScore += this.getStrikeBonus(i);
                } else if (frame.bonus === 'spare') {
                    frameScore += this.getSpareBonus(i);
                }
            }
            
            totalScore += frameScore;
            frame.frameScore = totalScore;
        }
        
        this.totalScore = totalScore;
    },

    getStrikeBonus: function(frameIndex) {
        const nextFrame = this.scorecard[frameIndex + 1];
        if (!nextFrame || nextFrame.throws.length === 0) return 0;
        
        if (nextFrame.bonus === 'strike' && frameIndex < 8) {
            const frameAfterNext = this.scorecard[frameIndex + 2];
            return 10 + (frameAfterNext && frameAfterNext.throws[0] ? frameAfterNext.throws[0] : 0);
        }
        
        return nextFrame.throws[0] + (nextFrame.throws[1] || 0);
    },

    getSpareBonus: function(frameIndex) {
        const nextFrame = this.scorecard[frameIndex + 1];
        return nextFrame && nextFrame.throws[0] ? nextFrame.throws[0] : 0;
    },

    prepareNextThrow: function() {
        const frame = this.scorecard[this.currentFrame];
        const totalPinsThisFrame = frame.throws.reduce((a, b) => a + b, 0);
        
        console.log(`Preparing next throw. Current frame: ${this.currentFrame + 1}, throw: ${this.currentThrow + 1}`);
        
        if (this.currentFrame < 9) {
            // Regular frames 1-9
            if (this.currentThrow === 0 && totalPinsThisFrame === 10) {
                // Strike - move to next frame
                this.currentFrame++;
                this.currentThrow = 0;
                this.resetPins();
            } else if (this.currentThrow === 1) {
                // End of frame after second throw
                this.currentFrame++;
                this.currentThrow = 0;
                this.resetPins();
            } else {
                // Second throw in same frame
                this.currentThrow = 1;
            }
        } else {
            // 10th frame special rules (simplified)
            if (totalPinsThisFrame === 10 && this.currentThrow < 2) {
                this.currentThrow++;
                if (this.currentThrow === 1 || (this.currentThrow === 2 && frame.throws[1] === 10)) {
                    this.resetPins();
                }
            } else if (this.currentThrow === 0) {
                this.currentThrow = 1;
            } else {
                this.endGame();
                return;
            }
        }
        
        if (this.currentFrame >= 10) {
            this.endGame();
            return;
        }
        
        console.log(`Next: Frame ${this.currentFrame + 1}, Throw ${this.currentThrow + 1}`);
        
        this.resetBall();
        this.updateUI();
    },

    endGame: function() {
        this.isGameOver = true;
        const finalScore = this.totalScore;
        
        console.log(`=== GAME OVER === Final Score: ${finalScore}`);
        
        this.showMessage(`GAME OVER! Final Score: ${finalScore} - Press R to restart`, 'game-over');
        
        if (this.gameStatusHUD) {
            this.gameStatusHUD.textContent = `Final Score: ${finalScore} - Press R to restart`;
        }
    },

    updateUI: function() {
        if (this.isGameOver) return;
        
        if (this.currentFrameHUD) {
            this.currentFrameHUD.textContent = Math.min(this.currentFrame + 1, 10);
        }
        
        if (this.currentThrowHUD) {
            this.currentThrowHUD.textContent = this.currentThrow + 1;
        }
        
        if (this.totalScoreHUD) {
            this.totalScoreHUD.textContent = this.totalScore;
        }
        
        if (this.pinsDownHUD) {
            this.pinsDownHUD.textContent = this.currentPinsDown;
        }
        
        // Update frame breakdown
        if (this.frameBreakdownHUD) {
            let frames = [];
            for (let i = 0; i < Math.min(10, this.scorecard.length); i++) {
                const frame = this.scorecard[i];
                if (frame && frame.throws.length > 0) {
                    let frameText = `F${i+1}: `;
                    if (frame.bonus === 'strike') {
                        frameText += 'X';
                    } else if (frame.bonus === 'spare') {
                        frameText += `${frame.throws[0]}/`;
                    } else {
                        frameText += frame.throws.join('-');
                    }
                    if (frame.frameScore > 0) {
                        frameText += ` (${frame.frameScore})`;
                    }
                    frames.push(frameText);
                }
            }
            this.frameBreakdownHUD.innerHTML = frames.map(f => `<div class="frame-score">${f}</div>`).join('');
        }
    }
});

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, A-Frame bowling game initializing...');
});