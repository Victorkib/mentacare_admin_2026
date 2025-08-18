'use client';

import React from 'react';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import PageTitle from '@/components/PageTitle';
import type { Patient } from './columns';
import {
  useGetPatientsQuery,
  useGetPatientsSummaryQuery,
  useDeletePatientMutation,
  useFlagPatientMutation,
  useAssignTherapistToPatientMutation,
} from '../../services/api';
import { useState, useCallback, useMemo } from 'react';
import {
  Users,
  UserCheck,
  Flag,
  UserX,
  Loader2,
  Search,
  Filter,
  Download,
  Plus,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  UserPlus,
  AlertTriangle,
  Calendar,
  FileText,
  Activity,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Settings,
  TrendingUp,
  Grid3X3,
  List,
  SortAsc,
  SortDesc,
  Mail,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  BarChart3,
  CalendarIcon,
  MessageSquare,
  Shield,
  Zap,
  Clock3,
  Users2,
  Sparkles,
  Crown,
  Lightbulb,
  ChevronRight,
} from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { format } from 'date-fns';
import useColorMode from '@/hooks/useColorMode';
import DarkModeSwitcher from '@/components/Header/DarkModeSwitcher';

type ViewMode = 'grid' | 'list' | 'table';
type SortField = 'name' | 'email' | 'createdAt' | 'age';
type SortOrder = 'asc' | 'desc';

const PatientsPage = () => {
  const [colorMode] = useColorMode();

  // State management
  const [pageSize] = useState(15);
  const [lastDocId, setLastDocId] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [therapistFilter, setTherapistFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [selectedPatients, setSelectedPatients] = useState<string[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showPatientDrawer, setShowPatientDrawer] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState<Patient | null>(null);
  const [bulkAction, setBulkAction] = useState<string>('');
  const [bulkActionData, setBulkActionData] = useState<any>({});
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Advanced filters
  const [ageRange, setAgeRange] = useState<[number, number]>([0, 100]);
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<{
    from: Date | null;
    to: Date | null;
  }>({ from: null, to: null });
  const [flagsFilter, setFlagsFilter] = useState<string>('all');

  // Debounce search
  const debouncedKeyword = useDebounce(keyword, 500);

  // API calls
  const { data, isLoading, isError, error, isFetching, refetch } =
    useGetPatientsQuery(
      {
        pageSize,
        lastDocId,
        keyword: debouncedKeyword,
        profileComplete: status === 'all' ? undefined : status,
        therapistId: therapistFilter === 'all' ? undefined : therapistFilter,
      },
      {
        refetchOnMountOrArgChange: 300,
        refetchOnFocus: false,
        refetchOnReconnect: false,
      },
    );

  const { data: summaryData, isLoading: isSummaryLoading } =
    useGetPatientsSummaryQuery(undefined, {
      refetchOnMountOrArgChange: 600,
      refetchOnFocus: false,
      refetchOnReconnect: false,
    });

  const [deletePatient, { isLoading: isDeleting }] = useDeletePatientMutation();
  const [flagPatient, { isLoading: isFlagging }] = useFlagPatientMutation();
  const [assignTherapist, { isLoading: isAssigning }] =
    useAssignTherapistToPatientMutation();

  const patients: Patient[] = data?.patients || [];
  const hasMore = data?.hasMore || false;

  // Memoized filtered and sorted patients
  const processedPatients = useMemo(() => {
    let filtered = [...patients];

    // Apply advanced filters
    if (genderFilter !== 'all') {
      filtered = filtered.filter(
        (p) => p.gender?.toLowerCase() === genderFilter.toLowerCase(),
      );
    }

    if (ageRange[0] > 0 || ageRange[1] < 100) {
      filtered = filtered.filter((p) => {
        const age = p.age || 0;
        return age >= ageRange[0] && age <= ageRange[1];
      });
    }

    if (flagsFilter !== 'all') {
      if (flagsFilter === 'flagged') {
        filtered = filtered.filter((p) => p.flags && p.flags.length > 0);
      } else if (flagsFilter === 'unflagged') {
        filtered = filtered.filter((p) => !p.flags || p.flags.length === 0);
      }
    }

    // Sort patients
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortField) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'email':
          aValue = a.email.toLowerCase();
          bValue = b.email.toLowerCase();
          break;
        case 'createdAt':
          aValue = new Date(a.createdAt);
          bValue = new Date(b.createdAt);
          break;
        case 'age':
          aValue = a.age || 0;
          bValue = b.age || 0;
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [patients, genderFilter, ageRange, flagsFilter, sortField, sortOrder]);

  // Event handlers
  const handleNextPage = useCallback(() => {
    if (hasMore && data?.lastDocId) {
      setLastDocId(data.lastDocId);
    }
  }, [hasMore, data?.lastDocId]);

  const handlePrevPage = useCallback(() => {
    setLastDocId(null);
  }, []);

  const handleSearch = useCallback((value: string) => {
    setKeyword(value);
    setLastDocId(null);
  }, []);

  const handleStatusFilter = useCallback((value: string) => {
    setStatus(value);
    setLastDocId(null);
  }, []);

  const handleTherapistFilter = useCallback((value: string) => {
    setTherapistFilter(value);
    setLastDocId(null);
  }, []);

  const handlePatientSelect = useCallback(
    (patientId: string, selected: boolean) => {
      setSelectedPatients((prev) =>
        selected ? [...prev, patientId] : prev.filter((id) => id !== patientId),
      );
    },
    [],
  );

  const handleSelectAll = useCallback(
    (selected: boolean) => {
      setSelectedPatients(selected ? processedPatients.map((p) => p.id) : []);
    },
    [processedPatients],
  );

  const handleViewPatient = useCallback((patient: Patient) => {
    setSelectedPatient(patient);
    setShowPatientDrawer(true);
  }, []);

  const handleDeletePatient = useCallback((patient: Patient) => {
    setPatientToDelete(patient);
    setShowDeleteDialog(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!patientToDelete) return;

    try {
      await deletePatient(patientToDelete.id).unwrap();
      setShowDeleteDialog(false);
      setPatientToDelete(null);
      refetch();
    } catch (error) {
      console.error('Failed to delete patient:', error);
    }
  }, [patientToDelete, deletePatient, refetch]);

  const handleBulkAction = useCallback(async () => {
    if (!bulkAction || selectedPatients.length === 0) return;

    try {
      switch (bulkAction) {
        case 'delete':
          for (const patientId of selectedPatients) {
            await deletePatient(patientId).unwrap();
          }
          break;
        case 'flag':
          for (const patientId of selectedPatients) {
            await flagPatient({
              patientId,
              flag: bulkActionData.flagMessage || 'Bulk flagged',
            }).unwrap();
          }
          break;
        case 'assign':
          for (const patientId of selectedPatients) {
            await assignTherapist({
              patientId,
              therapistId: bulkActionData.therapistId,
            }).unwrap();
          }
          break;
      }

      setSelectedPatients([]);
      setShowBulkActions(false);
      setBulkAction('');
      setBulkActionData({});
      refetch();
    } catch (error) {
      console.error('Bulk action failed:', error);
    }
  }, [
    bulkAction,
    selectedPatients,
    bulkActionData,
    deletePatient,
    flagPatient,
    assignTherapist,
    refetch,
  ]);

  const handleSort = useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
      } else {
        setSortField(field);
        setSortOrder('asc');
      }
    },
    [sortField, sortOrder],
  );

  const toggleRowExpansion = useCallback((patientId: string) => {
    setExpandedRows((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(patientId)) {
        newSet.delete(patientId);
      } else {
        newSet.add(patientId);
      }
      return newSet;
    });
  }, []);

  // Enhanced summary cards with premium styling
  const summaryCards = useMemo(() => {
    if (!summaryData) return null;

    const cards = [
      {
        title: 'Total Patients',
        value: summaryData.total,
        icon: Users,
        color: 'text-blue-600 dark:text-blue-400',
        bgColor:
          'bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20',
        borderColor: 'border-blue-200 dark:border-blue-700',
        description: 'All registered patients',
        trend: '+12% from last month',
        trendColor: 'text-green-600 dark:text-green-400',
        sparkle: Sparkles,
      },
      {
        title: 'Complete Profiles',
        value: summaryData.complete,
        icon: UserCheck,
        color: 'text-emerald-600 dark:text-emerald-400',
        bgColor:
          'bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20',
        borderColor: 'border-emerald-200 dark:border-emerald-700',
        description: 'Complete profiles',
        trend: '+8% from last month',
        trendColor: 'text-green-600 dark:text-green-400',
        sparkle: Crown,
      },
      {
        title: 'Incomplete',
        value: summaryData.incomplete,
        icon: UserX,
        color: 'text-amber-600 dark:text-amber-400',
        bgColor:
          'bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20',
        borderColor: 'border-amber-200 dark:border-amber-700',
        description: 'Incomplete profiles',
        trend: '-5% from last month',
        trendColor: 'text-red-600 dark:text-red-400',
        sparkle: Lightbulb,
      },
      {
        title: 'Flagged',
        value: summaryData.flagged,
        icon: Flag,
        color: 'text-red-600 dark:text-red-400',
        bgColor:
          'bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20',
        borderColor: 'border-red-200 dark:border-red-700',
        description: 'Require attention',
        trend: '+3% from last month',
        trendColor: 'text-red-600 dark:text-red-400',
        sparkle: AlertTriangle,
      },
    ];

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {cards.map((card, index) => (
          <Card
            key={index}
            className={`relative overflow-hidden hover:shadow-xl transition-all duration-500 border-2 ${card.borderColor} ${card.bgColor} group hover:scale-105 transform`}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground dark:text-gray-300">
                {card.title}
              </CardTitle>
              <div className="relative">
                <div
                  className={`p-3 rounded-xl ${card.bgColor} shadow-lg group-hover:shadow-xl transition-all duration-300`}
                >
                  <card.icon className={`h-5 w-5 ${card.color}`} />
                </div>
                <card.sparkle className="absolute -top-1 -right-1 h-3 w-3 text-yellow-400 animate-pulse" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-2 bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                {card.value}
              </div>
              <p className="text-xs text-muted-foreground dark:text-gray-400 mb-3">
                {card.description}
              </p>
              <div className="flex items-center text-xs">
                <TrendingUp className={`h-3 w-3 ${card.trendColor} mr-1`} />
                <span className={card.trendColor}>{card.trend}</span>
              </div>
            </CardContent>
            <div
              className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${card.bgColor}`}
            />
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-white/10 to-transparent rounded-full -mr-10 -mt-10" />
          </Card>
        ))}
      </div>
    );
  }, [summaryData]);

  // Enhanced patient card for grid view
  const PatientCard = useCallback(
    ({ patient }: { patient: Patient }) => (
      <Card className="group hover:shadow-2xl transition-all duration-500 border-0 shadow-lg bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 hover:scale-105 transform">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Avatar className="h-14 w-14 ring-4 ring-white dark:ring-gray-700 shadow-lg">
                  <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white font-bold text-lg">
                    {patient.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                {patient.isProfileComplete && (
                  <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-1 shadow-lg">
                    <CheckCircle className="h-3 w-3 text-white" />
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-1 shadow-lg">
                  <Zap className="h-3 w-3 text-white" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lg truncate bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                  {patient.name}
                </h3>
                <p className="text-sm text-muted-foreground dark:text-gray-400 truncate flex items-center">
                  <Mail className="h-3 w-3 mr-1" />
                  {patient.email}
                </p>
                <div className="flex items-center mt-2 space-x-2">
                  {patient.age && (
                    <Badge
                      variant="secondary"
                      className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                    >
                      {patient.age}y
                    </Badge>
                  )}
                  {patient.gender && (
                    <Badge
                      variant="outline"
                      className="text-xs border-purple-200 text-purple-800 dark:border-purple-700 dark:text-purple-200"
                    >
                      {patient.gender}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={() => handleViewPatient(patient)}
                  className="cursor-pointer"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View Details
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Patient
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Assign Therapist
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-red-600 cursor-pointer"
                  onClick={() => handleDeletePatient(patient)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground dark:text-gray-400 flex items-center">
                <Shield className="h-3 w-3 mr-1" />
                Profile Status
              </span>
              <Badge
                variant={patient.isProfileComplete ? 'default' : 'secondary'}
                className="text-xs"
              >
                {patient.isProfileComplete ? 'Complete' : 'Incomplete'}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground dark:text-gray-400 flex items-center">
                <Users2 className="h-3 w-3 mr-1" />
                Therapist
              </span>
              <span className="font-medium text-xs">
                {patient.assigned_therapist_info?.full_name || 'Unassigned'}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground dark:text-gray-400 flex items-center">
                <CalendarIcon className="h-3 w-3 mr-1" />
                Joined
              </span>
              <span className="text-xs">
                {format(new Date(patient.createdAt), 'MMM dd, yyyy')}
              </span>
            </div>
            {patient.flags && patient.flags.length > 0 && (
              <div className="flex items-center space-x-1 mt-2 p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <Flag className="h-3 w-3 text-red-500" />
                <span className="text-xs text-red-600 dark:text-red-400 font-medium">
                  {patient.flags.length} flag(s)
                </span>
              </div>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full mt-4 opacity-0 group-hover:opacity-100 transition-all duration-300 bg-gradient-to-r from-blue-500 to-purple-500 text-white border-0 hover:from-blue-600 hover:to-purple-600"
            onClick={() => handleViewPatient(patient)}
          >
            <Eye className="h-4 w-4 mr-2" />
            View Details
          </Button>
        </CardContent>
      </Card>
    ),
    [handleViewPatient, handleDeletePatient],
  );

  const AdvancedTable = useCallback(() => {
    const SortableHeader = ({
      field,
      children,
    }: {
      field: SortField;
      children: React.ReactNode;
    }) => (
      <TableHead
        className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors select-none font-semibold"
        onClick={() => handleSort(field)}
      >
        <div className="flex items-center space-x-2">
          <span>{children}</span>
          {sortField === field ? (
            sortOrder === 'asc' ? (
              <ChevronUp className="h-4 w-4 text-blue-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-blue-500" />
            )
          ) : (
            <ArrowUpDown className="h-4 w-4 text-gray-400" />
          )}
        </div>
      </TableHead>
    );

    return (
      <>
        {/* Table Container */}
        <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
          <div className="relative">
            {/* Main Table with Sticky Actions */}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-gray-50 dark:bg-gray-900">
                  <TableRow className="border-b border-gray-200 dark:border-gray-700">
                    <TableHead className="w-12 pl-6">
                      <Checkbox
                        checked={
                          selectedPatients.length ===
                            processedPatients.length &&
                          processedPatients.length > 0
                        }
                        onCheckedChange={handleSelectAll}
                        className="border-gray-300 dark:border-gray-600"
                      />
                    </TableHead>
                    <TableHead className="w-12"></TableHead>
                    <SortableHeader field="name">Patient</SortableHeader>
                    <SortableHeader field="email">Contact</SortableHeader>
                    <TableHead>Profile Status</TableHead>
                    <TableHead>Therapist</TableHead>
                    <SortableHeader field="createdAt">Joined</SortableHeader>
                    <TableHead>Flags</TableHead>
                    <TableHead className="sticky right-0 bg-gray-50 dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 w-40 text-center">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="bg-white dark:bg-gray-800">
                  {processedPatients.map((patient) => (
                    <React.Fragment key={patient.id}>
                      <TableRow
                        className={`border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 ${
                          selectedPatients.includes(patient.id)
                            ? 'bg-blue-50 dark:bg-blue-900/20'
                            : ''
                        }`}
                      >
                        <TableCell className="pl-6">
                          <Checkbox
                            checked={selectedPatients.includes(patient.id)}
                            onCheckedChange={(checked) =>
                              handlePatientSelect(
                                patient.id,
                                checked as boolean,
                              )
                            }
                            className="border-gray-300 dark:border-gray-600"
                          />
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleRowExpansion(patient.id)}
                            className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-gray-700"
                          >
                            {expandedRows.has(patient.id) ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </Button>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <Avatar className="h-8 w-8">
                              <AvatarImage
                                src={patient.avatar || '/placeholder.svg'}
                                alt={patient.name}
                              />
                              <AvatarFallback className="bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400">
                                {patient.name
                                  .split(' ')
                                  .map((n) => n[0])
                                  .join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium text-gray-900 dark:text-white">
                                {patient.name}
                              </div>
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                ID: {patient.id}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="text-sm text-gray-900 dark:text-white">
                              {patient.email}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {patient.phone}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              patient.isProfileComplete
                                ? 'default'
                                : 'secondary'
                            }
                            className={
                              patient.isProfileComplete
                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                                : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                            }
                          >
                            {patient.isProfileComplete
                              ? 'Complete'
                              : 'Incomplete'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {patient.assigned_therapist_info ? (
                            <div className="flex items-center space-x-2">
                              <Avatar className="h-6 w-6">
                                <AvatarImage
                                  src={
                                    patient.assigned_therapist_info.avatar ||
                                    '/placeholder.svg'
                                  }
                                  alt={
                                    patient.assigned_therapist_info.full_name
                                  }
                                />
                                <AvatarFallback className="bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-400 text-xs">
                                  {patient.assigned_therapist_info.full_name
                                    .split(' ')
                                    .map((n) => n[0])
                                    .join('')}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-sm text-gray-900 dark:text-white">
                                {patient.assigned_therapist_info.full_name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-500 dark:text-gray-400">
                              Unassigned
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm text-gray-900 dark:text-white">
                            {format(
                              new Date(patient.createdAt),
                              'MMM dd, yyyy',
                            )}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {format(new Date(patient.createdAt), 'HH:mm')}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {patient.flags &&
                              patient.flags.map((flag, index) => (
                                <Badge
                                  key={index}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {flag}
                                </Badge>
                              ))}
                          </div>
                        </TableCell>
                        <TableCell className="sticky right-0 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 w-40">
                          <div className="flex flex-col space-y-1 p-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewPatient(patient)}
                              className="justify-start text-xs h-7 hover:bg-blue-100 dark:hover:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="justify-start text-xs h-7 hover:bg-green-100 dark:hover:bg-green-900/20 text-green-600 dark:text-green-400"
                            >
                              <Edit className="h-3 w-3 mr-1" />
                              Edit
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="justify-start text-xs h-7 hover:bg-gray-100 dark:hover:bg-gray-700"
                                >
                                  <MoreHorizontal className="h-3 w-3 mr-1" />
                                  More
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="w-48 z-[100] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg"
                                sideOffset={5}
                              >
                                <DropdownMenuItem className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700">
                                  <UserPlus className="h-4 w-4 mr-2" />
                                  Assign Therapist
                                </DropdownMenuItem>
                                <DropdownMenuItem className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700">
                                  <Flag className="h-4 w-4 mr-2" />
                                  Add Flag
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-red-600 cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/20"
                                  onClick={() => handleDeletePatient(patient)}
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                      {expandedRows.has(patient.id) && (
                        <TableRow className="bg-gray-50 dark:bg-gray-900/50">
                          <TableCell colSpan={9} className="p-0">
                            <div className="p-6 space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <Card className="p-4">
                                  <h4 className="font-semibold text-sm text-gray-900 dark:text-white mb-2">
                                    Personal Information
                                  </h4>
                                  <div className="space-y-2 text-sm">
                                    <div>
                                      <span className="text-gray-500 dark:text-gray-400">
                                        Age:
                                      </span>{' '}
                                      {patient.age}
                                    </div>
                                    <div>
                                      <span className="text-gray-500 dark:text-gray-400">
                                        Gender:
                                      </span>{' '}
                                      {patient.gender}
                                    </div>
                                    <div>
                                      <span className="text-gray-500 dark:text-gray-400">
                                        Address:
                                      </span>{' '}
                                      {patient.address}
                                    </div>
                                  </div>
                                </Card>
                                <Card className="p-4">
                                  <h4 className="font-semibold text-sm text-gray-900 dark:text-white mb-2">
                                    Medical Information
                                  </h4>
                                  <div className="space-y-2 text-sm">
                                    <div>
                                      <span className="text-gray-500 dark:text-gray-400">
                                        Condition:
                                      </span>{' '}
                                      {patient.condition}
                                    </div>
                                    <div>
                                      <span className="text-gray-500 dark:text-gray-400">
                                        Severity:
                                      </span>{' '}
                                      {patient.severity}
                                    </div>
                                    <div>
                                      <span className="text-gray-500 dark:text-gray-400">
                                        Last Session:
                                      </span>{' '}
                                      {patient.lastSession}
                                    </div>
                                  </div>
                                </Card>
                                <Card className="p-4">
                                  <h4 className="font-semibold text-sm text-gray-900 dark:text-white mb-2">
                                    Progress
                                  </h4>
                                  <div className="space-y-2 text-sm">
                                    <div>
                                      <span className="text-gray-500 dark:text-gray-400">
                                        Sessions:
                                      </span>{' '}
                                      {patient.totalSessions}
                                    </div>
                                    <div>
                                      <span className="text-gray-500 dark:text-gray-400">
                                        Progress:
                                      </span>{' '}
                                      {patient.progress}%
                                    </div>
                                    <div>
                                      <span className="text-gray-500 dark:text-gray-400">
                                        Next Appointment:
                                      </span>{' '}
                                      {patient.nextAppointment}
                                    </div>
                                  </div>
                                </Card>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </>
    );
  }, [
    processedPatients,
    selectedPatients,
    sortField,
    sortOrder,
    expandedRows,
    handleSort,
    handleSelectAll,
    handlePatientSelect,
    handleViewPatient,
    handleDeletePatient,
    toggleRowExpansion,
  ]);

  if (isLoading && !data) {
    return (
      <div className="flex items-center justify-center h-96 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800">
        <div className="text-center">
          <div className="relative">
            <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-blue-500" />
            <div className="absolute inset-0 h-12 w-12 animate-ping mx-auto bg-blue-400 rounded-full opacity-20"></div>
          </div>
          <p className="text-muted-foreground dark:text-gray-300 font-medium">
            Loading patients...
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Please wait while we fetch the data
          </p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center h-96 bg-gradient-to-br from-red-50 to-pink-50 dark:from-gray-900 dark:to-gray-800">
        <div className="text-center max-w-md">
          <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 dark:text-red-400 font-bold text-lg mb-2">
            Error loading patients
          </p>
          <p className="text-muted-foreground dark:text-gray-400 text-sm mb-4">
            {(error as any)?.data?.message ||
              'An unknown error occurred while fetching patient data'}
          </p>
          <Button
            onClick={() => refetch()}
            className="bg-red-500 hover:bg-red-600 text-white"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageTitle title="Patients | Serenity Care Dashboard" />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors duration-300">
        <div className="container mx-auto py-6 space-y-8">
          {/* Enhanced Header with Theme Support */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl shadow-lg">
                <Users className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                  Patient Management
                </h1>
                <p className="text-muted-foreground dark:text-gray-400 mt-2 text-lg">
                  Manage and monitor all registered patients, their profiles,
                  and therapist assignments.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <DarkModeSwitcher />
              <Button
                variant="outline"
                onClick={() => refetch()}
                disabled={isFetching}
                className="hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <RefreshCw
                  className={`h-4 w-4 mr-2 ${isFetching ? 'animate-spin' : ''}`}
                />
                Refresh
              </Button>
              <Button
                variant="outline"
                className="hover:bg-gray-100 dark:hover:bg-gray-700 bg-transparent"
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
              <Button className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white shadow-lg">
                <Plus className="h-4 w-4 mr-2" />
                Add Patient
              </Button>
            </div>
          </div>

          {/* Enhanced Summary Cards */}
          {summaryCards}

          {/* Enhanced Filters and Controls */}
          <Card className="border-0 shadow-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            <CardHeader className="pb-4 border-b border-gray-100 dark:border-gray-700">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex items-center gap-4 flex-1">
                  <div className="relative flex-1 lg:max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground dark:text-gray-400" />
                    <Input
                      placeholder="Search patients by name, email, or concerns..."
                      value={keyword}
                      onChange={(e) => handleSearch(e.target.value)}
                      className="pl-10 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                    />
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                    className={`${
                      showAdvancedFilters
                        ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-700'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    <Filter className="h-4 w-4 mr-2" />
                    Filters
                    {(Object.values({
                      status,
                      genderFilter,
                      flagsFilter,
                      therapistFilter,
                    }).some((v) => v !== 'all') ||
                      showAdvancedFilters) && (
                      <Badge className="ml-2 bg-blue-500 text-white">
                        {
                          Object.values({
                            status,
                            genderFilter,
                            flagsFilter,
                            therapistFilter,
                          }).filter((v) => v !== 'all').length
                        }
                      </Badge>
                    )}
                  </Button>
                </div>

                <div className="flex items-center gap-3">
                  {selectedPatients.length > 0 && (
                    <Button
                      variant="outline"
                      onClick={() => setShowBulkActions(true)}
                      className="bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-700 hover:bg-blue-100 dark:hover:bg-blue-900/30"
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      Actions ({selectedPatients.length})
                    </Button>
                  )}

                  <div className="flex items-center border border-gray-200 dark:border-gray-600 rounded-lg p-1 bg-gray-50 dark:bg-gray-700">
                    <Button
                      variant={viewMode === 'table' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setViewMode('table')}
                      className={
                        viewMode === 'table'
                          ? 'bg-white dark:bg-gray-600 shadow-sm'
                          : ''
                      }
                    >
                      <List className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={viewMode === 'list' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setViewMode('list')}
                      className={
                        viewMode === 'list'
                          ? 'bg-white dark:bg-gray-600 shadow-sm'
                          : ''
                      }
                    >
                      <BarChart3 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={viewMode === 'grid' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setViewMode('grid')}
                      className={
                        viewMode === 'grid'
                          ? 'bg-white dark:bg-gray-600 shadow-sm'
                          : ''
                      }
                    >
                      <Grid3X3 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Advanced Filters Panel */}
              {showAdvancedFilters && (
                <div className="mt-6 p-6 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-200 dark:border-gray-700 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                        Profile Status
                      </label>
                      <Select value={status} onValueChange={handleStatusFilter}>
                        <SelectTrigger className="bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600">
                          <SelectValue placeholder="Profile Status" />
                        </SelectTrigger>
                        <SelectContent className="z-[60] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg">
                          <SelectItem value="all">All Statuses</SelectItem>
                          <SelectItem value="true">Complete Profile</SelectItem>
                          <SelectItem value="false">
                            Incomplete Profile
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                        Gender
                      </label>
                      <Select
                        value={genderFilter}
                        onValueChange={setGenderFilter}
                      >
                        <SelectTrigger className="bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600">
                          <SelectValue placeholder="Gender" />
                        </SelectTrigger>
                        <SelectContent className="z-[60] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg">
                          <SelectItem value="all">All Genders</SelectItem>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                        Flag Status
                      </label>
                      <Select
                        value={flagsFilter}
                        onValueChange={setFlagsFilter}
                      >
                        <SelectTrigger className="bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600">
                          <SelectValue placeholder="Flag Status" />
                        </SelectTrigger>
                        <SelectContent className="z-[60] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg">
                          <SelectItem value="all">All Patients</SelectItem>
                          <SelectItem value="flagged">Flagged Only</SelectItem>
                          <SelectItem value="unflagged">
                            Unflagged Only
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                        Therapist
                      </label>
                      <Select
                        value={therapistFilter}
                        onValueChange={handleTherapistFilter}
                      >
                        <SelectTrigger className="bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600">
                          <SelectValue placeholder="Therapist" />
                        </SelectTrigger>
                        <SelectContent className="z-[60] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg">
                          <SelectItem value="all">All Therapists</SelectItem>
                          <SelectItem value="none">Unassigned</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Sort by:
                      </span>
                      <Select
                        value={sortField}
                        onValueChange={(value) =>
                          setSortField(value as SortField)
                        }
                      >
                        <SelectTrigger className="w-32 bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="z-[60] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg">
                          <SelectItem value="name">Name</SelectItem>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="createdAt">Date Added</SelectItem>
                          <SelectItem value="age">Age</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
                        }
                        className="bg-white dark:bg-gray-700"
                      >
                        {sortOrder === 'asc' ? (
                          <SortAsc className="h-4 w-4" />
                        ) : (
                          <SortDesc className="h-4 w-4" />
                        )}
                      </Button>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setStatus('all');
                        setGenderFilter('all');
                        setFlagsFilter('all');
                        setTherapistFilter('all');
                        setAgeRange([0, 100]);
                        setSortField('createdAt');
                        setSortOrder('desc');
                      }}
                      className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                    >
                      Clear Filters
                    </Button>
                  </div>
                </div>
              )}
            </CardHeader>

            <CardContent className="p-6">
              {/* Results Summary */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4 text-sm text-muted-foreground dark:text-gray-400">
                  <span className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Showing {processedPatients.length} of {patients.length}{' '}
                    patients
                  </span>
                  {isFetching && (
                    <div className="flex items-center gap-2 text-blue-500 dark:text-blue-400">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>updating...</span>
                    </div>
                  )}
                </div>

                {viewMode === 'table' && (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={
                        selectedPatients.length === processedPatients.length &&
                        processedPatients.length > 0
                      }
                      onCheckedChange={handleSelectAll}
                      className="border-gray-300 dark:border-gray-600"
                    />
                    <span className="text-sm text-muted-foreground dark:text-gray-400">
                      Select All
                    </span>
                  </div>
                )}
              </div>

              {/* Patient Display */}
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {processedPatients.map((patient) => (
                    <PatientCard key={patient.id} patient={patient} />
                  ))}
                </div>
              ) : viewMode === 'table' ? (
                <AdvancedTable />
              ) : (
                <div className="space-y-4">
                  {processedPatients.map((patient) => (
                    <Card
                      key={patient.id}
                      className="p-4 hover:shadow-lg transition-all duration-300 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <Checkbox
                            checked={selectedPatients.includes(patient.id)}
                            onCheckedChange={(checked) =>
                              handlePatientSelect(
                                patient.id,
                                checked as boolean,
                              )
                            }
                            className="border-gray-300 dark:border-gray-600"
                          />
                          <Avatar className="h-12 w-12 ring-2 ring-white dark:ring-gray-700 shadow-md">
                            <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white font-semibold">
                              {patient.name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white">
                              {patient.name}
                            </h3>
                            <p className="text-sm text-muted-foreground dark:text-gray-400">
                              {patient.email}
                            </p>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge
                                variant={
                                  patient.isProfileComplete
                                    ? 'default'
                                    : 'secondary'
                                }
                                className="text-xs"
                              >
                                {patient.isProfileComplete
                                  ? 'Complete'
                                  : 'Incomplete'}
                              </Badge>
                              {patient.flags && patient.flags.length > 0 && (
                                <Badge
                                  variant="destructive"
                                  className="text-xs"
                                >
                                  <Flag className="h-3 w-3 mr-1" />
                                  {patient.flags.length}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewPatient(patient)}
                            className="hover:bg-blue-100 dark:hover:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="hover:bg-green-100 dark:hover:bg-green-900/20 text-green-600 dark:text-green-400"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeletePatient(patient)}
                            className="hover:bg-red-100 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}

              {/* Enhanced Pagination */}
              <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
                <div className="text-sm text-muted-foreground dark:text-gray-400">
                  Page {Math.floor((lastDocId ? 1 : 0) + 1)} of many
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handlePrevPage}
                    disabled={!lastDocId || isFetching}
                    variant="outline"
                    size="sm"
                    className="hover:bg-gray-100 dark:hover:bg-gray-700 bg-transparent"
                  >
                    Previous
                  </Button>
                  <Button
                    onClick={handleNextPage}
                    disabled={!hasMore || isFetching}
                    variant="outline"
                    size="sm"
                    className="hover:bg-gray-100 dark:hover:bg-gray-700 bg-transparent"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Enhanced Patient Details Drawer */}
      <Sheet open={showPatientDrawer} onOpenChange={setShowPatientDrawer}>
        <SheetContent className="w-full sm:max-w-3xl overflow-y-auto bg-white dark:bg-gray-800">
          {selectedPatient && (
            <>
              <SheetHeader className="pt-10 pb-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <Avatar className="h-20 w-20 ring-4 ring-white dark:ring-gray-700 shadow-xl">
                      <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white text-2xl font-bold">
                        {selectedPatient.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    {selectedPatient.isProfileComplete && (
                      <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-1 shadow-lg">
                        <CheckCircle className="h-4 w-4 text-white" />
                      </div>
                    )}
                    <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-1 shadow-lg">
                      <Zap className="h-4 w-4 text-white" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <SheetTitle className="text-3xl bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                      {selectedPatient.name}
                    </SheetTitle>
                    <SheetDescription className="text-lg text-muted-foreground dark:text-gray-400">
                      {selectedPatient.email}
                    </SheetDescription>
                    <div className="flex items-center gap-3 mt-3">
                      <Badge
                        variant={
                          selectedPatient.isProfileComplete
                            ? 'default'
                            : 'secondary'
                        }
                        className={`${
                          selectedPatient.isProfileComplete
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                        }`}
                      >
                        {selectedPatient.isProfileComplete ? (
                          <>
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Complete Profile
                          </>
                        ) : (
                          <>
                            <Clock3 className="h-3 w-3 mr-1" />
                            Incomplete Profile
                          </>
                        )}
                      </Badge>
                      {selectedPatient.flags &&
                        selectedPatient.flags.length > 0 && (
                          <Badge variant="destructive" className="shadow-lg">
                            <Flag className="h-3 w-3 mr-1" />
                            {selectedPatient.flags.length} Flag(s)
                          </Badge>
                        )}
                    </div>
                  </div>
                </div>
              </SheetHeader>

              <Tabs defaultValue="overview" className="space-y-6 mt-6">
                <TabsList className="grid w-full grid-cols-4 bg-gray-100 dark:bg-gray-700">
                  <TabsTrigger
                    value="overview"
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-600"
                  >
                    Overview
                  </TabsTrigger>
                  <TabsTrigger
                    value="details"
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-600"
                  >
                    Details
                  </TabsTrigger>
                  <TabsTrigger
                    value="history"
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-600"
                  >
                    History
                  </TabsTrigger>
                  <TabsTrigger
                    value="documents"
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-600"
                  >
                    Documents
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-6">
                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 gap-4">
                    <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-700">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-blue-500 rounded-lg">
                            <Activity className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                              Sessions
                            </p>
                            <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                              12
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-700">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-green-500 rounded-lg">
                            <Clock className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-green-800 dark:text-green-200">
                              Last Session
                            </p>
                            <p className="text-sm font-semibold text-green-900 dark:text-green-100">
                              2 days ago
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Basic Info */}
                  <Card className="border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center">
                        <Users className="h-5 w-5 mr-2 text-blue-500" />
                        Basic Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-6">
                        <div>
                          <label className="text-sm font-medium text-muted-foreground dark:text-gray-400">
                            Age
                          </label>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white">
                            {selectedPatient.age || 'Not specified'}
                          </p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground dark:text-gray-400">
                            Gender
                          </label>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white capitalize">
                            {selectedPatient.gender || 'Not specified'}
                          </p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground dark:text-gray-400">
                            Joined
                          </label>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white">
                            {format(
                              new Date(selectedPatient.createdAt),
                              'MMMM dd, yyyy',
                            )}
                          </p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground dark:text-gray-400">
                            Last Updated
                          </label>
                          <p className="text-lg font-semibold text-gray-900 dark:text-white">
                            {format(
                              new Date(selectedPatient.updatedAt),
                              'MMMM dd, yyyy',
                            )}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Assigned Therapist */}
                  <Card className="border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center">
                        <Users2 className="h-5 w-5 mr-2 text-purple-500" />
                        Assigned Therapist
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {selectedPatient.assigned_therapist_info ? (
                        <div className="flex items-center space-x-4 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-700">
                          <Avatar className="h-12 w-12">
                            <AvatarFallback className="bg-purple-500 text-white">
                              {selectedPatient.assigned_therapist_info.full_name.charAt(
                                0,
                              )}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {
                                selectedPatient.assigned_therapist_info
                                  .full_name
                              }
                            </p>
                            <p className="text-sm text-muted-foreground dark:text-gray-400">
                              {selectedPatient.assigned_therapist_info.email}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700">
                          <UserX className="h-12 w-12 text-muted-foreground dark:text-gray-400 mx-auto mb-3" />
                          <p className="text-muted-foreground dark:text-gray-400 mb-4">
                            No therapist assigned
                          </p>
                          <Button
                            size="sm"
                            className="bg-purple-500 hover:bg-purple-600 text-white"
                          >
                            <UserPlus className="h-4 w-4 mr-2" />
                            Assign Therapist
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Concerns */}
                  {selectedPatient.concerns && (
                    <Card className="border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center">
                          <MessageSquare className="h-5 w-5 mr-2 text-orange-500" />
                          Concerns
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                          {selectedPatient.concerns}
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="details" className="space-y-6">
                  <Card className="border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <FileText className="h-5 w-5 mr-2 text-blue-500" />
                        Detailed Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground dark:text-gray-400">
                          Patient ID
                        </label>
                        <p className="text-sm font-mono bg-gray-100 dark:bg-gray-700 p-3 rounded border">
                          {selectedPatient.id}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground dark:text-gray-400">
                          UID
                        </label>
                        <p className="text-sm font-mono bg-gray-100 dark:bg-gray-700 p-3 rounded border">
                          {selectedPatient.uid || 'Not set'}
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground dark:text-gray-400">
                          Emergency Contact
                        </label>
                        <p className="text-sm bg-gray-100 dark:bg-gray-700 p-3 rounded border">
                          {selectedPatient.emergencyContact || 'Not provided'}
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Flags */}
                  {selectedPatient.flags &&
                    selectedPatient.flags.length > 0 && (
                      <Card className="border-2 border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20">
                        <CardHeader>
                          <CardTitle className="text-lg text-red-600 dark:text-red-400 flex items-center">
                            <Flag className="h-5 w-5 mr-2" />
                            Flags ({selectedPatient.flags.length})
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {selectedPatient.flags.map((flag, index) => (
                              <div
                                key={index}
                                className="p-4 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg"
                              >
                                <p className="text-sm text-red-800 dark:text-red-200">
                                  {flag}
                                </p>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                </TabsContent>

                <TabsContent value="history" className="space-y-6">
                  <Card className="border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Calendar className="h-5 w-5 mr-2 text-green-500" />
                        Session History
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center py-12 text-muted-foreground dark:text-gray-400">
                        <Calendar className="h-16 w-16 mx-auto mb-4 opacity-50" />
                        <p className="text-lg">
                          Session history will be displayed here
                        </p>
                        <p className="text-sm mt-2">
                          Connect with the session management system to view
                          patient history
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="documents" className="space-y-6">
                  <Card className="border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <FileText className="h-5 w-5 mr-2 text-indigo-500" />
                        Documents
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {selectedPatient.documents &&
                      selectedPatient.documents.length > 0 ? (
                        <div className="space-y-3">
                          {selectedPatient.documents.map((doc, index) => (
                            <div
                              key={index}
                              className="flex items-center space-x-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                            >
                              <FileText className="h-6 w-6 text-blue-500" />
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                  {doc.split('/').pop()}
                                </p>
                                <p className="text-xs text-muted-foreground dark:text-gray-400">
                                  Uploaded recently
                                </p>
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                className="hover:bg-blue-50 dark:hover:bg-blue-900/20 bg-transparent"
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12 text-muted-foreground dark:text-gray-400">
                          <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                          <p className="text-lg">No documents uploaded</p>
                          <p className="text-sm mt-2">
                            Documents will appear here when uploaded by the
                            patient or therapist
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                <Button className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-lg">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Patient
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 hover:bg-purple-50 dark:hover:bg-purple-900/20 border-purple-200 dark:border-purple-700 text-purple-600 dark:text-purple-400 bg-transparent"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Assign Therapist
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 hover:bg-orange-50 dark:hover:bg-orange-900/20 border-orange-200 dark:border-orange-700 text-orange-600 dark:text-orange-400 bg-transparent"
                >
                  <Flag className="h-4 w-4 mr-2" />
                  Add Flag
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
              Delete Patient
            </DialogTitle>
            <DialogDescription className="text-gray-600 dark:text-gray-300">
              Are you sure you want to delete{' '}
              <strong className="text-gray-900 dark:text-white">
                {patientToDelete?.name}
              </strong>
              ? This action cannot be undone and will permanently remove all
              patient data.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
              className="hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={isDeleting}
              className="bg-red-500 hover:bg-red-600"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Patient
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Actions Dialog */}
      <Dialog open={showBulkActions} onOpenChange={setShowBulkActions}>
        <DialogContent className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-blue-500" />
              Bulk Actions
            </DialogTitle>
            <DialogDescription className="text-gray-600 dark:text-gray-300">
              Perform actions on {selectedPatients.length} selected patient(s).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={bulkAction} onValueChange={setBulkAction}>
              <SelectTrigger className="bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600">
                <SelectValue placeholder="Select an action" />
              </SelectTrigger>
              <SelectContent className="z-[110] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg">
                <SelectItem value="flag">Add Flag</SelectItem>
                <SelectItem value="assign">Assign Therapist</SelectItem>
                <SelectItem value="export">Export Data</SelectItem>
                <SelectItem value="delete">Delete Patients</SelectItem>
              </SelectContent>
            </Select>

            {bulkAction === 'flag' && (
              <Textarea
                placeholder="Enter flag message..."
                value={bulkActionData.flagMessage || ''}
                onChange={(e) =>
                  setBulkActionData({
                    ...bulkActionData,
                    flagMessage: e.target.value,
                  })
                }
                className="bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600"
              />
            )}

            {bulkAction === 'assign' && (
              <Select
                value={bulkActionData.therapistId || ''}
                onValueChange={(value) =>
                  setBulkActionData({ ...bulkActionData, therapistId: value })
                }
              >
                <SelectTrigger className="bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600">
                  <SelectValue placeholder="Select therapist" />
                </SelectTrigger>
                <SelectContent className="z-[110] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg">
                  <SelectItem value="therapist1">Dr. Smith</SelectItem>
                  <SelectItem value="therapist2">Dr. Johnson</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowBulkActions(false)}
              className="hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              Cancel
            </Button>
            <Button
              onClick={handleBulkAction}
              disabled={
                !bulkAction ||
                (bulkAction === 'flag' && !bulkActionData.flagMessage) ||
                (bulkAction === 'assign' && !bulkActionData.therapistId)
              }
              className="bg-blue-500 hover:bg-blue-600 text-white"
            >
              Apply Action
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default PatientsPage;
