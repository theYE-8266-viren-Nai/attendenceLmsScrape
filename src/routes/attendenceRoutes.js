// attendanceRoutes.js
import express from 'express';

const router = express.Router();

// Temporary in-memory storage (replace with database later)
const attendanceData = new Map();

// Receive attendance data from Chrome extension
router.post('/update', (req, res) => {
  try {
    const data = req.body;
    
    // Validate data
    if (!data.courseId || !data.stats) {
      return res.status(400).json({ 
        error: 'Invalid data format' 
      });
    }
    
    // Store the data (use courseId as key)
    attendanceData.set(data.courseId, {
      ...data,
      receivedAt: new Date().toISOString()
    });
    
    console.log(`Received attendance data for course ${data.courseId}:`, data.stats);
    
    res.json({ 
      success: true, 
      message: 'Attendance data saved',
      courseId: data.courseId,
      percentage: data.stats.percentage
    });
    
  } catch (error) {
    console.error('Error saving attendance:', error);
    res.status(500).json({ 
      error: 'Failed to save attendance data' 
    });
  }
});

// Get all stored attendance data
router.get('/all', (req, res) => {
  try {
    const allData = Array.from(attendanceData.values());
    
    res.json({
      success: true,
      count: allData.length,
      courses: allData
    });
    
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({ 
      error: 'Failed to fetch attendance data' 
    });
  }
});

// Get specific course attendance
router.get('/:courseId', (req, res) => {
  try {
    const { courseId } = req.params;
    const data = attendanceData.get(courseId);
    
    if (!data) {
      return res.status(404).json({ 
        error: 'Course not found' 
      });
    }
    
    res.json({
      success: true,
      data
    });
    
  } catch (error) {
    console.error('Error fetching course:', error);
    res.status(500).json({ 
      error: 'Failed to fetch course data' 
    });
  }
});

// Get overall statistics (all courses combined)
router.get('/stats/overall', (req, res) => {
  try {
    const allCourses = Array.from(attendanceData.values());
    
    if (allCourses.length === 0) {
      return res.json({
        success: true,
        stats: {
          totalCourses: 0,
          overallPercentage: 0,
          totalClasses: 0,
          totalPresent: 0,
          totalAbsent: 0
        }
      });
    }
    
    const totalStats = allCourses.reduce((acc, course) => {
      acc.totalClasses += course.stats.total;
      acc.totalPresent += course.stats.present;
      acc.totalAbsent += course.stats.absent;
      return acc;
    }, { totalClasses: 0, totalPresent: 0, totalAbsent: 0 });
    
    const overallPercentage = totalStats.totalClasses > 0 
      ? ((totalStats.totalPresent / totalStats.totalClasses) * 100).toFixed(2)
      : 0;
    
    res.json({
      success: true,
      stats: {
        totalCourses: allCourses.length,
        overallPercentage: parseFloat(overallPercentage),
        ...totalStats
      }
    });
    
  } catch (error) {
    console.error('Error calculating stats:', error);
    res.status(500).json({ 
      error: 'Failed to calculate statistics' 
    });
  }
});

// Delete course data
router.delete('/:courseId', (req, res) => {
  try {
    const { courseId } = req.params;
    const deleted = attendanceData.delete(courseId);
    
    if (!deleted) {
      return res.status(404).json({ 
        error: 'Course not found' 
      });
    }
    
    res.json({
      success: true,
      message: 'Course data deleted'
    });
    
  } catch (error) {
    console.error('Error deleting course:', error);
    res.status(500).json({ 
      error: 'Failed to delete course data' 
    });
  }
});

export default router;