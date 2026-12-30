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
if (process.env.NODE_ENV === "test" && !/_test$/.test(DB_NAME)) {
  throw new Error("NODE_ENV=test requires DB_NAME to end in _test.");
}

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dateStrings: ["DATE"],
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Treat unchanged UPDATEs as matched rows so model updates do not report
  // existing records as missing when submitted values are already current.
  flags: ["FOUND_ROWS"],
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
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INT PRIMARY KEY,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB
    `);
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        hashed_password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'patient', 'doctor', 'nurse', 'receptionist', 'lab_technician', 'pharmacist') NOT NULL,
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
        phone_number VARCHAR(30) NOT NULL,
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
        phone_number VARCHAR(30) NULL,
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
        phone_number VARCHAR(30) NOT NULL,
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
        phone_number VARCHAR(30) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS lab_technician (
        lab_technician_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        first_name VARCHAR(255) NOT NULL,
        last_name VARCHAR(255) NOT NULL,
        phone_number VARCHAR(30) NOT NULL,
        specialization VARCHAR(255) NOT NULL,
        availability_status ENUM('available', 'unavailable') NOT NULL DEFAULT 'available',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS pharmacist (
        pharmacist_id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        first_name VARCHAR(255) NOT NULL,
        last_name VARCHAR(255) NOT NULL,
        phone_number VARCHAR(30) NOT NULL,
        licence_number VARCHAR(100) NOT NULL,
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
        reason VARCHAR(500) NULL,
        status ENUM('scheduled', 'completed', 'cancelled') NOT NULL DEFAULT 'scheduled',
        slot_active TINYINT GENERATED ALWAYS AS (IF(status = 'scheduled', 1, NULL)) STORED,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE RESTRICT,
        FOREIGN KEY (doctor_id) REFERENCES doctor(doctor_id) ON DELETE RESTRICT,
        UNIQUE KEY uq_doctor_slot (doctor_id, appointment_date, appointment_time, slot_active)
      ) ENGINE=InnoDB
    `);

    const [[{ mysql_version: mysqlVersion }]] = await connection.query(
      "SELECT VERSION() AS mysql_version",
    );
    const versionMatch = mysqlVersion.match(/^(\d+)\.(\d+)\.(\d+)/);
    if (
      mysqlVersion.includes("MariaDB") ||
      !versionMatch ||
      Number(versionMatch[1]) < 8 ||
      (Number(versionMatch[1]) === 8 &&
        Number(versionMatch[2]) === 0 &&
        Number(versionMatch[3]) < 16)
    ) {
      throw new Error(
        "Database constraints require MySQL 8.0.16 or later.",
      );
    }

    const [appointmentColumns] = await connection.query(
      "SHOW COLUMNS FROM appointment",
    );
    const hasSlotActive = appointmentColumns.some(
      (column) => column.Field === "slot_active",
    );
    if (!hasSlotActive) {
      const [duplicates] = await connection.query(`
        SELECT doctor_id, appointment_date, appointment_time, COUNT(*) AS booking_count,
               GROUP_CONCAT(appointment_id ORDER BY appointment_id) AS appointment_ids
        FROM appointment
        WHERE status = 'scheduled'
        GROUP BY doctor_id, appointment_date, appointment_time
        HAVING COUNT(*) > 1
      `);
      if (duplicates.length > 0) {
        const details = duplicates
          .map(
            (row) =>
              `doctor ${row.doctor_id} at ${row.appointment_date} ${row.appointment_time} (appointments ${row.appointment_ids})`,
          )
          .join("; ");
        throw new Error(
          `Cannot enable appointment slot protection until duplicate scheduled appointments are resolved: ${details}`,
        );
      }
      await connection.query(`
        ALTER TABLE appointment
        ADD COLUMN slot_active TINYINT
        GENERATED ALWAYS AS (IF(status = 'scheduled', 1, NULL)) STORED
      `);
    }

    const [appointmentIndexes] = await connection.query(
      "SHOW INDEX FROM appointment WHERE Key_name = 'uq_doctor_slot'",
    );
    if (appointmentIndexes.length === 0) {
      await connection.query(`
        ALTER TABLE appointment
        ADD UNIQUE KEY uq_doctor_slot
        (doctor_id, appointment_date, appointment_time, slot_active)
      `);
    }

    await connection.query(`
      CREATE TABLE IF NOT EXISTS lab_order (
        lab_order_id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        appointment_id INT NULL,
        doctor_id INT NOT NULL,
        lab_technician_id INT NULL,
        test_name VARCHAR(255) NOT NULL,
        result TEXT NULL,
        status ENUM('pending', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE RESTRICT,
        FOREIGN KEY (doctor_id) REFERENCES doctor(doctor_id) ON DELETE RESTRICT,
        FOREIGN KEY (appointment_id) REFERENCES appointment(appointment_id) ON DELETE SET NULL,
        FOREIGN KEY (lab_technician_id) REFERENCES lab_technician(lab_technician_id) ON DELETE SET NULL
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS medical_record (
        record_id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        doctor_id INT NOT NULL,
        appointment_id INT NULL,
        visit_date DATE NOT NULL,
        diagnosis TEXT NOT NULL,
        treatment TEXT NOT NULL,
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
        pharmacist_id INT NULL,
        appointment_id INT NULL,
        medication_name VARCHAR(255) NOT NULL,
        status ENUM('pending', 'dispensed', 'cancelled') NOT NULL DEFAULT 'pending',
        dispensed_at TIMESTAMP NULL,
        dosage VARCHAR(255) NOT NULL,
        instructions VARCHAR(500) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patient(patient_id) ON DELETE RESTRICT,
        FOREIGN KEY (doctor_id) REFERENCES doctor(doctor_id) ON DELETE RESTRICT,
        FOREIGN KEY (pharmacist_id) REFERENCES pharmacist(pharmacist_id) ON DELETE SET NULL,
        FOREIGN KEY (appointment_id) REFERENCES appointment(appointment_id) ON DELETE SET NULL
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS nurse_patient_assignment (
        assignment_id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        doctor_id INT NULL,
        nurse_id INT NOT NULL,
        appointment_id INT NULL,
        prescription_id INT NULL,
        care_notes TEXT NULL,
        status ENUM('assigned', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'assigned',
        administered_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_nurse_assignment_patient FOREIGN KEY (patient_id)
          REFERENCES patient(patient_id) ON DELETE RESTRICT,
        CONSTRAINT fk_nurse_assignment_doctor FOREIGN KEY (doctor_id)
          REFERENCES doctor(doctor_id) ON DELETE SET NULL,
        CONSTRAINT fk_nurse_assignment_nurse FOREIGN KEY (nurse_id)
          REFERENCES nurse(nurse_id) ON DELETE RESTRICT,
        CONSTRAINT fk_nurse_assignment_appointment FOREIGN KEY (appointment_id)
          REFERENCES appointment(appointment_id) ON DELETE SET NULL,
        CONSTRAINT fk_nurse_assignment_prescription FOREIGN KEY (prescription_id)
          REFERENCES prescription(prescription_id) ON DELETE SET NULL,
        INDEX idx_nurse_assignment_patient (patient_id),
        INDEX idx_nurse_assignment_nurse (nurse_id),
        INDEX idx_nurse_assignment_status (status)
      ) ENGINE=InnoDB
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS bill (
        bill_id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        appointment_id INT NULL,
        bill_date DATE NOT NULL,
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

    const [[legacyMigration]] = await connection.query(
      "SELECT version FROM schema_migrations WHERE version = 1",
    );
    if (!legacyMigration) {
      // Bring databases created by earlier server versions up to the current
      // validators and model contracts. CREATE TABLE IF NOT EXISTS alone does
      // not update an existing schema.
      for (const [table, definition] of [
        ["doctor", "VARCHAR(30) NOT NULL"],
        ["nurse", "VARCHAR(30) NOT NULL"],
        ["receptionist", "VARCHAR(30) NOT NULL"],
        ["lab_technician", "VARCHAR(30) NOT NULL"],
        ["pharmacist", "VARCHAR(30) NOT NULL"],
        ["patient", "VARCHAR(30) NULL"],
      ]) {
        await connection.query(
          `ALTER TABLE ${table} MODIFY phone_number ${definition}`,
        );
      }

      await connection.query(
        "ALTER TABLE users MODIFY role ENUM('admin', 'patient', 'doctor', 'nurse', 'receptionist', 'lab_technician', 'pharmacist') NOT NULL",
      );

      const [prescriptionColumns] = await connection.query(
        "SHOW COLUMNS FROM prescription",
      );
      const prescriptionColumnNames = new Set(
        prescriptionColumns.map((column) => column.Field),
      );
      if (
        !prescriptionColumnNames.has("medication_name") &&
        prescriptionColumnNames.has("medication")
      ) {
        await connection.query(
          "ALTER TABLE prescription CHANGE COLUMN medication medication_name VARCHAR(255) NOT NULL",
        );
      }
      if (!prescriptionColumnNames.has("pharmacist_id")) {
        await connection.query(
          "ALTER TABLE prescription ADD COLUMN pharmacist_id INT NULL AFTER doctor_id",
        );
      }
      if (!prescriptionColumnNames.has("status")) {
        await connection.query(
          "ALTER TABLE prescription ADD COLUMN status ENUM('pending', 'dispensed', 'cancelled') NOT NULL DEFAULT 'pending'",
        );
      }
      if (!prescriptionColumnNames.has("dispensed_at")) {
        await connection.query(
          "ALTER TABLE prescription ADD COLUMN dispensed_at TIMESTAMP NULL",
        );
      }
      const [pharmacistForeignKeys] = await connection.query(
        `SELECT CONSTRAINT_NAME
         FROM information_schema.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = ?
           AND TABLE_NAME = 'prescription'
           AND COLUMN_NAME = 'pharmacist_id'
           AND REFERENCED_TABLE_NAME = 'pharmacist'`,
        [DB_NAME],
      );
      if (pharmacistForeignKeys.length === 0) {
        await connection.query(
          `ALTER TABLE prescription
           ADD CONSTRAINT fk_prescription_pharmacist
           FOREIGN KEY (pharmacist_id) REFERENCES pharmacist(pharmacist_id)
           ON DELETE SET NULL`,
        );
      }
      await connection.query(
        "ALTER TABLE prescription MODIFY instructions VARCHAR(500) NULL",
      );
      await connection.query(
        "ALTER TABLE medical_record MODIFY diagnosis TEXT NOT NULL, MODIFY treatment TEXT NOT NULL",
      );
      await connection.query("INSERT INTO schema_migrations (version) VALUES (1)");
    }

    const [[integrityMigration]] = await connection.query(
      "SELECT version FROM schema_migrations WHERE version = 2",
    );
    if (!integrityMigration) {
      const checks = [
        ["bill_item", "chk_item_qty", "quantity > 0"],
        ["bill_item", "chk_item_price", "unit_price >= 0"],
        ["service", "chk_service_cost", "cost >= 0"],
        ["bill", "chk_bill_total", "total_amount >= 0"],
        ["lab_order", "chk_lab_completed_result", "status <> 'completed' OR (result IS NOT NULL AND CHAR_LENGTH(TRIM(result)) > 0)"],
      ];
      for (const [table, name, expression] of checks) {
        const [existing] = await connection.query(
          `SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS
           WHERE CONSTRAINT_SCHEMA = ? AND TABLE_NAME = ? AND CONSTRAINT_NAME = ?`,
          [DB_NAME, table, name],
        );
        if (existing.length === 0) {
          await connection.query(
            `ALTER TABLE ${table} ADD CONSTRAINT ${name} CHECK (${expression})`,
          );
        }
      }
      for (const [table, name, column] of [
        ["lab_order", "idx_lab_order_status", "status"],
        ["prescription", "idx_prescription_status", "status"],
        ["bill", "idx_bill_status", "status"],
      ]) {
        const [indexes] = await connection.query(
          `SHOW INDEX FROM ${table} WHERE Key_name = ?`,
          [name],
        );
        if (indexes.length === 0) {
          await connection.query(`CREATE INDEX ${name} ON ${table} (${column})`);
        }
      }
      await connection.query("INSERT INTO schema_migrations (version) VALUES (2)");
    }

    const [[billDateMigration]] = await connection.query(
      "SELECT version FROM schema_migrations WHERE version = 3",
    );
    if (!billDateMigration) {
      const [billColumns] = await connection.query("SHOW COLUMNS FROM bill");
      const columnNames = new Set(billColumns.map((column) => column.Field));
      if (!columnNames.has("bill_date") && columnNames.has("date")) {
        await connection.query(
          "ALTER TABLE bill CHANGE COLUMN date bill_date DATE NOT NULL",
        );
      }
      await connection.query("INSERT INTO schema_migrations (version) VALUES (3)");
    }

    const [[appointmentReasonMigration]] = await connection.query(
      "SELECT version FROM schema_migrations WHERE version = 4",
    );
    if (!appointmentReasonMigration) {
      const [appointmentColumns] = await connection.query(
        "SHOW COLUMNS FROM appointment",
      );
      if (!appointmentColumns.some((column) => column.Field === "reason")) {
        await connection.query(
          "ALTER TABLE appointment ADD COLUMN reason VARCHAR(500) NULL AFTER appointment_time",
        );
      }
      await connection.query("INSERT INTO schema_migrations (version) VALUES (4)");
    }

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
    const adminEmail = process.env.DEFAULT_ADMIN_EMAIL;
    const adminPlainPassword = process.env.DEFAULT_ADMIN_PASSWORD;

    if (
      typeof adminEmail !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail.trim()) ||
      typeof adminPlainPassword !== "string" ||
      adminPlainPassword.length < 8
    ) {
      throw new Error(
        "DEFAULT_ADMIN_EMAIL and a DEFAULT_ADMIN_PASSWORD of at least 8 characters are required.",
      );
    }
    const normalizedAdminEmail = adminEmail.trim().toLowerCase();

    const [existingUsers] = await connection.query(
      "SELECT user_id FROM users WHERE email = ? LIMIT 1",
      [normalizedAdminEmail],
    );

    if (existingUsers.length === 0) {
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(adminPlainPassword, saltRounds);

      await connection.query(
        `INSERT INTO users (email, hashed_password, role, department, is_active)
         VALUES (?, ?, 'admin', 'Administration', TRUE)`,
        [normalizedAdminEmail, hashedPassword],
      );
      console.log(`Default admin user created (${normalizedAdminEmail}).`);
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
