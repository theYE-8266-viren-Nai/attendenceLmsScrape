// Load and display attendance data

function displayData(data) {
  if (!data || !data.stats) {
    showError('No attendance data found. Please visit an attendance page first.');
    return;
  }
  
  document.getElementById('loading').style.display = 'none';
  document.getElementById('content').style.display = 'block';
  
  // Update UI with data
  document.getElementById('courseName').textContent = data.courseName || 'Unknown Course';
  document.getElementById('percentage').textContent = data.stats.percentage + '%';
  document.getElementById('present').textContent = data.stats.present;
  document.getElementById('absent').textContent = data.stats.absent;
  document.getElementById('total').textContent = data.stats.total;
  document.getElementById('late').textContent = data.stats.late;
  
  // Update last updated time
  if (data.lastUpdated) {
    const date = new Date(data.lastUpdated);
    const timeString = date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    document.getElementById('status').textContent = `Last updated: ${timeString}`;
  }
  
  // Change color based on percentage
  const percentageEl = document.getElementById('percentage');
  const percentage = data.stats.percentage;
  
  if (percentage >= 75) {
    percentageEl.style.color = '#4CAF50';
  } else if (percentage >= 60) {
    percentageEl.style.color = '#FFC107';
  } else {
    percentageEl.style.color = '#F44336';
  }
}

function showError(message) {
  document.getElementById('loading').style.display = 'none';
  document.getElementById('error').style.display = 'block';
  document.getElementById('error').textContent = message;
}

function showLoading() {
  document.getElementById('loading').style.display = 'block';
  document.getElementById('content').style.display = 'none';
  document.getElementById('error').style.display = 'none';
}

// Load data from storage
function loadData() {
  showLoading();
  
  chrome.storage.local.get(null, (items) => {
    // Get all stored courses
    const courses = Object.keys(items).filter(key => items[key].stats);
    
    if (courses.length === 0) {
      showError('No attendance data found. Please visit an attendance page on LMS first.');
      return;
    }
    
    // Display the first course (or you could show all courses)
    const latestCourse = courses[courses.length - 1];
    displayData(items[latestCourse]);
  });
}

// Refresh button handler
document.getElementById('refreshBtn').addEventListener('click', () => {
  showLoading();
  
  // Send message to content script to re-extract data
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const currentTab = tabs[0];
    
    if (!currentTab.url.includes('lms.uit.edu.mm/mod/attendance')) {
      showError('Please navigate to an attendance page on LMS first.');
      return;
    }
    
    chrome.tabs.sendMessage(currentTab.id, { action: 'extract' }, (response) => {
      if (chrome.runtime.lastError) {
        showError('Please refresh the attendance page and try again.');
        return;
      }
      
      if (response && response.success) {
        displayData(response.data);
      } else {
        showError('Failed to extract data. Please refresh the page.');
      }
    });
  });
});

// Load data when popup opens
document.addEventListener('DOMContentLoaded', loadData);