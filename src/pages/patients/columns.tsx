'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';

// Updated Patient type to match Firebase structure
export type Patient = {
  id: string;
  name: string; // Primary field from Firebase
  full_name?: string; // Computed/mapped field for compatibility
  email: string;
  age?: number | null;
  gender?: string | null;
  concerns?: string | null;
  emergencyContact?: any | null;
  role: 'patient';
  isProfileComplete: boolean;
  uid?: string | null;
  createdAt: string;
  updatedAt: string;
  created_at?: string; // Mapped field
  updated_at?: string; // Mapped field

  // Admin-managed fields (not in original user structure)
  assigned_therapist?: string | null;
  assigned_therapist_info?: {
    id: string;
    full_name: string;
    email: string;
  };
  flags?: string[];
  documents?: string[];
  phone?: string | null; // Not in current structure
  notes?: string[]; // Mapped from concerns
  dob?: string | null; // Computed from age
};

export const columns: ColumnDef<Patient>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'name',
    header: 'Name',
    cell: ({ row }) => {
      const patient = row.original;
      return (
        <div className="flex flex-col">
          <span className="font-medium">{patient.name}</span>
          {!patient.isProfileComplete && (
            <Badge variant="secondary" className="w-fit text-xs mt-1">
              Incomplete Profile
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: 'email',
    header: 'Email',
    cell: ({ row }) => <div className="lowercase">{row.getValue('email')}</div>,
  },
  {
    accessorKey: 'age',
    header: 'Age',
    cell: ({ row }) => {
      const age = row.getValue('age') as number | null;
      return <div>{age || 'N/A'}</div>;
    },
  },
  {
    accessorKey: 'gender',
    header: 'Gender',
    cell: ({ row }) => {
      const gender = row.getValue('gender') as string | null;
      return <div className="capitalize">{gender || 'N/A'}</div>;
    },
  },
  {
    accessorKey: 'assigned_therapist_info',
    header: 'Assigned Therapist',
    cell: ({ row }) => {
      const therapist = row.getValue(
        'assigned_therapist_info',
      ) as Patient['assigned_therapist_info'];
      if (!therapist) {
        return <Badge variant="outline">Unassigned</Badge>;
      }
      return (
        <div className="flex flex-col">
          <span className="font-medium text-sm">{therapist.full_name}</span>
          <span className="text-xs text-muted-foreground">
            {therapist.email}
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: 'concerns',
    header: 'Concerns',
    cell: ({ row }) => {
      const concerns = row.getValue('concerns') as string | null;
      if (!concerns) return <div className="text-muted-foreground">None</div>;
      return (
        <div className="max-w-[200px] truncate" title={concerns}>
          {concerns}
        </div>
      );
    },
  },
  {
    accessorKey: 'flags',
    header: 'Flags',
    cell: ({ row }) => {
      const flags = row.original.flags || [];
      if (flags.length === 0) {
        return <div className="text-muted-foreground">None</div>;
      }
      return (
        <div className="flex flex-wrap gap-1">
          {flags.slice(0, 2).map((flag, index) => (
            <Badge key={index} variant="destructive" className="text-xs">
              {flag.length > 20 ? `${flag.substring(0, 20)}...` : flag}
            </Badge>
          ))}
          {flags.length > 2 && (
            <Badge variant="outline" className="text-xs">
              +{flags.length - 2} more
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: 'isProfileComplete',
    header: 'Profile Status',
    cell: ({ row }) => {
      const isComplete = row.getValue('isProfileComplete') as boolean;
      return (
        <Badge variant={isComplete ? 'default' : 'secondary'}>
          {isComplete ? 'Complete' : 'Incomplete'}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'createdAt',
    header: 'Created',
    cell: ({ row }) => {
      const date = row.getValue('createdAt') as string;
      return (
        <div className="text-sm">{new Date(date).toLocaleDateString()}</div>
      );
    },
  },
  {
    id: 'actions',
    enableHiding: false,
    cell: ({ row }) => {
      const patient = row.original;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => navigator.clipboard.writeText(patient.id)}
            >
              Copy patient ID
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>View patient details</DropdownMenuItem>
            <DropdownMenuItem>Edit patient</DropdownMenuItem>
            <DropdownMenuItem>Assign therapist</DropdownMenuItem>
            <DropdownMenuItem>View history</DropdownMenuItem>
            <DropdownMenuItem className="text-red-600">
              Delete patient
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
