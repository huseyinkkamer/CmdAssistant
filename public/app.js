// Global variables
let allCommands = [];
let currentLang = 'tr';
let selectedCommand = null;
const API_URL = 'http://localhost:3000';

// Translations
const translations = {
    tr: {
        searchPlaceholder: 'CMD komutu ara veya ne yapmak istediğinizi yazın...',
        noResults: 'Sonuç bulunamadı',
        copied: 'Kopyalandı!',
        downloaded: 'İndirildi!',
        error: 'Bir hata oluştu',
        all: 'Tümü',
        fileManagement: 'Dosya Yönetimi',
        network: 'Ağ',
        system: 'Sistem',
        processManagement: 'Süreç Yönetimi'
    },
    en: {
        searchPlaceholder: 'Search CMD command or describe what you want to do...',
        noResults: 'No results found',
        copied: 'Copied!',
        downloaded: 'Downloaded!',
        error: 'An error occurred',
        all: 'All',
        fileManagement: 'File Management',
        network: 'Network',
        system: 'System',
        processManagement: 'Process Management'
    }
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initializeLanguage();
    loadCommands();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    // Language buttons
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', () => changeLanguage(btn.dataset.lang));
    });

    // Search input
    const searchInput = document.getElementById('searchInput');
    const clearBtn = document.getElementById('clearSearch');
    
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value;
        clearBtn.classList.toggle('visible', query.length > 0);
        searchCommands(query);
    });

    clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearBtn.classList.remove('visible');
        searchCommands('');
    });

    // AI Suggest button
    document.getElementById('aiSuggest').addEventListener('click', () => {
        const query = searchInput.value.trim();
        if (query) {
            getAISuggestions(query);
        } else {
            showToast(
                currentLang === 'tr' 
                    ? 'Lütfen aramak istediğiniz komutu veya yapmak istediğiniz işlemi yazın' 
                    : 'Please type the command or action you want to search for',
                'error'
            );
        }
    });

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterByCategory(btn.dataset.category);
        });
    });

    // Modal close
    document.querySelector('.modal-close').addEventListener('click', closeModal);
    document.getElementById('commandModal').addEventListener('click', (e) => {
        if (e.target.id === 'commandModal') closeModal();
    });

    // Modal download button
    document.getElementById('downloadBat').addEventListener('click', () => {
        if (selectedCommand) {
            downloadBatFile(selectedCommand.command, selectedCommand.command);
        }
    });
}

// Initialize language
function initializeLanguage() {
    currentLang = localStorage.getItem('cmdAssistantLang') || 'tr';
    updateLanguageUI();
}

// Change language
function changeLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('cmdAssistantLang', lang);
    
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.lang === lang);
    });
    
    updateLanguageUI();
    loadCommands();
}

// Update UI based on language
function updateLanguageUI() {
    // Update all translatable elements
    document.querySelectorAll('[data-tr]').forEach(el => {
        if (el.tagName === 'INPUT') {
            el.placeholder = el.dataset[currentLang];
        } else {
            el.textContent = el.dataset[currentLang];
        }
    });

    // Update search placeholder
    const searchInput = document.getElementById('searchInput');
    searchInput.placeholder = translations[currentLang].searchPlaceholder;
}

// Load commands from API
async function loadCommands() {
    try {
        const response = await fetch(`${API_URL}/api/commands`);
        allCommands = await response.json();
        displayCommands(allCommands);
    } catch (error) {
        console.error('Error loading commands:', error);
        showToast(translations[currentLang].error, 'error');
    }
}

// Search commands
async function searchCommands(query) {
    try {
        const response = await fetch(`${API_URL}/api/search?q=${encodeURIComponent(query)}&lang=${currentLang}`);
        const results = await response.json();
        displayCommands(results);
    } catch (error) {
        console.error('Error searching:', error);
    }
}

// Get AI suggestions
async function getAISuggestions(text) {
    try {
        // Show loading state
        const aiBtn = document.getElementById('aiSuggest');
        const originalHTML = aiBtn.innerHTML;
        aiBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Düşünüyor...</span>';
        aiBtn.disabled = true;
        
        const response = await fetch(`${API_URL}/api/suggest`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ text, lang: currentLang })
        });
        
        if (!response.ok) {
            throw new Error('API request failed');
        }
        
        const suggestions = await response.json();
        
        // Restore button
        aiBtn.innerHTML = originalHTML;
        aiBtn.disabled = false;
        
        displaySuggestions(suggestions);
        
        if (suggestions.length === 0) {
            showToast(currentLang === 'tr' ? 'Öneri bulunamadı. Daha açıklayıcı yazın.' : 'No suggestions found. Try being more specific.', 'error');
        } else {
            showToast(currentLang === 'tr' ? `${suggestions.length} öneri bulundu! 🎯` : `${suggestions.length} suggestions found! 🎯`, 'success');
        }
    } catch (error) {
        console.error('Error getting suggestions:', error);
        
        // Restore button
        const aiBtn = document.getElementById('aiSuggest');
        aiBtn.innerHTML = '<i class="fas fa-magic"></i><span data-tr="Komut Öner" data-en="Suggest Command">Komut Öner</span>';
        aiBtn.disabled = false;
        
        showToast(
            currentLang === 'tr' 
                ? 'Öneri alınırken hata oluştu. Lütfen tekrar deneyin.' 
                : 'Error getting suggestions. Please try again.',
            'error'
        );
    }
}

// Display suggestions
function displaySuggestions(suggestions) {
    const container = document.getElementById('aiSuggestions');
    const list = document.getElementById('suggestionsList');
    
    if (suggestions.length === 0) {
        container.classList.add('hidden');
        return;
    }
    
    // İlk öneride AI detayı varsa, otomatik olarak modal'ı aç
    if (suggestions.length > 0 && suggestions[0].aiDetails) {
        // AI detayını geçici olarak sakla
        window.tempAIDetails = suggestions[0].aiDetails;
        // Komutu aç
        setTimeout(() => openCommandDetails(suggestions[0].id), 500);
    }
    
    list.innerHTML = suggestions.map((cmd, index) => {
        const reasonIcon = {
            'ai': '<i class="fas fa-robot"></i>',
            'intent': '<i class="fas fa-brain"></i>',
            'exact': '<i class="fas fa-bullseye"></i>',
            'keyword': '<i class="fas fa-key"></i>'
        }[cmd.reason] || '<i class="fas fa-lightbulb"></i>';
        
        const reasonText = {
            'ai': currentLang === 'tr' ? 'AI Önerisi' : 'AI Suggestion',
            'intent': currentLang === 'tr' ? 'Akıllı Eşleşme' : 'Smart Match',
            'exact': currentLang === 'tr' ? 'Tam Eşleşme' : 'Exact Match',
            'keyword': currentLang === 'tr' ? 'Anahtar Kelime' : 'Keyword Match'
        }[cmd.reason] || '';
        
        return `
            <div class="suggestion-item" onclick="openCommandDetails(${cmd.id})">
                <div style="display: flex; justify-content: space-between; align-items: start; gap: 10px;">
                    <div style="flex: 1;">
                        <div class="suggestion-command">${cmd.command}</div>
                        <div class="suggestion-description">${cmd.description[currentLang]}</div>
                    </div>
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 4px;">
                        <span style="color: var(--accent-primary); font-size: 1.2rem;">${reasonIcon}</span>
                        <span style="font-size: 0.7rem; color: var(--text-secondary);">${reasonText}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    container.classList.remove('hidden');
}

// Filter by category
function filterByCategory(category) {
    if (category === 'all') {
        displayCommands(allCommands);
    } else {
        const filtered = allCommands.filter(cmd => cmd.category[currentLang] === category);
        displayCommands(filtered);
    }
}

// Display commands
function displayCommands(commands) {
    const grid = document.getElementById('commandsGrid');
    const noResults = document.getElementById('noResults');
    
    if (commands.length === 0) {
        grid.innerHTML = '';
        noResults.classList.remove('hidden');
        return;
    }
    
    noResults.classList.add('hidden');
    
    grid.innerHTML = commands.map(cmd => `
        <div class="command-card" onclick="openCommandDetails(${cmd.id})">
            <div class="command-header">
                <div class="command-name">${cmd.command}</div>
                <span class="category-badge">${cmd.category[currentLang]}</span>
            </div>
            <div class="command-description">${cmd.description[currentLang]}</div>
            <div class="command-actions">
                <button class="action-btn copy-btn" onclick="event.stopPropagation(); copyToClipboard('${cmd.command}')">
                    <i class="fas fa-copy"></i>
                    <span data-tr="Kopyala" data-en="Copy">${currentLang === 'tr' ? 'Kopyala' : 'Copy'}</span>
                </button>
                <button class="action-btn download-btn-small" onclick="event.stopPropagation(); downloadBatFile('${cmd.command}', '${cmd.command}')">
                    <i class="fas fa-download"></i>
                    <span data-tr="İndir" data-en="Download">${currentLang === 'tr' ? 'İndir' : 'Download'}</span>
                </button>
            </div>
        </div>
    `).join('');
}

// Open command details modal
function openCommandDetails(commandId) {
    selectedCommand = allCommands.find(cmd => cmd.id === commandId);
    if (!selectedCommand) return;
    
    const modal = document.getElementById('commandModal');
    
    document.getElementById('modalCommand').textContent = selectedCommand.command;
    document.getElementById('modalCategory').textContent = selectedCommand.category[currentLang];
    
    // AI detayı varsa modal description'a ekle
    let descriptionHTML = selectedCommand.description[currentLang];
    
    if (window.tempAIDetails) {
        // AI detayını markdown formatında göster
        const aiDetailsFormatted = window.tempAIDetails
            .replace(/\n/g, '<br>')
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/###\s+(.+?)(<br>|$)/g, '<h4 style="color: var(--accent-primary); margin: 16px 0 8px 0; font-size: 1.1rem;">$1</h4>')
            .replace(/##\s+(.+?)(<br>|$)/g, '<h3 style="color: var(--accent-primary); margin: 20px 0 10px 0; font-size: 1.3rem;">$1</h3>')
            .replace(/- (.+?)(<br>|$)/g, '<li style="margin-left: 20px;">$1</li>');
        
        descriptionHTML = `
            <div style="margin-bottom: 16px;">
                <strong>${selectedCommand.description[currentLang]}</strong>
            </div>
            <div style="padding: 16px; background: rgba(139, 92, 246, 0.1); border-radius: 12px; border-left: 4px solid var(--accent-primary); margin-top: 16px;">
                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px; color: var(--accent-primary);">
                    <i class="fas fa-robot" style="font-size: 1.2rem;"></i>
                    <strong style="font-size: 1.1rem;">${currentLang === 'tr' ? '🌐 İnternetten Detaylı Bilgi' : '🌐 Detailed Info from Internet'}</strong>
                </div>
                <div style="line-height: 1.8; color: var(--text-primary);">
                    ${aiDetailsFormatted}
                </div>
            </div>
        `;
        
        // Kullanıldı, temizle
        window.tempAIDetails = null;
    }
    
    document.getElementById('modalDescription').innerHTML = descriptionHTML;
    document.getElementById('modalSyntax').textContent = selectedCommand.syntax;
    
    // Examples
    const examplesContainer = document.getElementById('modalExamples');
    examplesContainer.innerHTML = selectedCommand.examples.map((example, index) => `
        <div class="example-item">
            <code class="example-code">${example}</code>
            <div class="example-actions">
                <button class="example-btn copy" onclick="copyToClipboard('${example.replace(/'/g, "\\'")}')">
                    <i class="fas fa-copy"></i>
                </button>
                <button class="example-btn download" onclick="downloadBatFile('${example.replace(/'/g, "\\'")}', '${selectedCommand.command}_example${index + 1}')">
                    <i class="fas fa-download"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    // Copy syntax button
    document.querySelector('[data-copy-syntax]').onclick = () => {
        copyToClipboard(selectedCommand.syntax);
    };
    
    modal.classList.remove('hidden');
}

// Close modal
function closeModal() {
    document.getElementById('commandModal').classList.add('hidden');
    selectedCommand = null;
}

// Copy to clipboard
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast(translations[currentLang].copied, 'success');
    }).catch(err => {
        console.error('Copy failed:', err);
        showToast(translations[currentLang].error, 'error');
    });
}

// Download BAT file
function downloadBatFile(command, filename) {
    const batContent = `@echo off\nREM Generated by CMD Assistant Pro\nREM Command: ${filename}\n\n${command}\n\npause`;
    
    const blob = new Blob([batContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename.replace(/[^a-zA-Z0-9]/g, '_')}.bat`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast(translations[currentLang].downloaded, 'success');
}

// Show toast notification
function showToast(message, type = 'success') {
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // ESC to close modal
    if (e.key === 'Escape') {
        closeModal();
        closeAdminPanel();
        closeDeleteModal();
    }
    
    // Ctrl+F or / to focus search
    if ((e.ctrlKey && e.key === 'f') || e.key === '/') {
        e.preventDefault();
        document.getElementById('searchInput').focus();
    }
});

// Admin Panel Functions
let editCommandId = null;

function openAdminPanel() {
    document.getElementById('adminModal').classList.add('active');
    closeCommandForm();
    loadAdminCommands();
}

function closeAdminPanel() {
    document.getElementById('adminModal').classList.remove('active');
    closeCommandForm();
    editCommandId = null;
}

function openAddCommandForm() {
    editCommandId = null;
    document.getElementById('formTitle').textContent = currentLang === 'tr' ? 'Yeni Komut Ekle' : 'Add New Command';
    document.getElementById('editCommandId').value = '';
    document.getElementById('commandForm').reset();
    document.getElementById('commandFormContainer').classList.remove('hidden');
}

function closeCommandForm() {
    document.getElementById('commandFormContainer').classList.add('hidden');
    document.getElementById('commandForm').reset();
    editCommandId = null;
}

async function saveCommand(event) {
    event.preventDefault();
    
    const formData = {
        command: document.getElementById('commandInput').value,
        syntax: document.getElementById('syntaxInput').value,
        category: {
            tr: document.getElementById('categoryTr').value,
            en: document.getElementById('categoryEn').value
        },
        description: {
            tr: document.getElementById('descriptionTr').value,
            en: document.getElementById('descriptionEn').value
        },
        examples: document.getElementById('examplesInput').value.split('\n').filter(e => e.trim()),
        keywords: {
            tr: document.getElementById('keywordsTr').value,
            en: document.getElementById('keywordsEn').value
        }
    };
    
    try {
        const url = editCommandId 
            ? `${API_URL}/api/commands/${editCommandId}`
            : `${API_URL}/api/commands`;
        const method = editCommandId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            throw new Error('API Error');
        }
        
        const result = await response.json();
        
        // Show success message
        showToast(
            currentLang === 'tr' 
                ? (editCommandId ? '✅ Komut başarıyla güncellendi!' : '✅ Yeni komut başarıyla eklendi!') 
                : (editCommandId ? '✅ Command successfully updated!' : '✅ New command successfully added!'),
            'success'
        );
        
        closeCommandForm();
        
        // Refresh both command lists
        await loadCommands(); // Refresh main command list and update allCommands
        await loadAdminCommands(); // Refresh admin list
        
        editCommandId = null;
        
    } catch (error) {
        console.error('Save error:', error);
        showToast(
            currentLang === 'tr' ? 'Kaydetme başarısız!' : 'Save failed!',
            'error'
        );
    }
}

async function editCommand(id) {
    editCommandId = id;
    
    // Find command in allCommands
    const command = allCommands.find(c => c.id === id);
    if (!command) {
        showToast(currentLang === 'tr' ? 'Komut bulunamadı!' : 'Command not found!', 'error');
        return;
    }
    
    // Fill form
    document.getElementById('formTitle').textContent = currentLang === 'tr' ? 'Komutu Düzenle' : 'Edit Command';
    document.getElementById('editCommandId').value = id;
    document.getElementById('commandInput').value = command.command;
    document.getElementById('syntaxInput').value = command.syntax;
    document.getElementById('categoryTr').value = command.category.tr;
    document.getElementById('categoryEn').value = command.category.en;
    document.getElementById('descriptionTr').value = command.description.tr;
    document.getElementById('descriptionEn').value = command.description.en;
    document.getElementById('examplesInput').value = command.examples.join('\n');
    document.getElementById('keywordsTr').value = command.keywords.tr;
    document.getElementById('keywordsEn').value = command.keywords.en;
    
    document.getElementById('commandFormContainer').classList.remove('hidden');
    document.getElementById('commandFormContainer').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

let deleteCommandId = null; // Store command ID to delete

async function deleteCommand(id) {
    // Find command to show name in modal
    const command = allCommands.find(c => c.id === id) || allAdminCommands.find(c => c.id === id);
    
    deleteCommandId = id;
    
    // Update modal content
    if (command) {
        document.getElementById('deleteCommandName').textContent = command.command;
    }
    
    // Show delete modal
    document.getElementById('deleteModal').classList.add('active');
}

function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('active');
    deleteCommandId = null;
}

async function confirmDelete() {
    if (!deleteCommandId) return;
    
    try {
        const response = await fetch(`${API_URL}/api/commands/${deleteCommandId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error('API Error');
        }
        
        closeDeleteModal();
        
        showToast(
            currentLang === 'tr' ? '✅ Komut başarıyla silindi!' : '✅ Command successfully deleted!',
            'success'
        );
        
        // Refresh both command lists
        await loadCommands(); // Refresh main command list and update allCommands
        await loadAdminCommands(); // Refresh admin list
        
    } catch (error) {
        console.error('Delete error:', error);
        closeDeleteModal();
        showToast(
            currentLang === 'tr' ? 'Silme başarısız!' : 'Delete failed!',
            'error'
        );
    }
}

let allAdminCommands = []; // Store all commands for filtering

async function loadAdminCommands() {
    try {
        const response = await fetch(`${API_URL}/api/commands`);
        const commands = await response.json();
        
        allAdminCommands = commands; // Store for filtering
        renderAdminCommands(commands);
        
    } catch (error) {
        console.error('Load admin commands error:', error);
        showToast(
            currentLang === 'tr' ? 'Komutlar yüklenemedi!' : 'Failed to load commands!',
            'error'
        );
    }
}

function renderAdminCommands(commands) {
    const container = document.getElementById('adminCommandsList');
    
    if (commands.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                <i class="fas fa-search" style="font-size: 3rem; margin-bottom: 15px; opacity: 0.5;"></i>
                <p>${currentLang === 'tr' ? 'Komut bulunamadı' : 'No commands found'}</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = commands.map(cmd => `
        <div class="admin-command-item">
            <div class="admin-command-info">
                <h4>${cmd.command}</h4>
                <p>${cmd.description[currentLang]}</p>
            </div>
            <div class="admin-command-actions">
                <button class="btn-edit" onclick="editCommand(${cmd.id})">
                    <i class="fas fa-edit"></i>
                    ${currentLang === 'tr' ? 'Düzenle' : 'Edit'}
                </button>
                <button class="btn-delete" onclick="deleteCommand(${cmd.id})">
                    <i class="fas fa-trash"></i>
                    ${currentLang === 'tr' ? 'Sil' : 'Delete'}
                </button>
            </div>
        </div>
    `).join('');
}

function filterAdminCommands(query) {
    const clearBtn = document.getElementById('clearAdminSearch');
    clearBtn.classList.toggle('visible', query.length > 0);
    
    if (!query.trim()) {
        renderAdminCommands(allAdminCommands);
        return;
    }
    
    const searchLower = query.toLowerCase();
    const filtered = allAdminCommands.filter(cmd => {
        return cmd.command.toLowerCase().includes(searchLower) ||
               cmd.description[currentLang].toLowerCase().includes(searchLower) ||
               cmd.category[currentLang].toLowerCase().includes(searchLower);
    });
    
    renderAdminCommands(filtered);
}

function clearAdminSearch() {
    const searchInput = document.getElementById('adminSearchInput');
    searchInput.value = '';
    document.getElementById('clearAdminSearch').classList.remove('visible');
    renderAdminCommands(allAdminCommands);
}
