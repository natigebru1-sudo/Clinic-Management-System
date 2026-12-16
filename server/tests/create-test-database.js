import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const databaseName = process.env.TEST_DB_NAME || "clinic_management_test";
if (!/^[A-Za-z0-9_]+_test$/.test(databaseName)) {
  throw new Error("TEST_DB_NAME must be a database name ending in _test.");
}

const connection = await mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

try {
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${databaseName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  console.log(`Test database '${databaseName}' is ready.`);
} finally {
  await connection.end();
}
