import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

import { initDB, createTables, seedDefaults } from "./config/db.js";
import { notFound, errorHandler } from "./middlewares/errorMiddleware.js";
import appointmentRoute from "./routes/appointmentRoute.js";
import authRoute from "./routes/authRoute.js";
import billItemRoute from "./routes/billItemRoute.js";
import billRoute from "./routes/billRoute.js";
import doctorRoute from "./routes/doctorRoute.js";
import medicalRoute from "./routes/medicalRecordRoute.js";
import labOrderRoute from "./routes/labOrderRoute.js";
import labTechnicianRoute from "./routes/labTechnicianRoute.js";
import nurseRoute from "./routes/nurseRoute.js";
import nursePatientAssignmentRoute from "./routes/nursePatientAssignmentRoute.js";
import patientRoute from "./routes/patientRoute.js";
import pharmacistRoute from "./routes/pharmacistRoute.js";
import prescriptionRoute from "./routes/prescriptionRoute.js";
import receptionistRoute from "./routes/receptionistRoute.js";
import serviceRoute from "./routes/serviceRoute.js";
import userRoute from "./routes/userRoute.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 5000;
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  ...(process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map((origin) => origin.trim())
    : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error("Origin not allowed by CORS");
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true,
  }),
);

app.use(helmet());
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts, please try again later" },
});

app.use("/api/auth", authLimiter, authRoute);
app.use("/api", apiLimiter);

app.use("/api/users", userRoute);
app.use("/api/doctors", doctorRoute);
app.use("/api/nurses", nurseRoute);
app.use("/api/nurse-assignments", nursePatientAssignmentRoute);
app.use("/api/receptionists", receptionistRoute);
app.use("/api/patients", patientRoute);
app.use("/api/pharmacists", pharmacistRoute);
app.use("/api/appointments", appointmentRoute);
app.use("/api/medical-records", medicalRoute);
app.use("/api/lab-orders", labOrderRoute);
app.use("/api/lab-technicians", labTechnicianRoute);
app.use("/api/prescriptions", prescriptionRoute);
app.use("/api/services", serviceRoute);
app.use("/api/bills", billRoute);
app.use("/api/bill-items", billItemRoute);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    message: "Clinic API is running",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
});

app.use(notFound);
app.use(errorHandler);

await initDB();
await createTables();
await seedDefaults();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
