"use client";

import type { Contest, ContestStatus } from "@/types/contest";
import {
	useReactTable,
	getCoreRowModel,
	getSortedRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	type ColumnDef,
	flexRender,
} from "@tanstack/react-table";
import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, Eye, Trash2, Send, RefreshCw, Radio, Ban } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { listContests, publishContest, deleteContest, cancelContest } from "@/api/operations/contest-apis";

interface ContestsTableProps {
	initialContests?: Contest[];
}

function getStatusVariant(status: ContestStatus): "default" | "secondary" | "outline" | "destructive" | "success" | "warning" | "info" {
	switch (status) {
		case "DRAFT":
			return "outline";
		case "UPCOMING":
			return "info";
		case "ACTIVE":
			return "success";
		case "COMPLETED":
			return "secondary";
		case "CANCELLED":
			return "destructive";
		default:
			return "outline";
	}
}

function ContestRowActions({ 
	contest, 
	onActionComplete 
}: { 
	contest: Contest;
	onActionComplete?: () => void;
}) {
	const router = useRouter();

	const handleView = () => {
		router.push(`/org/create/${contest.id}`);
	};

	const handleLive = () => {
		router.push(`/org/dashboard/${contest.id}/live`);
	};

	const handlePublish = async () => {
		if (contest.status !== "DRAFT") {
			toast.error("Only draft contests can be published");
			return;
		}

		try {
			await publishContest(contest.id);
			toast.success("Contest publishing started");
			onActionComplete?.();
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Failed to publish");
		}
	};

	const handleCancel = async () => {
		if (!confirm("Are you sure you want to cancel this contest? Participants will no longer be able to submit.")) {
			return;
		}

		try {
			await cancelContest(contest.id);
			toast.success("Contest cancelled successfully");
			onActionComplete?.();
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Failed to cancel contest");
		}
	};

	const handleDelete = async () => {
		if (!confirm("Are you sure you want to delete this contest? This action cannot be undone.")) {
			return;
		}

		try {
			await deleteContest(contest.id);
			toast.success("Contest deleted successfully");
			onActionComplete?.();
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Failed to delete");
		}
	};

	return (
		<DropdownMenu>
			<DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
				<MoreHorizontal />
				<span className="sr-only">Open menu</span>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem onClick={handleView}>
					<Eye className="mr-2" />
					{contest.status === "DRAFT" ? "Edit" : "View"}
				</DropdownMenuItem>
				{contest.status === "ACTIVE" && (
					<DropdownMenuItem onClick={handleLive}>
						<Radio className="mr-2" />
						Live View
					</DropdownMenuItem>
				)}
				{contest.status === "DRAFT" && (
					<DropdownMenuItem onClick={handlePublish}>
						<Send className="mr-2" />
						Publish
					</DropdownMenuItem>
				)}
				{(contest.status === "UPCOMING" || contest.status === "ACTIVE") && (
					<DropdownMenuItem onClick={handleCancel} variant="destructive">
						<Ban className="mr-2" />
						Cancel Contest
					</DropdownMenuItem>
				)}
				<DropdownMenuItem onClick={handleDelete} variant="destructive">
					<Trash2 className="mr-2" />
					Delete
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

export default function ContestsTable({ initialContests = [] }: ContestsTableProps) {
	const [contests, setContests] = useState<Contest[]>(initialContests);
	const [globalFilter, setGlobalFilter] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const fetchContests = async () => {
		setIsLoading(true);
		setError(null);
		try {
			const response = await listContests();
			if (response.success && response.data?.contests) {
				setContests(response.data.contests);
			} else {
				setError(response.message || "Failed to fetch contests");
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to fetch contests");
			toast.error("Failed to load contests");
		} finally {
			setIsLoading(false);
		}
	};

	useEffect(() => {
		fetchContests();
	}, []);

	const handleActionComplete = () => {
		fetchContests();
	};

	const columns: ColumnDef<Contest>[] = [
		{
			accessorKey: "name",
			header: "Contest Name",
			cell: ({ row }) => (
				<div className="font-medium">{row.getValue("name")}</div>
			),
		},
		{
			accessorKey: "status",
			header: "Status",
			cell: ({ row }) => {
				const status = row.getValue("status") as ContestStatus;
				return <Badge variant={getStatusVariant(status)}>{status}</Badge>;
			},
		},
		{
			accessorKey: "startDate",
			header: "Start Date",
			cell: ({ row }) => {
				const date = row.getValue("startDate") as string | null;
				return date ? new Date(date).toLocaleDateString() : "-";
			},
		},
		{
			accessorKey: "endDate",
			header: "End Date",
			cell: ({ row }) => {
				const date = row.getValue("endDate") as string | null;
				return date ? new Date(date).toLocaleDateString() : "-";
			},
		},
		{
			id: "chapters",
			header: "Chapters",
			cell: ({ row }) => {
				const chapters = row.original?.totalChapters;
				return chapters ? chapters : "-";
			},
		},
		{
			id: "actions",
			header: () => <span className="sr-only">Actions</span>,
			cell: ({ row }) => <ContestRowActions contest={row.original} onActionComplete={handleActionComplete} />,
		},
	];

	const table = useReactTable({
		data: contests,
		columns,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		state: {
			globalFilter,
		},
		onGlobalFilterChange: setGlobalFilter,
		initialState: {
			pagination: {
				pageSize: 10,
			},
		},
	});

	return (
		<div className="space-y-4">
			{/* Search Bar */}
			<div className="flex items-center gap-2">
				<Input
					placeholder="Search contests..."
					value={globalFilter}
					onChange={(e) => setGlobalFilter(e.target.value)}
					className="max-w-sm"
				/>
				<Button
					variant="outline"
					size="sm"
					onClick={fetchContests}
					disabled={isLoading}
				>
					<RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
					Refresh
				</Button>
			</div>

			{/* Table */}
			<div className="rounded-none border border-border bg-white dark:bg-[#121212] dark:border-zinc-800">
				<Table>
					<TableHeader>
						{table.getHeaderGroups().map((headerGroup) => (
							<TableRow key={headerGroup.id}>
								{headerGroup.headers.map((header) => (
									<TableHead key={header.id}>
										{header.isPlaceholder
											? null
											: flexRender(
												header.column.columnDef.header,
												header.getContext()
											)}
									</TableHead>
								))}
							</TableRow>
						))}
					</TableHeader>
					<TableBody>
						{isLoading ? (
							<TableRow>
								<TableCell
									colSpan={columns.length}
									className="h-24 text-center"
								>
									<div className="text-muted-foreground">Loading contests...</div>
								</TableCell>
							</TableRow>
						) : error ? (
							<TableRow>
								<TableCell
									colSpan={columns.length}
									className="h-24 text-center"
								>
									<div className="text-destructive">
										{error}
										<Button
											variant="link"
											size="sm"
											onClick={fetchContests}
											className="ml-2"
										>
											Try again
										</Button>
									</div>
								</TableCell>
							</TableRow>
						) : table.getRowModel().rows.length > 0 ? (
							table.getRowModel().rows.map((row) => (
								<TableRow key={row.id}>
									{row.getVisibleCells().map((cell) => (
										<TableCell key={cell.id}>
											{flexRender(
												cell.column.columnDef.cell,
												cell.getContext()
											)}
										</TableCell>
									))}
								</TableRow>
							))
						) : (
							<TableRow>
								<TableCell
									colSpan={columns.length}
									className="h-24 text-center"
								>
									<div className="text-muted-foreground">
										{globalFilter
											? "No contests match your search."
											: "No contests yet. Create your first contest to get started."}
									</div>
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</div>

			{/* Pagination */}
			{table.getPageCount() > 1 && (
				<div className="flex items-center justify-between">
					<div className="text-sm text-muted-foreground">
						Showing {table.getRowModel().rows.length} of {contests.length} contests
					</div>
					<div className="flex gap-2">
						<Button
							variant="outline"
							size="sm"
							onClick={() => table.previousPage()}
							disabled={!table.getCanPreviousPage()}
						>
							Previous
						</Button>
						<Button
							variant="outline"
							size="sm"
							onClick={() => table.nextPage()}
							disabled={!table.getCanNextPage()}
						>
							Next
						</Button>
					</div>
				</div>
			)}
		</div>
	);
}
