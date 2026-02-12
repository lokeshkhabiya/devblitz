"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowLeft } from "lucide-react";

interface SettingsPageProps {
	variant: "participant" | "organizer";
}

export default function SettingsPage({ variant }: SettingsPageProps) {
	const router = useRouter();
	const { data: session, isPending } = authClient.useSession();

	const [name, setName] = useState("");
	const [nameInitialized, setNameInitialized] = useState(false);
	const [savingName, setSavingName] = useState(false);

	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [savingPassword, setSavingPassword] = useState(false);

	if (!nameInitialized && session?.user?.name) {
		setName(session.user.name);
		setNameInitialized(true);
	}

	const handleUpdateName = async () => {
		if (!name.trim()) {
			toast.error("Name cannot be empty");
			return;
		}
		setSavingName(true);
		try {
			await authClient.updateUser({ name: name.trim() });
			toast.success("Name updated successfully");
		} catch {
			toast.error("Failed to update name");
		} finally {
			setSavingName(false);
		}
	};

	const handleChangePassword = async () => {
		if (!currentPassword || !newPassword || !confirmPassword) {
			toast.error("Please fill in all password fields");
			return;
		}
		if (newPassword.length < 8) {
			toast.error("New password must be at least 8 characters");
			return;
		}
		if (newPassword !== confirmPassword) {
			toast.error("New passwords do not match");
			return;
		}
		setSavingPassword(true);
		try {
			const result = await authClient.changePassword({
				currentPassword,
				newPassword,
				revokeOtherSessions: false,
			});
			if (result.error) {
				toast.error(result.error.message || "Failed to change password");
			} else {
				toast.success("Password changed successfully");
				setCurrentPassword("");
				setNewPassword("");
				setConfirmPassword("");
			}
		} catch {
			toast.error("Failed to change password");
		} finally {
			setSavingPassword(false);
		}
	};

	const backUrl = variant === "organizer" ? "/org/dashboard" : "/dashboard";

	if (isPending) {
		return (
			<div className="container mx-auto p-4 sm:p-6 max-w-3xl">
				<div className="flex items-center justify-center py-20">
					<Loader2 className="animate-spin text-muted-foreground" />
				</div>
			</div>
		);
	}

	if (!session?.user) {
		return null;
	}

	return (
		<div className="container mx-auto p-4 sm:p-6 max-w-3xl">
			<Button
				variant="ghost"
				size="sm"
				onClick={() => router.push(backUrl)}
				className="mb-6"
			>
				<ArrowLeft className="mr-2" />
				Back to Dashboard
			</Button>

			<div className="mb-6">
				<h1 className="text-2xl sm:text-3xl font-bold">Settings</h1>
				<p className="text-muted-foreground text-sm mt-1">
					Manage your account settings and preferences.
				</p>
			</div>

			<div className="space-y-6">
				{/* Account Info */}
				<Card>
					<CardHeader>
						<CardTitle className="text-lg">Account Info</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<div>
								<Label className="text-muted-foreground text-xs">Email</Label>
								<p className="text-sm font-medium">{session.user.email}</p>
							</div>
							<div>
								<Label className="text-muted-foreground text-xs">Role</Label>
								<p className="text-sm font-medium capitalize">
									{(session.user.role ?? variant).toLowerCase()}
								</p>
							</div>
						</div>
						<div>
							<Label className="text-muted-foreground text-xs">Member Since</Label>
							<p className="text-sm font-medium">
								{new Date(session.user.createdAt).toLocaleDateString("en-US", {
									year: "numeric",
									month: "long",
									day: "numeric",
								})}
							</p>
						</div>
					</CardContent>
				</Card>

				{/* Profile */}
				<Card>
					<CardHeader>
						<CardTitle className="text-lg">Profile</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="name">Display Name</Label>
							<Input
								id="name"
								value={name}
								onChange={(e) => setName(e.target.value)}
								placeholder="Your name"
							/>
						</div>
						<div className="flex justify-end">
							<Button
								onClick={handleUpdateName}
								disabled={savingName || name === session.user.name}
								size="sm"
							>
								{savingName ? (
									<>
										<Loader2 className="mr-2 animate-spin" />
										Saving...
									</>
								) : (
									"Save Name"
								)}
							</Button>
						</div>
					</CardContent>
				</Card>

				{/* Change Password */}
				<Card>
					<CardHeader>
						<CardTitle className="text-lg">Change Password</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="currentPassword">Current Password</Label>
							<Input
								id="currentPassword"
								type="password"
								value={currentPassword}
								onChange={(e) => setCurrentPassword(e.target.value)}
								placeholder="Enter current password"
							/>
						</div>
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="newPassword">New Password</Label>
								<Input
									id="newPassword"
									type="password"
									value={newPassword}
									onChange={(e) => setNewPassword(e.target.value)}
									placeholder="At least 8 characters"
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="confirmPassword">Confirm New Password</Label>
								<Input
									id="confirmPassword"
									type="password"
									value={confirmPassword}
									onChange={(e) => setConfirmPassword(e.target.value)}
									placeholder="Confirm new password"
								/>
							</div>
						</div>
						<div className="flex justify-end">
							<Button
								onClick={handleChangePassword}
								disabled={savingPassword || !currentPassword || !newPassword || !confirmPassword}
								size="sm"
							>
								{savingPassword ? (
									<>
										<Loader2 className="mr-2 animate-spin" />
										Changing...
									</>
								) : (
									"Change Password"
								)}
							</Button>
						</div>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
