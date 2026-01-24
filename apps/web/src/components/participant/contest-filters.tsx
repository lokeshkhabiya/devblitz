"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Search, Filter, ArrowUpDown } from "lucide-react";

interface ContestFiltersProps {
  filter: "all" | "joined" | "not-joined" | "completed";
  searchQuery: string;
  sortBy: "date" | "name" | "popularity";
  onFilterChange: (filter: "all" | "joined" | "not-joined" | "completed") => void;
  onSearchChange: (query: string) => void;
  onSortChange: (sortBy: "date" | "name" | "popularity") => void;
}

export function ContestFilters({
  filter,
  searchQuery,
  sortBy,
  onFilterChange,
  onSearchChange,
  onSortChange,
}: ContestFiltersProps) {
  const filterLabels = {
    all: "All Contests",
    joined: "Joined",
    "not-joined": "Not Joined",
    completed: "Completed",
  };

  const sortLabels = {
    date: "Latest First",
    name: "Name (A-Z)",
    popularity: "Most Popular",
  };

  return (
    <div className="flex flex-col sm:flex-row gap-4">
      {/* Search */}
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Search contests..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Filter Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="outline" className="w-full sm:w-auto" />}
        >
          <Filter className="mr-2 size-4" />
          {filterLabels[filter]}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {(Object.keys(filterLabels) as Array<keyof typeof filterLabels>).map((key) => (
            <DropdownMenuItem
              key={key}
              onClick={() => onFilterChange(key)}
              className={filter === key ? "bg-muted" : ""}
            >
              {filterLabels[key]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Sort Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="outline" className="w-full sm:w-auto" />}
        >
          <ArrowUpDown className="mr-2 size-4" />
          {sortLabels[sortBy]}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {(Object.keys(sortLabels) as Array<keyof typeof sortLabels>).map((key) => (
            <DropdownMenuItem
              key={key}
              onClick={() => onSortChange(key)}
              className={sortBy === key ? "bg-muted" : ""}
            >
              {sortLabels[key]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
