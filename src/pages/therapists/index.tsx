import React from "react"
import { ColumnDef } from "@tanstack/react-table"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowUpDown, MoreHorizontal, User, Shield, ShieldCheck, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    ColumnFiltersState,
    SortingState,
    VisibilityState,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from "@tanstack/react-table"

// TypeScript interface for Therapist data
export type TherapistProfile = {
  id: string
  name: string
  email: string
  phone: string
  specialization: string
  credentialStatus: "verified" | "pending" | "expired"
  licenseNumber: string
  assignedPatients: number
  availability: "Available" | "Limited Availability" | "Busy"
  joinDate: string
  avatar?: string
  experience: number // years of experience
  credentials: string[]
  notes?: string
}

// Mock data for therapists
const therapistData: TherapistProfile[] = [
  {
    id: "T001",
    name: "Dr. Alice Brown",
    email: "alice.brown@serenitycare.com",
    phone: "+1234567890",
    specialization: "Anxiety & Depression",
    credentialStatus: "verified",
    licenseNumber: "LIC-2023-001",
    assignedPatients: 15,
    availability: "Available",
    joinDate: "2023-01-15",
    experience: 8,
    credentials: ["PhD Psychology", "CBT Certified"],
    notes: "Highly experienced in cognitive behavioral therapy"
  },
  {
    id: "T002",
    name: "Dr. Bob Williams",
    email: "bob.williams@serenitycare.com",
    phone: "+1987654321",
    specialization: "Cognitive Behavioral Therapy",
    credentialStatus: "verified",
    licenseNumber: "LIC-2023-002",
    assignedPatients: 22,
    availability: "Limited Availability",
    joinDate: "2022-03-20",
    experience: 12,
    credentials: ["PhD Clinical Psychology", "EMDR Certified"],
    notes: "Specializes in trauma-informed care"
  },
  {
    id: "T003",
    name: "Dr. Carol White",
    email: "carol.white@serenitycare.com",
    phone: "+1122334455",
    specialization: "Family Therapy",
    credentialStatus: "pending",
    licenseNumber: "LIC-2024-003",
    assignedPatients: 8,
    availability: "Available",
    joinDate: "2024-01-10",
    experience: 5,
    credentials: ["MSW", "Family Therapy Certification"],
    notes: "Recently joined, pending final credential verification"
  },
  {
    id: "T004",
    name: "Dr. David Johnson",
    email: "david.johnson@serenitycare.com",
    phone: "+2233445566",
    specialization: "Trauma & PTSD",
    credentialStatus: "verified",
    licenseNumber: "LIC-2021-004",
    assignedPatients: 18,
    availability: "Available",
    joinDate: "2021-06-01",
    experience: 15,
    credentials: ["PhD Clinical Psychology", "PTSD Specialist"],
    notes: "Military trauma specialist"
  },
  {
    id: "T005",
    name: "Dr. Emily Adams",
    email: "emily.adams@serenitycare.com",
    phone: "+3344556677",
    specialization: "Addiction Counseling",
    credentialStatus: "verified",
    licenseNumber: "LIC-2022-005",
    assignedPatients: 12,
    availability: "Available",
    joinDate: "2022-09-15",
    experience: 7,
    credentials: ["MA Counseling", "Addiction Specialist"],
    notes: "Holistic approach to addiction recovery"
  },
  {
    id: "T006",
    name: "Dr. Frank Miller",
    email: "frank.miller@serenitycare.com",
    phone: "+4455667788",
    specialization: "Child & Adolescent",
    credentialStatus: "expired",
    licenseNumber: "LIC-2020-006",
    assignedPatients: 5,
    availability: "Busy",
    joinDate: "2020-04-12",
    experience: 20,
    credentials: ["PhD Child Psychology", "Play Therapy Certified"],
    notes: "License renewal in progress"
  },
  {
    id: "T007",
    name: "Dr. Grace Thompson",
    email: "grace.thompson@serenitycare.com",
    phone: "+5566778899",
    specialization: "Couples Therapy",
    credentialStatus: "verified",
    licenseNumber: "LIC-2023-007",
    assignedPatients: 14,
    availability: "Limited Availability",
    joinDate: "2023-08-01",
    experience: 9,
    credentials: ["PhD Psychology", "Gottman Method Certified"],
    notes: "Relationship and marriage counseling expert"
  }
]

// Column definitions
export const therapistColumns: ColumnDef<TherapistProfile>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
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
    accessorKey: "name",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="hover:bg-muted/50"
      >
        Therapist
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const therapist = row.original
      return (
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src={therapist.avatar} alt={therapist.name} />
            <AvatarFallback className="bg-blue-100 text-blue-600">
              {therapist.name.split(' ').map(n => n[0]).join('')}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium">{therapist.name}</div>
            <div className="text-sm text-muted-foreground">{therapist.email}</div>
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "specialization",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="hover:bg-muted/50"
      >
        Specialization
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const specialization = row.getValue("specialization") as string
      return (
        <Badge variant="secondary" className="font-medium">
          {specialization}
        </Badge>
      )
    },
  },
  {
    accessorKey: "assignedPatients",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="hover:bg-muted/50"
      >
        Assigned Patients
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const count = row.getValue("assignedPatients") as number
      return (
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{count}</span>
        </div>
      )
    },
  },
  {
    accessorKey: "credentialStatus",
    header: "Credential Status",
    cell: ({ row }) => {
      const status = row.getValue("credentialStatus") as string
      const getStatusIcon = () => {
        switch (status) {
          case "verified":
            return <ShieldCheck className="h-4 w-4" />
          case "pending":
            return <Shield className="h-4 w-4" />
          case "expired":
            return <AlertTriangle className="h-4 w-4" />
          default:
            return <Shield className="h-4 w-4" />
        }
      }
      
      const getStatusColor = () => {
        switch (status) {
          case "verified":
            return "text-green-600 bg-green-50 border-green-200"
          case "pending":
            return "text-yellow-600 bg-yellow-50 border-yellow-200"
          case "expired":
            return "text-red-600 bg-red-50 border-red-200"
          default:
            return "text-gray-600 bg-gray-50 border-gray-200"
        }
      }

      return (
        <div className={`inline-flex items-center gap-2 px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor()}`}>
          {getStatusIcon()}
          <span className="capitalize">{status}</span>
        </div>
      )
    },
  },
  {
    accessorKey: "availability",
    header: "Availability",
    cell: ({ row }) => {
      const availability = row.getValue("availability") as string
      const getAvailabilityColor = () => {
        switch (availability) {
          case "Available":
            return "text-green-600 bg-green-50"
          case "Limited Availability":
            return "text-yellow-600 bg-yellow-50"
          case "Busy":
            return "text-red-600 bg-red-50"
          default:
            return "text-gray-600 bg-gray-50"
        }
      }

      return (
        <Badge variant="outline" className={getAvailabilityColor()}>
          {availability}
        </Badge>
      )
    },
  },
  {
    accessorKey: "experience",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="hover:bg-muted/50"
      >
        Experience
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const years = row.getValue("experience") as number
      return <span className="text-sm">{years} {years === 1 ? 'year' : 'years'}</span>
    },
  },
  {
    accessorKey: "licenseNumber",
    header: "License Number",
    cell: ({ row }) => {
      const license = row.getValue("licenseNumber") as string
      return <span className="font-mono text-sm">{license}</span>
    },
  },
  {
    accessorKey: "joinDate",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="hover:bg-muted/50"
      >
        Join Date
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const date = new Date(row.getValue("joinDate") as string)
      return <span className="text-sm">{date.toLocaleDateString()}</span>
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const therapist = row.original
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-white dark:bg-gray-800">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => navigator.clipboard.writeText(therapist.id)}
            >
              View Profile
            </DropdownMenuItem>
            <DropdownMenuItem>Edit Details</DropdownMenuItem>
            <DropdownMenuItem>Manage Patients</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>View Credentials</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    },
  },
]

// Enhanced DataTable component with filters
interface TherapistDataTableProps {
  columns: ColumnDef<TherapistProfile>[]
  data: TherapistProfile[]
  defaultColumnVisibility?: VisibilityState
}

function TherapistDataTable({
  columns,
  data,
  defaultColumnVisibility
}: TherapistDataTableProps) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>(
    defaultColumnVisibility || {}
  )

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
    },
  })

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Input
          placeholder="Search therapists..."
          value={(table.getColumn("name")?.getFilterValue() as string) ?? ""}
          onChange={(event) =>
            table.getColumn("name")?.setFilterValue(event.target.value)
          }
          className="max-w-sm"
        />
        
        <Select
          value={(table.getColumn("specialization")?.getFilterValue() as string) ?? ""}
          onValueChange={(value: string) =>
            table.getColumn("specialization")?.setFilterValue(value === "all" ? "" : value)
          }
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filter by specialization" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Specializations</SelectItem>
            <SelectItem value="Anxiety & Depression">Anxiety & Depression</SelectItem>
            <SelectItem value="Cognitive Behavioral Therapy">CBT</SelectItem>
            <SelectItem value="Family Therapy">Family Therapy</SelectItem>
            <SelectItem value="Trauma & PTSD">Trauma & PTSD</SelectItem>
            <SelectItem value="Addiction Counseling">Addiction Counseling</SelectItem>
            <SelectItem value="Child & Adolescent">Child & Adolescent</SelectItem>
            <SelectItem value="Couples Therapy">Couples Therapy</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={(table.getColumn("credentialStatus")?.getFilterValue() as string) ?? ""}
          onValueChange={(value: string) =>
            table.getColumn("credentialStatus")?.setFilterValue(value === "all" ? "" : value)
          }
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="verified">Verified</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="hover:bg-muted/50"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No therapists found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {table.getFilteredSelectedRowModel().rows.length} of{" "}
          {table.getFilteredRowModel().rows.length} row(s) selected.
        </div>
        <div className="flex items-center space-x-2">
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
    </div>
  )
}

// Main Therapist Management Page Component
export default function TherapistManagementPage() {
  return (
    <div className="container mx-auto py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Therapist Management</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          View and manage all therapists, their specializations, patient assignments, and credential status.
          Use the filters to quickly find therapists based on specialization, credential status, or availability.
        </p>
      </div>
      
      <TherapistDataTable
        columns={therapistColumns}
        data={therapistData}
        defaultColumnVisibility={{
          licenseNumber: false,
          joinDate: false,
          experience: true,
          availability: true,
          credentialStatus: true,
          assignedPatients: true,
          specialization: true,
          name: true,
        }}
      />
    </div>
  )
}