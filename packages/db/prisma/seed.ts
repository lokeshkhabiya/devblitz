import { PrismaClient } from "@prisma/client";
import { createHash } from "node:crypto";

const prisma = new PrismaClient();

// Simple bcrypt-like hash for demo seeds only
// In production, better-auth handles password hashing
async function hashPassword(password: string): Promise<string> {
	const hash = createHash("sha256").update(password).digest("hex");
	return hash;
}

async function main() {
	console.log("Seeding database...");

	const passwordHash = await hashPassword("password123");

	// Create demo organizer
	const organizer = await prisma.user.upsert({
		where: { email: "organizer@demo.com" },
		update: {},
		create: {
			name: "Demo Organizer",
			email: "organizer@demo.com",
			emailVerified: true,
			role: "ORGANIZER",
		},
	});

	const existingOrgAccount = await prisma.account.findFirst({
		where: { userId: organizer.id, providerId: "credential" },
	});
	if (!existingOrgAccount) {
		await prisma.account.create({
			data: {
				id: crypto.randomUUID(),
				userId: organizer.id,
				providerId: "credential",
				accountId: organizer.id,
				password: passwordHash,
			},
		});
	}

	console.log(`Created organizer: ${organizer.email}`);

	// Create demo participant
	const participant = await prisma.user.upsert({
		where: { email: "participant@demo.com" },
		update: {},
		create: {
			name: "Demo Participant",
			email: "participant@demo.com",
			emailVerified: true,
			role: "PARTICIPANT",
		},
	});

	const existingPartAccount = await prisma.account.findFirst({
		where: { userId: participant.id, providerId: "credential" },
	});
	if (!existingPartAccount) {
		await prisma.account.create({
			data: {
				id: crypto.randomUUID(),
				userId: participant.id,
				providerId: "credential",
				accountId: participant.id,
				password: passwordHash,
			},
		});
	}

	console.log(`Created participant: ${participant.email}`);
	console.log("Seed complete.");
	console.log("Note: Demo users are created but passwords use a simple hash.");
	console.log("For login, register these emails through the app's signup flow.");
}

main()
	.catch((e) => {
		console.error(e);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
