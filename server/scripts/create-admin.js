// Makes (or resets the password of) an admin login:  npm run create:admin
require("dotenv/config");
const readline = require("readline");
const bcrypt = require("bcrypt");
const { PrismaClient } = require("@prisma/client");

const ask = (question, hidden) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = (s) => !muted && process.stdout.write(s);
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
    muted = hidden;
  });

(async () => {
  const email = (await ask("Admin email: ")).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("That is not an email address");
  const password = await ask("Password (at least 10 characters, hidden): ", true);
  if (password.length < 10) throw new Error("Use at least 10 characters");
  if (password !== (await ask("Type it again: ", true))) throw new Error("The passwords do not match");

  const prisma = new PrismaClient();
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.adminUser.upsert({ where: { email }, update: { passwordHash }, create: { email, passwordHash } });
  await prisma.$disconnect();
  console.log(`Admin ${email} is ready. Sign in at /admin`);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
