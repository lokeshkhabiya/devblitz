"use client";

import { useForm } from "@tanstack/react-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createContest } from "@/api/operations/contest-apis";
import { useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";

export default function CreateContest() {
	const router = useRouter();
	const [prdFile, setPrdFile] = useState<File | null>(null);
	const [uploadMode, setUploadMode] = useState<"file" | "url">("file");

	const form = useForm({
		defaultValues: {
			name: "",
			description: "",
			prdUrl: "",
			startDate: "",
			endDate: "",
			isTimed: false,
		},
		onSubmit: async ({ value }) => {
			try {
				if (uploadMode === "file" && !prdFile) {
					toast.error("Please upload a PRD file");
					return;
				}
				if (uploadMode === "url" && !value.prdUrl) {
					toast.error("Please provide a PRD URL");
					return;
				}

				const formData = new FormData();
				formData.append("name", value.name);
				formData.append("description", value.description);
				formData.append("isTimed", value.isTimed.toString());

				if (value.startDate) formData.append("startDate", value.startDate);
				if (value.endDate) formData.append("endDate", value.endDate);

				if (uploadMode === "file" && prdFile) {
					formData.append("prd", prdFile);
				} else if (uploadMode === "url" && value.prdUrl) {
					formData.append("prdUrl", value.prdUrl);
				}

				const result = await createContest(formData);

				toast.success("Contest created successfully! Generating chapters...");

				if (result.data?.contestId) {
					router.push(`/org/create/${result.data.contestId}`);
				} else {
					router.push("/org/dashboard");
				}
			} catch (error) {
				toast.error(
					error instanceof Error ? error.message : "Failed to create contest"
				);
			}
		},
	});

	return (
		<div className="container mx-auto p-4 sm:p-6 max-w-3xl">
			<Button
				variant="ghost"
				size="sm"
				onClick={() => router.push("/org/dashboard")}
				className="mb-6"
			>
				<ArrowLeft className="mr-2" />
				Back to Dashboard
			</Button>

			<div className="mb-6">
				<h1 className="text-2xl sm:text-3xl font-bold">Create New Contest</h1>
				<p className="text-muted-foreground text-sm mt-1">
					Fill in the details below. The system will generate chapters and tests
					from your PRD.
				</p>
			</div>

			<form
				onSubmit={(e) => {
					e.preventDefault();
					e.stopPropagation();
					form.handleSubmit();
				}}
				className="space-y-6"
			>
				{/* Contest Details */}
				<Card>
					<CardHeader>
						<CardTitle className="text-lg">Contest Details</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<form.Field name="name">
							{(field) => (
								<div className="space-y-2">
									<Label htmlFor={field.name}>
										Contest Name <span className="text-destructive">*</span>
									</Label>
									<Input
										id={field.name}
										value={field.state.value}
										onChange={(e) => field.handleChange(e.target.value)}
										onBlur={field.handleBlur}
										placeholder="e.g., Full Stack Developer Challenge"
									/>
									{field.state.meta.errors.length > 0 && (
										<p className="text-xs text-destructive">
											{field.state.meta.errors[0]}
										</p>
									)}
								</div>
							)}
						</form.Field>

						<form.Field name="description">
							{(field) => (
								<div className="space-y-2">
									<Label htmlFor={field.name}>
										Description <span className="text-destructive">*</span>
									</Label>
									<textarea
										id={field.name}
										value={field.state.value}
										onChange={(e) => field.handleChange(e.target.value)}
										onBlur={field.handleBlur}
										className="w-full min-h-[100px] p-2 text-sm border border-border rounded-none bg-background focus:outline-none focus:ring-2 focus:ring-ring dark:bg-input/30 dark:border-input"
										placeholder="Brief description of the contest"
									/>
									{field.state.meta.errors.length > 0 && (
										<p className="text-xs text-destructive">
											{field.state.meta.errors[0]}
										</p>
									)}
								</div>
							)}
						</form.Field>
					</CardContent>
				</Card>

				{/* PRD Source */}
				<Card>
					<CardHeader>
						<CardTitle className="text-lg">PRD Source</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="flex gap-2">
							<Button
								type="button"
								variant={uploadMode === "file" ? "default" : "outline"}
								size="sm"
								onClick={() => setUploadMode("file")}
							>
								Upload File
							</Button>
							<Button
								type="button"
								variant={uploadMode === "url" ? "default" : "outline"}
								size="sm"
								onClick={() => setUploadMode("url")}
							>
								Provide URL
							</Button>
						</div>

						{uploadMode === "file" && (
							<div className="space-y-2">
								<Label htmlFor="prdFile">PRD Document</Label>
								<Input
									id="prdFile"
									type="file"
									accept=".pdf,.doc,.docx,.txt,.md"
									onChange={(e) => setPrdFile(e.target.files?.[0] || null)}
								/>
								{prdFile && (
									<p className="text-xs text-muted-foreground">
										Selected: {prdFile.name}
									</p>
								)}
								<p className="text-xs text-muted-foreground">
									Upload PDF, DOC, DOCX, TXT, or MD file
								</p>
							</div>
						)}

						{uploadMode === "url" && (
							<form.Field name="prdUrl">
								{(field) => (
									<div className="space-y-2">
										<Label htmlFor={field.name}>PRD URL</Label>
										<Input
											id={field.name}
											value={field.state.value}
											onChange={(e) => field.handleChange(e.target.value)}
											onBlur={field.handleBlur}
											placeholder="https://example.com/prd"
										/>
										{field.state.meta.errors.length > 0 && (
											<p className="text-xs text-destructive">
												{field.state.meta.errors[0]}
											</p>
										)}
									</div>
								)}
							</form.Field>
						)}
					</CardContent>
				</Card>

				{/* Schedule & Options */}
				<Card>
					<CardHeader>
						<CardTitle className="text-lg">Schedule & Options</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<form.Field name="startDate">
								{(field) => (
									<div className="space-y-2">
										<Label htmlFor={field.name}>Start Date</Label>
										<Input
											id={field.name}
											type="datetime-local"
											value={field.state.value}
											onChange={(e) => field.handleChange(e.target.value)}
											onBlur={field.handleBlur}
										/>
									</div>
								)}
							</form.Field>

							<form.Field name="endDate">
								{(field) => (
									<div className="space-y-2">
										<Label htmlFor={field.name}>End Date</Label>
										<Input
											id={field.name}
											type="datetime-local"
											value={field.state.value}
											onChange={(e) => field.handleChange(e.target.value)}
											onBlur={field.handleBlur}
										/>
									</div>
								)}
							</form.Field>
						</div>

						<form.Field name="isTimed">
							{(field) => (
								<div className="flex items-center gap-2">
									<Switch
										id={field.name}
										checked={field.state.value}
										onCheckedChange={(checked) => field.handleChange(!!checked)}
									/>
									<Label htmlFor={field.name} className="cursor-pointer">
										Enable Time Limit
									</Label>
								</div>
							)}
						</form.Field>
					</CardContent>
				</Card>

				{/* Submit */}
				<form.Subscribe>
					{(state) => (
						<div className="flex justify-end gap-3">
							<Button
								type="button"
								variant="outline"
								onClick={() => router.push("/org/dashboard")}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={state.isSubmitting}>
								{state.isSubmitting ? (
									<>
										<Loader2 className="mr-2 animate-spin" />
										Creating...
									</>
								) : (
									"Create Contest"
								)}
							</Button>
						</div>
					)}
				</form.Subscribe>
			</form>
		</div>
	);
}
