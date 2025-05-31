import React, { useState } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { 
  Check, 
  X, 
  Clock, 
  AlertCircle, 
  FileText, 
  Download,
  Eye,
  ArrowUpDown,
  CheckCircle2,
  XCircle,
  AlertTriangle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  TooltipProvider,
} from "@/components/ui/tooltip"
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

// TypeScript interfaces
export type CredentialDocument = {
  id: string
  name: string
  type: "license" | "certificate" | "degree" | "transcript"
  uploadDate: string
  fileSize: string
  status: "pending" | "approved" | "rejected"
  rejectionReason?: string
}

export type VerificationEntry = {
  id: string
  therapistId: string
  therapistName: string
  email: string
  avatar?: string
  submissionDate: string
  overallStatus: "pending" | "approved" | "rejected" | "incomplete"
  documents: CredentialDocument[]
  notes?: string
  reviewedBy?: string
  reviewDate?: string
  priority: "high" | "medium" | "low"
}

// Mock verification data
const verificationData: VerificationEntry[] = [
  {
    id: "VER001",
    therapistId: "T001",
    therapistName: "Dr. Alice Brown",
    email: "alice.brown@serenitycare.com",
    submissionDate: "2024-05-25",
    overallStatus: "pending",
    priority: "high",
    documents: [
      {
        id: "DOC001",
        name: "PhD_Psychology_Certificate.pdf",
        type: "degree",
        uploadDate: "2024-05-25",
        fileSize: "2.3 MB",
        status: "pending"
      },
      {
        id: "DOC002",
        name: "State_License_2024.pdf",
        type: "license",
        uploadDate: "2024-05-25",
        fileSize: "1.8 MB",
        status: "pending"
      },
      {
        id: "DOC003",
        name: "CBT_Certification.pdf",
        type: "certificate",
        uploadDate: "2024-05-25",
        fileSize: "1.2 MB",
        status: "pending"
      }
    ],
    notes: "New therapist onboarding - priority review needed"
  },
  {
    id: "VER002",
    therapistId: "T003",
    therapistName: "Dr. Carol White",
    email: "carol.white@serenitycare.com",
    submissionDate: "2024-05-20",
    overallStatus: "incomplete",
    priority: "medium",
    documents: [
      {
        id: "DOC004",
        name: "MSW_Degree.pdf",
        type: "degree",
        uploadDate: "2024-05-20",
        fileSize: "3.1 MB",
        status: "approved"
      },
      {
        id: "DOC005",
        name: "Family_Therapy_Cert.pdf",
        type: "certificate",
        uploadDate: "2024-05-20",
        fileSize: "1.5 MB",
        status: "rejected",
        rejectionReason: "Certificate has expired. Please submit current certification."
      }
    ],
    notes: "Missing state license documentation"
  },
  {
    id: "VER003",
    therapistId: "T008",
    therapistName: "Dr. Helen Martinez",
    email: "helen.martinez@serenitycare.com",
    submissionDate: "2024-05-18",
    overallStatus: "approved",
    priority: "low",
    reviewedBy: "Admin User",
    reviewDate: "2024-05-22",
    documents: [
      {
        id: "DOC006",
        name: "PhD_Clinical_Psychology.pdf",
        type: "degree",
        uploadDate: "2024-05-18",
        fileSize: "2.8 MB",
        status: "approved"
      },
      {
        id: "DOC007",
        name: "State_License_Current.pdf",
        type: "license",
        uploadDate: "2024-05-18",
        fileSize: "1.4 MB",
        status: "approved"
      }
    ],
    notes: "All credentials verified successfully"
  },
  {
    id: "VER004",
    therapistId: "T009",
    therapistName: "Dr. James Wilson",
    email: "james.wilson@serenitycare.com",
    submissionDate: "2024-05-15",
    overallStatus: "rejected",
    priority: "medium",
    reviewedBy: "Admin User",
    reviewDate: "2024-05-20",
    documents: [
      {
        id: "DOC008",
        name: "Psychology_Degree.pdf",
        type: "degree",
        uploadDate: "2024-05-15",
        fileSize: "2.1 MB",
        status: "rejected",
        rejectionReason: "Document quality is poor and text is not legible. Please resubmit a clear copy."
      }
    ],
    notes: "Requires document resubmission"
  }
]

// Verification Actions Component
interface VerificationActionsProps {
  entry: VerificationEntry
  onApprove: (id: string, notes?: string) => void
  onReject: (id: string, reason: string) => void
}

function VerificationActions({ entry, onApprove, onReject }: VerificationActionsProps) {
  const [rejectReason, setRejectReason] = useState("")
  const [approvalNotes, setApprovalNotes] = useState("")

  const canApprove = entry.overallStatus === "pending" || entry.overallStatus === "incomplete"
  const canReject = entry.overallStatus === "pending" || entry.overallStatus === "incomplete"

  return (
    <div className="flex items-center gap-2">
      {canApprove && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white">
              <Check className="h-4 w-4 mr-1" />
              Approve
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Approve Credentials</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to approve the credentials for {entry.therapistName}? 
                This will grant them access to the platform.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-4">
              <label htmlFor="approval-notes">Additional Notes (Optional)</label>
              <Textarea
                id="approval-notes"
                placeholder="Add any notes about the approval..."
                value={approvalNotes}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setApprovalNotes(e.target.value)}
                className="mt-2"
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => onApprove(entry.id, approvalNotes)}
                className="bg-green-600 hover:bg-green-700"
              >
                Approve Credentials
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {canReject && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="destructive">
              <X className="h-4 w-4 mr-1" />
              Reject
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reject Credentials</AlertDialogTitle>
              <AlertDialogDescription>
                Please provide a reason for rejecting {entry.therapistName}'s credentials. 
                This information will be sent to the therapist.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-4">
              <label htmlFor="reject-reason">Rejection Reason *</label>
              <Textarea
                id="reject-reason"
                placeholder="Please specify why the credentials are being rejected..."
                value={rejectReason}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setRejectReason(e.target.value)}
                className="mt-2"
                required
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (rejectReason.trim()) {
                    onReject(entry.id, rejectReason)
                    setRejectReason("")
                  }
                }}
                className="bg-red-600 hover:bg-red-700"
                disabled={!rejectReason.trim()}
              >
                Reject Credentials
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}

// Document Detail Dialog
interface DocumentDetailDialogProps {
  documents: CredentialDocument[]
  therapistName: string
}

function DocumentDetailDialog({ documents, therapistName }: DocumentDetailDialogProps) {
  const getDocumentTypeIcon = (type: string) => {
    switch (type) {
      case "license": return <AlertCircle className="h-4 w-4" />
      case "certificate": return <FileText className="h-4 w-4" />
      case "degree": return <FileText className="h-4 w-4" />
      default: return <FileText className="h-4 w-4" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved": return "text-green-600 bg-green-50 border-green-200"
      case "rejected": return "text-red-600 bg-red-50 border-red-200"
      case "pending": return "text-yellow-600 bg-yellow-50 border-yellow-200"
      default: return "text-gray-600 bg-gray-50 border-gray-200"
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Eye className="h-4 w-4 mr-2" />
          View Documents ({documents.length})
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Credential Documents - {therapistName}</DialogTitle>
          <DialogDescription>
            Review all submitted credential documents and their verification status.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {documents.map((doc) => (
            <div key={doc.id} className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getDocumentTypeIcon(doc.type)}
                  <div>
                    <p className="font-medium">{doc.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {doc.type.charAt(0).toUpperCase() + doc.type.slice(1)} • {doc.fileSize} • 
                      Uploaded {new Date(doc.uploadDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(doc.status)}`}>
                    {doc.status === "approved" && <CheckCircle2 className="h-3 w-3" />}
                    {doc.status === "rejected" && <XCircle className="h-3 w-3" />}
                    {doc.status === "pending" && <Clock className="h-3 w-3" />}
                    <span className="capitalize">{doc.status}</span>
                  </div>
                  <Button variant="ghost" size="sm">
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {doc.rejectionReason && (
                <div className="bg-red-50 border border-red-200 rounded-md p-3">
                  <p className="text-sm text-red-600">
                    <strong>Rejection Reason:</strong> {doc.rejectionReason}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Column definitions for verification table
export const verificationColumns: ColumnDef<VerificationEntry>[] = [
  {
    accessorKey: "therapistName",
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
      const entry = row.original
      return (
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src={entry.avatar} alt={entry.therapistName} />
            <AvatarFallback className="bg-blue-100 text-blue-600">
              {entry.therapistName.split(' ').map(n => n[0]).join('')}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium">{entry.therapistName}</div>
            <div className="text-sm text-muted-foreground">{entry.email}</div>
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "submissionDate",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="hover:bg-muted/50"
      >
        Submitted
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const date = new Date(row.getValue("submissionDate") as string)
      const daysAgo = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24))
      return (
        <div>
          <div className="text-sm">{date.toLocaleDateString()}</div>
          <div className="text-xs text-muted-foreground">{daysAgo} days ago</div>
        </div>
      )
    },
  },
  {
    accessorKey: "documents",
    header: "Credentials",
    cell: ({ row }) => {
      const entry = row.original
      const approvedCount = entry.documents.filter(d => d.status === "approved").length
      const totalCount = entry.documents.length
      
      return (
        <div className="flex items-center gap-2">
          <DocumentDetailDialog documents={entry.documents} therapistName={entry.therapistName} />
          <div className="text-xs text-muted-foreground">
            {approvedCount}/{totalCount} approved
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "priority",
    header: "Priority",
    cell: ({ row }) => {
      const priority = row.getValue("priority") as string
      const getPriorityColor = () => {
        switch (priority) {
          case "high": return "text-red-600 bg-red-50 border-red-200"
          case "medium": return "text-yellow-600 bg-yellow-50 border-yellow-200"
          case "low": return "text-green-600 bg-green-50 border-green-200"
          default: return "text-gray-600 bg-gray-50 border-gray-200"
        }
      }

      return (
        <Badge variant="outline" className={getPriorityColor()}>
          {priority.charAt(0).toUpperCase() + priority.slice(1)}
        </Badge>
      )
    },
  },
  {
    accessorKey: "overallStatus",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("overallStatus") as string
      const getStatusIcon = () => {
        switch (status) {
          case "approved": return <CheckCircle2 className="h-4 w-4" />
          case "rejected": return <XCircle className="h-4 w-4" />
          case "pending": return <Clock className="h-4 w-4" />
          case "incomplete": return <AlertTriangle className="h-4 w-4" />
          default: return <Clock className="h-4 w-4" />
        }
      }
      
      const getStatusColor = () => {
        switch (status) {
          case "approved": return "text-green-600 bg-green-50 border-green-200"
          case "rejected": return "text-red-600 bg-red-50 border-red-200"
          case "pending": return "text-yellow-600 bg-yellow-50 border-yellow-200"
          case "incomplete": return "text-orange-600 bg-orange-50 border-orange-200"
          default: return "text-gray-600 bg-gray-50 border-gray-200"
        }
      }

      return (
        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor()}`}>
          {getStatusIcon()}
          <span className="capitalize">{status}</span>
        </div>
      )
    },
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => {
      const entry = row.original
      
      const handleApprove = (id: string, notes?: string) => {
        console.log(`Approving verification ${id}`, notes)
        // Implementation would update the verification status
      }

      const handleReject = (id: string, reason: string) => {
        console.log(`Rejecting verification ${id}`, reason)
        // Implementation would update the verification status
      }

      return (
        <VerificationActions 
          entry={entry}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )
    },
  },
]

// Enhanced DataTable component for verification
interface VerificationDataTableProps {
  columns: ColumnDef<VerificationEntry>[]
  data: VerificationEntry[]
}

function VerificationDataTable({ columns, data }: VerificationDataTableProps) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})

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
    <TooltipProvider>
      <div className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Input
            placeholder="Search therapists..."
            value={(table.getColumn("therapistName")?.getFilterValue() as string) ?? ""}
            onChange={(event) =>
              table.getColumn("therapistName")?.setFilterValue(event.target.value)
            }
            className="max-w-sm"
          />
          
          <Select
            value={(table.getColumn("overallStatus")?.getFilterValue() as string) ?? ""}
            onValueChange={(value: string) =>
              table.getColumn("overallStatus")?.setFilterValue(value === "all" ? "" : value)
            }
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="incomplete">Incomplete</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={(table.getColumn("priority")?.getFilterValue() as string) ?? ""}
            onValueChange={(value: string) =>
              table.getColumn("priority")?.setFilterValue(value === "all" ? "" : value)
            }
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Filter by priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-yellow-600" />
              <div>
                <div className="text-2xl font-bold text-yellow-600">
                  {data.filter(d => d.overallStatus === "pending").length}
                </div>
                <div className="text-sm text-muted-foreground">Pending Review</div>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <div>
                <div className="text-2xl font-bold text-green-600">
                  {data.filter(d => d.overallStatus === "approved").length}
                </div>
                <div className="text-sm text-muted-foreground">Approved</div>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-600" />
              <div>
                <div className="text-2xl font-bold text-red-600">
                  {data.filter(d => d.overallStatus === "rejected").length}
                </div>
                <div className="text-sm text-muted-foreground">Rejected</div>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <div>
                <div className="text-2xl font-bold text-orange-600">
                  {data.filter(d => d.overallStatus === "incomplete").length}
                </div>
                <div className="text-sm text-muted-foreground">Incomplete</div>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-md border bg-white shadow-sm">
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
                    No verification entries found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {table.getRowModel().rows.length} of {data.length} entries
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
    </TooltipProvider>
  )
}

// Main Verification Panel Component
export default function TherapistVerificationPanel() {
  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Credential Verification</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          Review and verify therapist credentials, licenses, and certifications. 
          Approve or reject submissions with detailed feedback to ensure compliance and quality standards.
        </p>
      </div>
      
      <VerificationDataTable
        columns={verificationColumns}
        data={verificationData}
      />
    </div>
  )
}