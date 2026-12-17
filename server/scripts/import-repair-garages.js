require("dotenv/config");
const fs = require("fs");
const path = require("path");
const { importFile } = require("../src/modules/admin/autodoctor-data");

const args = process.argv.slice(2);
const filePath = args.find((arg) => arg !== "--dry-run");
if (!filePath) {
  console.error('Usage: npm run import:garages -- "C:\\path\\repair-garages.csv"');
  process.exit(1);
}

const resolved = path.resolve(filePath);
if (!fs.existsSync(resolved)) {
  console.error(`File not found: ${resolved}`);
  process.exit(1);
}

importFile(
  "garages",
  { originalname: path.basename(resolved), buffer: fs.readFileSync(resolved) },
  { dryRun: args.includes("--dry-run") },
)
  .then((summary) => console.log(JSON.stringify(summary, null, 2)))
  .catch((error) => {
    console.error(error.message);
    process.exit(1);
  })
  .finally(() => require("../src/libs/prisma").prisma.$disconnect());
