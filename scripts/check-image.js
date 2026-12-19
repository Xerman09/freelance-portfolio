require("dotenv").config();
const { Pool } = require("pg");

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const result = await pool.query('SELECT id, title, image FROM "Project" LIMIT 1');
  if (result.rows.length > 0) {
    const url = result.rows[0].image;
    console.log("FULL URL:", url);
    require("fs").writeFileSync("db_image_url.txt", url);
  } else {
    console.log("No projects found.");
  }
  await pool.end();
}

main().catch(console.error);
