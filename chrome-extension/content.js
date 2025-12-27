// content.js - Extracts attendance data from UIT LMS pages
// This script runs automatically when you visit an attendance page

console.log('UIT Attendance Tracker: Content script loaded');

function extractAttendanceData() {
  console.log('Starting attendance data extraction...');
  
  try {
    // Get course name from page header
    const courseNameElement = document.querySelector('.page-header-headings h1');
    const courseName = courseNameElement ? courseNameElement.textContent.trim() : 'Unknown Course';
    
    // Get course ID from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const courseId = urlParams.get('id') || 'unknown';
    
    console.log(`Extracting data for: ${courseName} (ID: ${courseId})`);
    
    // Find the main attendance table
    const attendanceTable = document.querySelector('.generaltable');
    
    if (!attendanceTable) {
      console.log('No attendance table found on this page');
      return null;
    }
    
    // Get all rows from the table body
    const rows = attendanceTable.querySelectorAll('tbody tr');
    const attendanceRecords = [];
    
    console.log(`Found ${rows.length} attendance rows`);
    
    // Extract data from each row
    rows.forEach((row, index) => {
      const cells = row.querySelectorAll('td');
      
      // Most attendance tables have at least: Date | Description | Status
      if (cells.length >= 3) {
        const date = cells[0]?.textContent.trim() || '';
        const description = cells[1]?.textContent.trim() || '';
        const status = cells[2]?.textContent.trim() || '';
        
        if (date && status) {
          attendanceRecords.push({
            date,
            description,
            status: status.toLowerCase()
          });
          
          console.log(`Row ${index + 1}: ${date} - ${status}`);
        }
      }
    });
    
    console.log(`Extracted ${attendanceRecords.length} attendance records`);
    
    // Calculate statistics
    const total = attendanceRecords.length;
    
    // Count present (variations: "Present", "P", "present", etc.)
    const present = attendanceRecords.filter(r => 
      r.status.includes('present') || 
      r.status.includes('p') ||
      r.status === 'p' ||
      r.status.includes('✓')
    ).length;
    
    // Count absent
    const absent = attendanceRecords.filter(r => 
      r.status.includes('absent') || 
      r.status.includes('a') ||
      r.status === 'a' ||
      r.status.includes('✗')
    ).length;
    
    // Count late
    const late = attendanceRecords.filter(r => 
      r.status.includes('late') || 
      r.status.includes('l') ||
      r.status === 'l'
    ).length;
    
    // Count excused
    const excused = attendanceRecords.filter(r => 
      r.status.includes('excused') || 
      r.status.includes('e') ||
      r.status === 'e'
    ).length;
    
    // Calculate percentage
    const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;
    
    console.log('Statistics:', { total, present, absent, late, excused, percentage });
    
    // Prepare data object
    const data = {
      courseName,
      courseId,
      records: attendanceRecords,
      stats: {
        total,
        present,
        absent,
        late,
        excused,
        percentage: parseFloat(percentage)
      },
      lastUpdated: new Date().toISOString()
    };
    
    // Save to Chrome storage
    chrome.storage.local.set({ [courseId]: data }, () => {
      if (chrome.runtime.lastError) {
        console.error('Error saving to storage:', chrome.runtime.lastError);
      } else {
        console.log('✅ Data saved to Chrome storage successfully');
      }
    });
    
    // Send to backend (optional - will fail silently if backend not running)
    sendToBackend(data);
    
    return data;
    
  } catch (error) {
    console.error('Error extracting attendance data:', error);
    return null;
  }
}

// Send data to Express backend
async function sendToBackend(data) {
  try {
    console.log('Sending data to backend...');
    
    const response = await fetch('http://localhost:3000/api/attendance/update', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Data sent to backend successfully:', result);
    } else {
      console.log('⚠️ Backend responded with error:', response.status);
    }
  } catch (error) {
    console.log('ℹ️ Backend not available (this is okay):', error.message);
    // It's fine if backend is not running - data is still saved in Chrome storage
  }
}

// Wait for page to fully load before extracting
function initialize() {
  // Check if we're on an attendance page
  if (!window.location.href.includes('/mod/attendance/view.php')) {
    console.log('Not an attendance page, extension inactive');
    return;
  }
  
  console.log('On attendance page, waiting for content to load...');
  
  // Extract data after a short delay to ensure page is fully rendered
  setTimeout(() => {
    extractAttendanceData();
  }, 1000);
}

// Run when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  // DOM already loaded
  initialize();
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Received message:', request);
  
  if (request.action === 'extract') {
    const data = extractAttendanceData();
    sendResponse({ success: true, data });
  }
  
  return true; // Keep message channel open for async response
});