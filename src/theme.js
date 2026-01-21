// Theme Management with localStorage persistence

function toggleTheme() {
    const body = document.body;
    const themeBtn = document.getElementById('themeBtn');
    
    if (body.classList.contains('dark')) {
        body.classList.remove('dark');
        body.classList.add('light');
        themeBtn.textContent = '☀️';
        saveThemePreference('light');
    } else {
        body.classList.remove('light');
        body.classList.add('dark');
        themeBtn.textContent = '🌙';
        saveThemePreference('dark');
    }
}

function saveThemePreference(theme) {
    localStorage.setItem('themePreference', theme);
}

function loadThemePreference() {
    const savedTheme = localStorage.getItem('themePreference');
    const body = document.body;
    const themeBtn = document.getElementById('themeBtn');
    
    if (savedTheme) {
        body.classList.remove('dark', 'light');
        body.classList.add(savedTheme);
        
        if (savedTheme === 'light') {
            themeBtn.textContent = '☀️';
        } else {
            themeBtn.textContent = '🌙';
        }
    } else {
        // Default to dark theme
        body.classList.add('dark');
        themeBtn.textContent = '🌙';
        saveThemePreference('dark');
    }
}

// Apply theme preference on page load
document.addEventListener('DOMContentLoaded', () => {
    loadThemePreference();
});

// Initialize theme immediately to prevent flash
loadThemePreference();