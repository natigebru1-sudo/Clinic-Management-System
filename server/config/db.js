import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
dotenv.config();

const DB_NAME = process.env.DB_NAME;

if (!DB_NAME || !/^[a-zA-Z0-9_]+$/.test(DB_NAME)) {
  throw new Error(
    "Invalid or missing DB_NAME in environment variables (use letters, numbers, and underscores only).",
  );
}

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export const initDB = async () => {
  const connection = await pool.getConnection();
  try {
    await connection.query("SELECT 1");
    console.log(`Connected to database '${DB_NAME}' successfully.`);
  } catch (error) {
    console.error("Error connecting to the database:", error);
    throw error;
  } finally {
    connection.release();
  }
};

export const createTables = async () => {
  const connection = await pool.getConnection();
  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        hashed_password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'patient', 'doctor', 'nurse', 'receptionist') NOT NULL,
        department VARCHAR(255) NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS doctor (
        doctor_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        first_name VARCHAR(255) NOT NULL,
        last_name VARCHAR(255) NOT NULL,
        phone_number VARCHAR(20) NOT NULL,
        specialization VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS patient (
        patient_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        first_name VARCHAR(255) NOT NULL,
        last_name VARCHAR(255) NOT NULL,
        date_of_birth DATE NULL,
        phone_number VARCHAR(20) NOT NULL,
        demographic_region VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS nurse (
        nurse_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        first_name VARCHAR(255) NOT NULL,
        last_name VARCHAR(255) NOT NULL,
        phone_number VARCHAR(20) NOT NULL,
        availability_status ENUM('available', 'unavailable') NOT NULL DEFAULT 'available',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS receptionist (
        receptionist_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        first_name VARCHAR(255) NOT NULL,
        last_name VARCHAR(255) NOT NULL,
        phone_number VARCHAR(20) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS service (
        service_id INT AUTO_INCREMENT PRIMARY KEY,
        clinical_procedure VARCHAR(255) NOT NULL,
        cost DECIMAL(10, 2) NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS appointment (
        appointment_id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        doctor_id INT NOT NULL,
        appointment_date DATE NOT NULL,
        appointment_time TIME NOT NULL,
        status ENUM('scheduled', 'completed', 'cancelled') NOT NULL DEFAULT 'scheduled',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE RESTRICT,
        FOREIGN KEY (doctor_id) REFERENCES doctor(doctor_id) ON DELETE RESTRICT
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS medical_record (
        record_id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        doctor_id INT NOT NULL,
        appointment_id INT NULL,
        visit_date DATE NOT NULL,
        diagnosis VARCHAR(255) NOT NULL,
        treatment VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE RESTRICT,
        FOREIGN KEY (doctor_id) REFERENCES doctor(doctor_id) ON DELETE RESTRICT,
        FOREIGN KEY (appointment_id) REFERENCES appointment(appointment_id) ON DELETE SET NULL
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS prescription (
        prescription_id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        doctor_id INT NOT NULL,
        appointment_id INT NULL,
        medication VARCHAR(255) NOT NULL,
        dosage VARCHAR(255) NOT NULL,
        instructions VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE RESTRICT,
        FOREIGN KEY (doctor_id) REFERENCES doctor(doctor_id) ON DELETE RESTRICT,
        FOREIGN KEY (appointment_id) REFERENCES appointment(appointment_id) ON DELETE SET NULL
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS bill (
        bill_id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        appointment_id INT NULL,
        date DATE NOT NULL,
        total_amount DECIMAL(10, 2) NOT NULL,
        status ENUM('pending', 'paid', 'cancelled') NOT NULL DEFAULT 'pending',
        payment_method ENUM('cash', 'credit_card', 'insurance') NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE RESTRICT,
        FOREIGN KEY (appointment_id) REFERENCES appointment(appointment_id) ON DELETE SET NULL
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS bill_item (
        bill_item_id INT AUTO_INCREMENT PRIMARY KEY,
        bill_id INT NOT NULL,
        service_id INT NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        unit_price DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (bill_id) REFERENCES bill(bill_id) ON DELETE CASCADE,
        FOREIGN KEY (service_id) REFERENCES service(service_id) ON DELETE RESTRICT
      ) ENGINE=InnoDB
    `);

    console.log("All database tables created or verified successfully.");
  } catch (error) {
    console.error("Error creating tables:", error);
    throw error;
  } finally {
    connection.release();
  }
};

export const seedDefaults = async () => {
  const connection = await pool.getConnection();
  try {
    const adminEmail = process.env.DEFAULT_ADMIN_EMAIL || "admin@clinic.local";
    const adminPlainPassword =
      process.env.DEFAULT_ADMIN_PASSWORD || "Admin123!";

    const [existingUsers] = await connection.query(
      "SELECT user_id FROM users WHERE email = ? LIMIT 1",
      [adminEmail],
    );

    if (existingUsers.length === 0) {
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(adminPlainPassword, saltRounds);

      await connection.query(
        `INSERT INTO users (email, hashed_password, role, department, is_active)
         VALUES (?, ?, 'admin', 'Administration', TRUE)`,
        [adminEmail, hashedPassword],
      );
      console.log(`Default admin user created (${adminEmail}).`);
    }

    const defaultServices = [
      { procedure: "General Consultation", cost: 25.0 },
      { procedure: "Follow-up Visit", cost: 15.0 },
    ];

    for (const item of defaultServices) {
      const [existingService] = await connection.query(
        "SELECT service_id FROM service WHERE clinical_procedure = ? LIMIT 1",
        [item.procedure],
      );

      if (existingService.length === 0) {
        await connection.query(
          "INSERT INTO service (clinical_procedure, cost, is_active) VALUES (?, ?, TRUE)",
          [item.procedure, item.cost],
        );
      }
    }

    console.log("Default seed check complete.");
  } catch (error) {
    console.error("Error seeding default data:", error);
    throw error;
  } finally {
    connection.release();
  }
};
