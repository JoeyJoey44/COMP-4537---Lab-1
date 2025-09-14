// Joseph Jahanshahi - A01384174
// ClaudeAI was partially used

// ============================================================================
// NOTE OBJECT CONSTRUCTOR
// ============================================================================

function Note(id, content = '') {
    this.id = id;
    this.content = content;
    this.createdAt = new Date().toISOString();
    this.updatedAt = new Date().toISOString();
}

// Method to create the DOM elements for this note
Note.prototype.createElement = function() {
    const noteDiv = document.createElement('div');
    noteDiv.className = 'note-item mb-3';
    noteDiv.setAttribute('data-note-id', this.id);
    
    const textArea = document.createElement('textarea');
    textArea.className = 'form-control';
    textArea.rows = 4;
    textArea.placeholder = MESSAGES.PLACEHOLDER_TEXT;
    textArea.value = this.content;
    textArea.addEventListener('input', () => {
        this.content = textArea.value;
        this.updatedAt = new Date().toISOString();
    });
    
    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn btn-danger btn-sm mt-2';
    removeBtn.textContent = MESSAGES.REMOVE_BUTTON;
    removeBtn.addEventListener('click', () => {
        this.remove();
    });
    
    noteDiv.appendChild(textArea);
    noteDiv.appendChild(removeBtn);
    
    this.element = noteDiv;
    this.textArea = textArea;
    this.removeButton = removeBtn;
    
    return noteDiv;
};

// Method to update the content of this note
Note.prototype.updateContent = function(newContent) {
    this.content = newContent;
    this.updatedAt = new Date().toISOString();
    if (this.textArea) {
        this.textArea.value = newContent;
    }
};

// Method to remove this note
Note.prototype.remove = function() {
    if (confirm(MESSAGES.CONFIRM_REMOVE)) {
        // Remove from DOM
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
        
        // Remove from NoteManager
        if (typeof noteManager !== 'undefined') {
            noteManager.removeNote(this.id);
        }
    }
};

// Method to get JSON representation of this note
Note.prototype.toJSON = function() {
    return {
        id: this.id,
        content: this.content,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt
    };
};

// ============================================================================
// NOTE MANAGER OBJECT CONSTRUCTOR
// ============================================================================

function NoteManager() {
    this.notes = [];
    this.storageKey = 'lab1-notes';
    this.lastSaveTime = null;
    this.saveInterval = null;
    this.nextId = 1;
    
    // Load existing notes from localStorage
    this.loadNotes();
}

// Method to load notes from localStorage
NoteManager.prototype.loadNotes = function() {
    try {
        const storedNotes = localStorage.getItem(this.storageKey);
        if (storedNotes) {
            const notesData = JSON.parse(storedNotes);
            this.notes = [];
            
            notesData.forEach(noteData => {
                const note = new Note(noteData.id, noteData.content);
                note.createdAt = noteData.createdAt;
                note.updatedAt = noteData.updatedAt;
                this.notes.push(note);
            });
            
            // Set nextId to be higher than any existing ID
            if (this.notes.length > 0) {
                this.nextId = Math.max(...this.notes.map(note => note.id)) + 1;
            }
        }
    } catch (error) {
        console.error('Error loading notes from localStorage:', error);
    }
};

// Method to save notes to localStorage
NoteManager.prototype.saveNotes = function() {
    try {
        const notesData = this.notes.map(note => note.toJSON());
        localStorage.setItem(this.storageKey, JSON.stringify(notesData));
        this.lastSaveTime = new Date();
        this.updateSaveStatus();
        return true;
    } catch (error) {
        console.error('Error saving notes to localStorage:', error);
        return false;
    }
};

// Method to add a new note
NoteManager.prototype.addNote = function(content = '') {
    const note = new Note(this.nextId++, content);
    this.notes.push(note);
    return note;
};

// Method to remove a note by ID
NoteManager.prototype.removeNote = function(id) {
    const index = this.notes.findIndex(note => note.id === id);
    if (index !== -1) {
        this.notes.splice(index, 1);
        this.saveNotes(); // Save immediately when removing
        return true;
    }
    return false;
};

// Method to get all notes
NoteManager.prototype.getAllNotes = function() {
    return this.notes;
};

// Method to start auto-saving every 2 seconds
NoteManager.prototype.startAutoSave = function() {
    if (this.saveInterval) {
        clearInterval(this.saveInterval);
    }
    
    this.saveInterval = setInterval(() => {
        this.saveNotes();
    }, 2000); // Save every 2 seconds
};

// Method to stop auto-saving
NoteManager.prototype.stopAutoSave = function() {
    if (this.saveInterval) {
        clearInterval(this.saveInterval);
        this.saveInterval = null;
    }
};

// Method to update save status display
NoteManager.prototype.updateSaveStatus = function() {
    const statusElement = document.getElementById('saveStatus');
    if (statusElement && this.lastSaveTime) {
        statusElement.innerHTML = `<small>${MESSAGES.LAST_SAVED}${this.lastSaveTime.toLocaleTimeString()}</small>`;
    }
};

// Method to get notes count
NoteManager.prototype.getNotesCount = function() {
    return this.notes.length;
};

// ============================================================================
// WRITER PAGE FUNCTIONALITY
// ============================================================================

let noteManager;

// Function to initialize writer page
function initializeWriter() {
    // Create note manager instance
    noteManager = new NoteManager();
    
    // Get DOM elements
    const notesContainer = document.getElementById('notesContainer');
    const addNoteBtn = document.getElementById('addNoteBtn');
    
    // Set up add note button
    addNoteBtn.textContent = MESSAGES.ADD_NOTE_BUTTON;
    addNoteBtn.addEventListener('click', addNewNote);
    
    // Load and display existing notes
    loadExistingNotes();
    
    // Start auto-saving
    noteManager.startAutoSave();
    
    // Initial save status update
    if (noteManager.getNotesCount() > 0) {
        noteManager.updateSaveStatus();
    }
    
    // Clean up when page is unloaded
    window.addEventListener('beforeunload', function() {
        if (noteManager) {
            noteManager.stopAutoSave();
            // Final save before leaving
            noteManager.saveNotes();
        }
    });
    
    // Handle visibility change (for tab switching)
    document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
            // Page is hidden, save immediately
            if (noteManager) {
                noteManager.saveNotes();
            }
        } else {
            // Page is visible, resume auto-saving
            if (noteManager) {
                noteManager.startAutoSave();
            }
        }
    });
}

// Function to add a new note
function addNewNote() {
    const note = noteManager.addNote();
    const noteElement = note.createElement();
    
    const notesContainer = document.getElementById('notesContainer');
    notesContainer.appendChild(noteElement);
    
    // Focus on the new textarea
    const textArea = noteElement.querySelector('textarea');
    if (textArea) {
        textArea.focus();
    }
}

// Function to load and display existing notes
function loadExistingNotes() {
    const notesContainer = document.getElementById('notesContainer');
    const existingNotes = noteManager.getAllNotes();
    
    // Clear container first
    notesContainer.innerHTML = '';
    
    // Create DOM elements for each existing note
    existingNotes.forEach(note => {
        const noteElement = note.createElement();
        notesContainer.appendChild(noteElement);
    });
    
    // If no notes exist, add one empty note
    if (existingNotes.length === 0) {
        addNewNote();
    }
}

// ============================================================================
// READER PAGE FUNCTIONALITY
// ============================================================================

let retrieveInterval;
let lastRetrieveTime = null;

// Function to initialize reader page
function initializeReader() {
    // Initial load of notes
    retrieveAndDisplayNotes();
    
    // Start auto-retrieving every 2 seconds
    startAutoRetrieve();
    
    // Clean up when page is unloaded
    window.addEventListener('beforeunload', function() {
        stopAutoRetrieve();
    });
    
    // Handle visibility change (for tab switching)
    document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
            // Page is hidden, stop retrieving to save resources
            stopAutoRetrieve();
        } else {
            // Page is visible, resume auto-retrieving
            startAutoRetrieve();
        }
    });
}

// Function to retrieve and display notes from localStorage
function retrieveAndDisplayNotes() {
    try {
        const storedNotes = localStorage.getItem('lab1-notes');
        const notesDisplay = document.getElementById('notesDisplay');
        
        // Update retrieve status
        lastRetrieveTime = new Date();
        updateRetrieveStatus();
        
        if (storedNotes) {
            const notesData = JSON.parse(storedNotes);
            
            if (notesData.length === 0) {
                displayNoNotes();
                return;
            }
            
            // Clear previous content
            notesDisplay.innerHTML = '';
            
            // Display each note
            notesData.forEach((noteData, index) => {
                const noteDiv = createNoteDisplay(noteData, index + 1);
                notesDisplay.appendChild(noteDiv);
            });
        } else {
            displayNoNotes();
        }
    } catch (error) {
        console.error('Error retrieving notes:', error);
        displayError();
    }
}

// Function to create a display element for a note
function createNoteDisplay(noteData, noteNumber) {
    const noteDiv = document.createElement('div');
    noteDiv.className = 'card mb-3';
    
    const cardHeader = document.createElement('div');
    cardHeader.className = 'card-header';
    cardHeader.innerHTML = `<strong>Note ${noteNumber}</strong>`;
    
    const cardBody = document.createElement('div');
    cardBody.className = 'card-body';
    
    const noteContent = document.createElement('div');
    noteContent.className = 'card-text';
    noteContent.style.whiteSpace = 'pre-wrap'; // Preserve line breaks
    noteContent.textContent = noteData.content || 'Empty note';
    
    const noteInfo = document.createElement('div');
    noteInfo.className = 'text-muted small mt-2';
    noteInfo.innerHTML = `
        <div>Created: ${formatDate(noteData.createdAt)}</div>
        <div>Updated: ${formatDate(noteData.updatedAt)}</div>
    `;
    
    cardBody.appendChild(noteContent);
    cardBody.appendChild(noteInfo);
    noteDiv.appendChild(cardHeader);
    noteDiv.appendChild(cardBody);
    
    return noteDiv;
}

// Function to display when no notes are available
function displayNoNotes() {
    const notesDisplay = document.getElementById('notesDisplay');
    notesDisplay.innerHTML = `
        <div class="alert alert-info text-center">
            <h4>${MESSAGES.NO_NOTES_AVAILABLE}</h4>
            <p>Go to the Writer page to create some notes!</p>
        </div>
    `;
}

// Function to display error message
function displayError() {
    const notesDisplay = document.getElementById('notesDisplay');
    notesDisplay.innerHTML = `
        <div class="alert alert-danger text-center">
            <h4>Error Loading Notes</h4>
            <p>There was an error retrieving the notes from storage.</p>
        </div>
    `;
}

// Function to format date for display
function formatDate(dateString) {
    if (!dateString) return 'Unknown';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid Date';
    
    return date.toLocaleString();
}

// Function to start auto-retrieving notes every 2 seconds
function startAutoRetrieve() {
    if (retrieveInterval) {
        clearInterval(retrieveInterval);
    }
    
    retrieveInterval = setInterval(() => {
        retrieveAndDisplayNotes();
    }, 2000); // Retrieve every 2 seconds
}

// Function to stop auto-retrieving
function stopAutoRetrieve() {
    if (retrieveInterval) {
        clearInterval(retrieveInterval);
        retrieveInterval = null;
    }
}

// Function to update retrieve status display
function updateRetrieveStatus() {
    const statusElement = document.getElementById('retrieveStatus');
    if (statusElement && lastRetrieveTime) {
        statusElement.innerHTML = `<small>${MESSAGES.LAST_RETRIEVED}${lastRetrieveTime.toLocaleTimeString()}</small>`;
    }
}

// ============================================================================
// PAGE INITIALIZATION
// ============================================================================

// Initialize the appropriate page when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Determine which page we're on and initialize accordingly
    const currentPage = window.location.pathname;
    
    if (currentPage.includes('writer.html') || document.getElementById('notesContainer')) {
        // We're on the writer page
        initializeWriter();
    } else if (currentPage.includes('reader.html') || document.getElementById('notesDisplay')) {
        // We're on the reader page
        initializeReader();
    }
    // Index page doesn't need special initialization
});