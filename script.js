// Game Manager Class
class ChessGame {
    constructor() {
        this.board = Array(8).fill().map(() => Array(8).fill(null));
        this.currentPlayer = 'white';
        this.selectedPiece = null;
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.gameActive = false;
        this.whiteTime = 900; // 15 minutes in seconds
        this.blackTime = 900;
        this.timerInterval = null;
        this.settings = {
            soundEnabled: true,
            animationsEnabled: true,
            timeControl: 10
        };
        
        this.initElements();
        this.initEventListeners();
        this.loadSettings();
        this.initGame();
    }
    
    initElements() {
        this.chessBoard = document.getElementById('chessBoard');
        this.turnIndicator = document.getElementById('statusIndicator');
        this.moveHistoryElement = document.getElementById('moveHistory');
        this.whiteCapturedElement = document.getElementById('whiteCaptured');
        this.blackCapturedElement = document.getElementById('blackCaptured');
        this.whiteTimerElement = document.getElementById('whiteTimer');
        this.blackTimerElement = document.getElementById('blackTimer');
        this.moveSound = document.getElementById('moveSound');
        this.captureSound = document.getElementById('captureSound');
    }
    
    initEventListeners() {
        document.getElementById('newGameBtn').addEventListener('click', () => this.handleNewGame());
        document.getElementById('helpBtn').addEventListener('click', () => this.showModal('helpModal'));
        document.getElementById('settingsBtn').addEventListener('click', () => this.showModal('settingsModal'));
        document.getElementById('exitBtn').addEventListener('click', () => this.handleExit());
        document.getElementById('saveSettingsBtn').addEventListener('click', () => this.saveSettings());
        
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', () => this.closeModals());
        });
        
        window.addEventListener('click', (event) => {
            if (event.target.classList.contains('modal')) {
                this.closeModals();
            }
        });
    }
    
    initGame() {
        this.createEmptyBoard();
        this.setupPieces();
        this.renderBoard();
        this.gameActive = true;
        this.currentPlayer = 'white';
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.updateCapturedPieces();
        this.updateTurnIndicator();
        this.moveHistoryElement.innerHTML = '';
        this.resetTimers();
        this.startTimer();
    }
    
    createEmptyBoard() {
        this.board = Array(8).fill().map(() => Array(8).fill(null));
    }
    
    setupPieces() {
        // Pawns
        for (let i = 0; i < 8; i++) {
            this.board[1][i] = { type: 'pawn', color: 'black', hasMoved: false };
            this.board[6][i] = { type: 'pawn', color: 'white', hasMoved: false };
        }
        
        // Rooks
        this.board[0][0] = this.board[0][7] = { type: 'rook', color: 'black', hasMoved: false };
        this.board[7][0] = this.board[7][7] = { type: 'rook', color: 'white', hasMoved: false };
        
        // Knights
        this.board[0][1] = this.board[0][6] = { type: 'knight', color: 'black' };
        this.board[7][1] = this.board[7][6] = { type: 'knight', color: 'white' };
        
        // Bishops
        this.board[0][2] = this.board[0][5] = { type: 'bishop', color: 'black' };
        this.board[7][2] = this.board[7][5] = { type: 'bishop', color: 'white' };
        
        // Queens
        this.board[0][3] = { type: 'queen', color: 'black' };
        this.board[7][3] = { type: 'queen', color: 'white' };
        
        // Kings
        this.board[0][4] = { type: 'king', color: 'black', hasMoved: false };
        this.board[7][4] = { type: 'king', color: 'white', hasMoved: false };
    }
    
    renderBoard() {
        this.chessBoard.innerHTML = '';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = `square ${(row + col) % 2 === 0 ? 'square-light' : 'square-dark'}`;
                square.dataset.row = row;
                square.dataset.col = col;
                
                if (this.board[row][col]) {
                    const piece = document.createElement('div');
                    piece.className = `piece ${this.board[row][col].color}`;
                    piece.textContent = this.getPieceSymbol(this.board[row][col]);
                    piece.dataset.color = this.board[row][col].color;
                    piece.draggable = true;
                    
                    // Add drag events for pieces
                    piece.addEventListener('dragstart', (e) => this.handleDragStart(e, row, col));
                    piece.addEventListener('dragend', () => this.handleDragEnd());
                    
                    square.appendChild(piece);
                }
                
                // Add drop events for squares
                square.addEventListener('dragover', (e) => e.preventDefault());
                square.addEventListener('drop', (e) => this.handleDrop(e, row, col));
                square.addEventListener('click', () => this.handleSquareClick(row, col));
                
                this.chessBoard.appendChild(square);
            }
        }
    }
    
    getPieceSymbol(piece) {
        const symbols = {
            king: { white: '♔', black: '♚' },
            queen: { white: '♕', black: '♛' },
            rook: { white: '♖', black: '♜' },
            bishop: { white: '♗', black: '♝' },
            knight: { white: '♘', black: '♞' },
            pawn: { white: '♙', black: '♟' }
        };
        return symbols[piece.type][piece.color];
    }
    
    handleSquareClick(row, col) {
        if (!this.gameActive) return;
        
        const square = this.board[row][col];
        
        // If no piece is selected and the square has a piece of the current player's color
        if (!this.selectedPiece && square && square.color === this.currentPlayer) {
            this.selectedPiece = { row, col, piece: square };
            this.highlightValidMoves(row, col);
            return;
        }
        
        // If a piece is already selected
        if (this.selectedPiece) {
            // If clicking on the same piece, deselect it
            if (this.selectedPiece.row === row && this.selectedPiece.col === col) {
                this.clearHighlights();
                this.selectedPiece = null;
                return;
            }
            
            // If clicking on another piece of the same color, select that piece instead
            if (square && square.color === this.currentPlayer) {
                this.clearHighlights();
                this.selectedPiece = { row, col, piece: square };
                this.highlightValidMoves(row, col);
                return;
            }
            
            // Check if the move is valid
            if (this.isValidMove(this.selectedPiece.row, this.selectedPiece.col, row, col)) {
                this.makeMove(this.selectedPiece.row, this.selectedPiece.col, row, col);
            }
            
            this.clearHighlights();
            this.selectedPiece = null;
        }
    }
    
    handleDragStart(e, row, col) {
        if (!this.gameActive || this.board[row][col].color !== this.currentPlayer) {
            e.preventDefault();
            return;
        }
        
        this.selectedPiece = { row, col, piece: this.board[row][col] };
        e.dataTransfer.setData('text/plain', `${row},${col}`);
        e.target.classList.add('dragging');
        this.highlightValidMoves(row, col);
    }
    
    handleDragEnd() {
        document.querySelectorAll('.piece').forEach(p => p.classList.remove('dragging'));
        this.clearHighlights();
        this.selectedPiece = null;
    }
    
    handleDrop(e, toRow, toCol) {
        e.preventDefault();
        if (!this.selectedPiece) return;
        
        const [fromRow, fromCol] = e.dataTransfer.getData('text/plain').split(',').map(Number);
        
        if (this.isValidMove(fromRow, fromCol, toRow, toCol)) {
            this.makeMove(fromRow, fromCol, toRow, toCol);
        }
    }
    
    highlightValidMoves(row, col) {
        const squares = document.querySelectorAll('.square');
        
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (this.isValidMove(row, col, r, c)) {
                    const index = r * 8 + c;
                    squares[index].classList.add('square-highlight');
                }
            }
        }
        
        // Highlight selected piece
        const selectedIndex = row * 8 + col;
        squares[selectedIndex].classList.add('square-selected');
    }
    
    clearHighlights() {
        document.querySelectorAll('.square').forEach(square => {
            square.classList.remove('square-highlight', 'square-selected');
        });
    }
    
    isValidMove(fromRow, fromCol, toRow, toCol) {
        const piece = this.board[fromRow][fromCol];
        if (!piece) return false;
        
        // Can't capture your own piece
        if (this.board[toRow][toCol] && this.board[toRow][toCol].color === piece.color) {
            return false;
        }
        
        switch (piece.type) {
            case 'pawn': return this.isValidPawnMove(fromRow, fromCol, toRow, toCol);
            case 'rook': return this.isValidRookMove(fromRow, fromCol, toRow, toCol);
            case 'knight': return this.isValidKnightMove(fromRow, fromCol, toRow, toCol);
            case 'bishop': return this.isValidBishopMove(fromRow, fromCol, toRow, toCol);
            case 'queen': return this.isValidQueenMove(fromRow, fromCol, toRow, toCol);
            case 'king': return this.isValidKingMove(fromRow, fromCol, toRow, toCol);
            default: return false;
        }
    }
    
    isValidPawnMove(fromRow, fromCol, toRow, toCol) {
        const piece = this.board[fromRow][fromCol];
        const direction = piece.color === 'white' ? -1 : 1;
        const startRow = piece.color === 'white' ? 6 : 1;
        
        // Normal move
        if (fromCol === toCol && !this.board[toRow][toCol]) {
            // Move one square forward
            if (toRow === fromRow + direction) return true;
            // Move two squares from starting position
            if (fromRow === startRow && 
                toRow === fromRow + 2 * direction && 
                !this.board[fromRow + direction][fromCol]) {
                return true;
            }
        }
        // Capture
        if (Math.abs(toCol - fromCol) === 1 && 
            toRow === fromRow + direction &&
            this.board[toRow][toCol] && 
            this.board[toRow][toCol].color !== piece.color) {
            return true;
        }
        return false;
    }
    
    isValidRookMove(fromRow, fromCol, toRow, toCol) {
        return (fromRow === toRow || fromCol === toCol) && 
               this.isPathClear(fromRow, fromCol, toRow, toCol);
    }
    
    isValidKnightMove(fromRow, fromCol, toRow, toCol) {
        return (Math.abs(fromRow - toRow) === 2 && Math.abs(fromCol - toCol) === 1) || 
               (Math.abs(fromRow - toRow) === 1 && Math.abs(fromCol - toCol) === 2);
    }
    
    isValidBishopMove(fromRow, fromCol, toRow, toCol) {
        return Math.abs(fromRow - toRow) === Math.abs(fromCol - toCol) && 
               this.isPathClear(fromRow, fromCol, toRow, toCol);
    }
    
    isValidQueenMove(fromRow, fromCol, toRow, toCol) {
        return (fromRow === toRow || fromCol === toCol || 
                Math.abs(fromRow - toRow) === Math.abs(fromCol - toCol)) && 
               this.isPathClear(fromRow, fromCol, toRow, toCol);
    }
    
    isValidKingMove(fromRow, fromCol, toRow, toCol) {
        return Math.abs(fromRow - toRow) <= 1 && Math.abs(fromCol - toCol) <= 1;
    }
    
    isPathClear(fromRow, fromCol, toRow, toCol) {
        const rowStep = fromRow === toRow ? 0 : (fromRow < toRow ? 1 : -1);
        const colStep = fromCol === toCol ? 0 : (fromCol < toCol ? 1 : -1);
        
        let row = fromRow + rowStep;
        let col = fromCol + colStep;
        
        while (row !== toRow || col !== toCol) {
            if (this.board[row][col]) return false;
            row += rowStep;
            col += colStep;
        }
        
        return true;
    }
    
    makeMove(fromRow, fromCol, toRow, toCol) {
        const piece = this.board[fromRow][fromCol];
        const captured = this.board[toRow][toCol];
        
        // Play sound
        if (this.settings.soundEnabled) {
            if (captured) {
                this.captureSound.currentTime = 0;
                this.captureSound.play();
            } else {
                this.moveSound.currentTime = 0;
                this.moveSound.play();
            }
        }
        
        // Record the move
        const moveNotation = this.getMoveNotation(piece, fromRow, fromCol, toRow, toCol, captured);
        this.moveHistory.push(moveNotation);
        this.updateMoveHistory();
        
        // Mark piece as moved (for pawns, kings, rooks)
        if (piece.type === 'pawn' || piece.type === 'king' || piece.type === 'rook') {
            piece.hasMoved = true;
        }
        
        // Handle capture
        if (captured) {
            this.capturedPieces[this.currentPlayer].push(captured);
            this.updateCapturedPieces();
            
            // Animate captured piece
            if (this.settings.animationsEnabled) {
                const capturedElement = document.querySelector(`.square[data-row="${toRow}"][data-col="${toCol}"] .piece`);
                if (capturedElement) {
                    capturedElement.classList.add('piece-capture');
                    setTimeout(() => {
                        capturedElement.remove();
                    }, 200);
                }
            }
        }
        
        // Perform the move
        this.board[toRow][toCol] = piece;
        this.board[fromRow][fromCol] = null;
        
        // Check for pawn promotion
        if (piece.type === 'pawn' && (toRow === 0 || toRow === 7)) {
            // Promote to queen (simplified)
            this.board[toRow][toCol].type = 'queen';
        }
        
        // Switch player
        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        this.updateTurnIndicator();
        
        // Animate moved piece
        if (this.settings.animationsEnabled) {
            const movedPiece = document.querySelector(`.square[data-row="${toRow}"][data-col="${toCol}"] .piece`);
            if (movedPiece) {
                movedPiece.classList.add('piece-move');
                setTimeout(() => {
                    movedPiece.classList.remove('piece-move');
                }, 300);
            }
        }
        
        this.renderBoard();
    }
    
    getMoveNotation(piece, fromRow, fromCol, toRow, toCol, captured) {
        const pieceSymbol = piece.type === 'knight' ? 'N' : 
                          piece.type === 'bishop' ? 'B' : 
                          piece.type === 'rook' ? 'R' : 
                          piece.type === 'queen' ? 'Q' : 
                          piece.type === 'king' ? 'K' : '';
        
        const fromFile = String.fromCharCode(97 + fromCol);
        const fromRank = 8 - fromRow;
        const toFile = String.fromCharCode(97 + toCol);
        const toRank = 8 - toRow;
        
        const captureSymbol = captured ? 'x' : '';
        
        return `<div class="history-move">${this.moveHistory.length + 1}. ${pieceSymbol}${fromFile}${fromRank}${captureSymbol}${toFile}${toRank}</div>`;
    }
    
    updateMoveHistory() {
        this.moveHistoryElement.innerHTML = this.moveHistory.join('');
        this.moveHistoryElement.scrollTop = this.moveHistoryElement.scrollHeight;
    }
    
    updateCapturedPieces() {
        this.whiteCapturedElement.innerHTML = this.capturedPieces.white
            .map(p => `<span class="captured-piece">${this.getPieceSymbol(p)}</span>`)
            .join('');
        
        this.blackCapturedElement.innerHTML = this.capturedPieces.black
            .map(p => `<span class="captured-piece">${this.getPieceSymbol(p)}</span>`)
            .join('');
    }
    
    updateTurnIndicator() {
        this.turnIndicator.textContent = `${this.currentPlayer === 'white' ? 'White' : 'Black'}'s turn`;
        this.turnIndicator.style.color = this.currentPlayer === 'white' ? '#2c3e50' : '#ecf0f1';
        this.turnIndicator.style.backgroundColor = this.currentPlayer === 'white' ? '#ecf0f1' : '#2c3e50';
    }
    
    resetTimers() {
        this.whiteTime = this.settings.timeControl * 60;
        this.blackTime = this.settings.timeControl * 60;
        this.updateTimers();
    }
    
    startTimer() {
        if (this.timerInterval) clearInterval(this.timerInterval);
        
        this.timerInterval = setInterval(() => {
            if (this.currentPlayer === 'white') {
                this.whiteTime--;
            } else {
                this.blackTime--;
            }
            
            this.updateTimers();
            
            // Check for timeout
            if (this.whiteTime <= 0 || this.blackTime <= 0) {
                this.endGame(this.whiteTime <= 0 ? 'black' : 'white', 'timeout');
            }
        }, 1000);
    }
    
    updateTimers() {
        const formatTime = (seconds) => {
            const mins = Math.floor(seconds / 60);
            const secs = seconds % 60;
            return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
        };
        
        this.whiteTimerElement.textContent = formatTime(this.whiteTime);
        this.blackTimerElement.textContent = formatTime(this.blackTime);
    }
    
    endGame(winner, reason) {
        this.gameActive = false;
        clearInterval(this.timerInterval);
        
        let message = `Game over - ${winner === 'white' ? 'White' : 'Black'} wins!`;
        if (reason === 'timeout') message += ' (timeout)';
        
        this.turnIndicator.textContent = message;
        alert(message);
    }
    
    handleNewGame() {
        if (confirm('Start a new game? Current game will be lost.')) {
            this.initGame();
        }
    }
    
    handleExit() {
        if (confirm('Are you sure you want to exit the game?')) {
            this.gameActive = false;
            this.chessBoard.innerHTML = '';
            this.turnIndicator.textContent = 'Game ended';
            this.moveHistoryElement.innerHTML = '';
            clearInterval(this.timerInterval);
        }
    }
    
    showModal(modalId) {
        document.getElementById(modalId).style.display = 'block';
    }
    
    closeModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.style.display = 'none';
        });
    }
    
    loadSettings() {
        const savedSettings = localStorage.getItem('chessSettings');
        if (savedSettings) {
            this.settings = JSON.parse(savedSettings);
            document.getElementById('soundToggle').checked = this.settings.soundEnabled;
            document.getElementById('animationToggle').checked = this.settings.animationsEnabled;
            document.getElementById('timeControl').value = this.settings.timeControl;
        }
    }
    
    saveSettings() {
        this.settings = {
            soundEnabled: document.getElementById('soundToggle').checked,
            animationsEnabled: document.getElementById('animationToggle').checked,
            timeControl: parseInt(document.getElementById('timeControl').value)
        };
        
        localStorage.setItem('chessSettings', JSON.stringify(this.settings));
        this.closeModals();
        this.resetTimers();
        alert('Settings saved!');
    }
}

// Initialize the game when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const chessGame = new ChessGame();
});