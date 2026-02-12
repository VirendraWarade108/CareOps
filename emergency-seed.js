const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Emergency Seed Starting...');
  
  const email = 'admin@careops.com';
  const password = 'ChangeMe123!';
  const hashedPassword = await bcrypt.hash(password, 12);

  try {
    const user = await prisma.user.upsert({
      where: { email: email },
      update: {},
      create: {
        email: email,
        password: hashedPassword,
        fullName: 'Admin User',
        role: 'OWNER',
        onboardingCompleted: false,
        onboardingStep: 0,
      },
    });
    console.log('✅ Success! User created or already exists:', user.email);
    console.log('👉 Login with: ' + email + ' / ' + password);
  } catch (e) {
    console.error('❌ Error:', e);
  } finally {
    await prisma.$disconnect();
  }
}

main();