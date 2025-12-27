import express from "express";
import cors from "cors";
import attendanceRoutes from "./routes/attendenceRoutes.js";

const app = express();
const port = 3000;

// Enable CORS for Chrome extension
app.use(cors({
  origin: '*', // Allow all origins (Chrome extensions)
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type']
}));

// Middleware to parse JSON
app.use(express.json());

// Root route
app.get('/', (req, res) => {
  res.json({ 
    message: 'UIT Attendance Tracker API',
    endpoints: {
      attendance: '/api/attendance'
    }
  });
});

// API routes
app.use("/api/attendance", attendanceRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.path 
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: err.message 
  });
});

app.listen(port, () => {
  console.log(`🚀 Server listening on http://localhost:${port}`);
  console.log(`📊 Attendance API: http://localhost:${port}/api/attendance`);
});