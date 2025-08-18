'use client';

import { useState, useMemo } from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import {
  useGetTherapistsQuery,
  useGetTherapistsSummaryQuery,
  useGetTherapistSpecializationsQuery,
  useDeleteTherapistMutation,
  useBatchUpdateTherapistsMutation,
  type Therapist,
} from '@/services/optimizedTherapistApi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Filter,
  MoreHorizontal,
  User,
  ShieldCheck,
  ShieldX,
  Users,
  Plus,
  Trash2,
  Edit,
  Eye,
  RefreshCw,
  Grid3X3,
  List,
  Calendar,
  GraduationCap,
  CheckCircle,
  XCircle,
  UserPlus,
  FileText,
  AlertCircle,
  Clock3,
  Zap,
} from 'lucide-react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface TherapistFilters {
  keyword: string;
  specialization: string;
  isVerified: string;
  isProfileComplete: string;
  experience: string;
}

const EXPERIENCE_RANGES = [
  { value: '0-2', label: '0-2 years' },
  { value: '3-5', label: '3-5 years' },
  { value: '6-10', label: '6-10 years' },
  { value: '10+', label: '10+ years' },
];

export default function TherapistPage() {
  const [filters, setFilters] = useState<TherapistFilters>({
    keyword: '',
    specialization: '',
    isVerified: '',
    isProfileComplete: '',
    experience: '',
  });

  const [selectedTherapists, setSelectedTherapists] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [therapistToDelete, setTherapistToDelete] = useState<string | null>(
    null,
  );
  const [selectedTherapist, setSelectedTherapist] = useState<Therapist | null>(
    null,
  );
  const [sheetOpen, setSheetOpen] = useState(false);

  const debouncedKeyword = useDebounce(filters.keyword, 300);

  // API queries
  const {
    data: therapistsData,
    isLoading: therapistsLoading,
    error: therapistsError,
    refetch: refetchTherapists,
  } = useGetTherapistsQuery({
    keyword: debouncedKeyword,
    specialization:
      filters.specialization === 'all' ? '' : filters.specialization,
    isVerified: filters.isVerified === 'all' ? '' : filters.isVerified,
    isProfileComplete:
      filters.isProfileComplete === 'all' ? '' : filters.isProfileComplete,
    experience: filters.experience === 'all' ? '' : filters.experience,
    pageSize: 50,
  });

  const { data: summaryData, isLoading: summaryLoading } =
    useGetTherapistsSummaryQuery();
  const { data: specializations } = useGetTherapistSpecializationsQuery();

  const [deleteTherapist] = useDeleteTherapistMutation();
  const [batchUpdateTherapists] = useBatchUpdateTherapistsMutation();

  const therapists = therapistsData?.therapists || [];

  // Filter handlers
  const handleFilterChange = (key: keyof TherapistFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      keyword: '',
      specialization: '',
      isVerified: '',
      isProfileComplete: '',
      experience: '',
    });
  };

  // Selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedTherapists(therapists.map((t) => t.id));
    } else {
      setSelectedTherapists([]);
    }
  };

  const handleSelectTherapist = (therapistId: string, checked: boolean) => {
    if (checked) {
      setSelectedTherapists((prev) => [...prev, therapistId]);
    } else {
      setSelectedTherapists((prev) => prev.filter((id) => id !== therapistId));
    }
  };

  // Action handlers
  const handleDeleteTherapist = async () => {
    if (!therapistToDelete) return;

    try {
      await deleteTherapist(therapistToDelete).unwrap();
      setDeleteDialogOpen(false);
      setTherapistToDelete(null);
    } catch (error) {
      console.error('Failed to delete therapist:', error);
    }
  };

  const handleBatchAction = async (action: string) => {
    if (selectedTherapists.length === 0) return;

    let updateData: Partial<Therapist> = {};

    switch (action) {
      case 'verify':
        updateData = { isVerified: true };
        break;
      case 'unverify':
        updateData = { isVerified: false };
        break;
      case 'complete':
        updateData = { isProfileComplete: true };
        break;
      case 'incomplete':
        updateData = { isProfileComplete: false };
        break;
    }

    try {
      await batchUpdateTherapists({
        therapistIds: selectedTherapists,
        updateData,
      }).unwrap();
      setSelectedTherapists([]);
    } catch (error) {
      console.error('Failed to update therapists:', error);
    }
  };

  const handleViewTherapist = (therapist: Therapist) => {
    setSelectedTherapist(therapist);
    setSheetOpen(true);
  };

  // Helper functions
  const getVerificationIcon = (isVerified: boolean) => {
    return isVerified ? (
      <ShieldCheck className="h-4 w-4" />
    ) : (
      <ShieldX className="h-4 w-4" />
    );
  };

  const getVerificationColor = (isVerified: boolean) => {
    return isVerified
      ? 'text-green-600 bg-green-50 border-green-200'
      : 'text-red-600 bg-red-50 border-red-200';
  };

  const getProfileCompleteIcon = (isComplete: boolean) => {
    return isComplete ? (
      <CheckCircle className="h-4 w-4" />
    ) : (
      <XCircle className="h-4 w-4" />
    );
  };

  const getProfileCompleteColor = (isComplete: boolean) => {
    return isComplete
      ? 'text-green-600 bg-green-50 border-green-200'
      : 'text-yellow-600 bg-yellow-50 border-yellow-200';
  };

  const formatAvailability = (availability: any) => {
    if (!availability || typeof availability !== 'object') return 'Not set';

    const days = Object.keys(availability).filter(
      (day) => availability[day]?.length > 0,
    );
    return days.length > 0
      ? `${days.length} days available`
      : 'No availability set';
  };

  // Memoized filtered data
  const filteredTherapists = useMemo(() => {
    return therapists;
  }, [therapists]);

  if (therapistsLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Therapist Management
          </h1>
          <p className="text-muted-foreground">
            Manage therapists, their profiles, and patient assignments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => refetchTherapists()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Therapist
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {summaryData && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Therapists
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryData.total}</div>
              <p className="text-xs text-muted-foreground">
                {summaryData.verified} verified, {summaryData.unverified}{' '}
                unverified
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Verified</CardTitle>
              <ShieldCheck className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {summaryData.verified}
              </div>
              <p className="text-xs text-muted-foreground">
                {summaryData.total > 0
                  ? Math.round((summaryData.verified / summaryData.total) * 100)
                  : 0}
                % verified
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Profile Complete
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {summaryData.profileComplete}
              </div>
              <p className="text-xs text-muted-foreground">
                {summaryData.total > 0
                  ? Math.round(
                      (summaryData.profileComplete / summaryData.total) * 100,
                    )
                  : 0}
                % complete
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Avg Experience
              </CardTitle>
              <GraduationCap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {summaryData.averageExperience} yrs
              </div>
              <p className="text-xs text-muted-foreground">
                {summaryData.totalPatients} total patients
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <Input
                placeholder="Search therapists..."
                value={filters.keyword}
                onChange={(e) => handleFilterChange('keyword', e.target.value)}
                className="w-full"
              />
            </div>

            <Select
              value={filters.specialization}
              onValueChange={(value) =>
                handleFilterChange('specialization', value)
              }
            >
              <SelectTrigger className="w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <SelectValue placeholder="All Specializations" />
              </SelectTrigger>
              <SelectContent className="z-[100] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg">
                <SelectItem
                  value="all"
                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  All Specializations
                </SelectItem>
                <SelectItem
                  value="Anxiety"
                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Anxiety
                </SelectItem>
                <SelectItem
                  value="Depression"
                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Depression
                </SelectItem>
                <SelectItem
                  value="Trauma"
                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Trauma
                </SelectItem>
                <SelectItem
                  value="Couples"
                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Couples
                </SelectItem>
                <SelectItem
                  value="Family"
                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Family
                </SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.isVerified}
              onValueChange={(value) => handleFilterChange('isVerified', value)}
            >
              <SelectTrigger className="w-40 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent className="z-[100] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg">
                <SelectItem
                  value="all"
                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  All Status
                </SelectItem>
                <SelectItem
                  value="verified"
                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Verified
                </SelectItem>
                <SelectItem
                  value="unverified"
                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Unverified
                </SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.isProfileComplete}
              onValueChange={(value) =>
                handleFilterChange('isProfileComplete', value)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Profile Status" />
              </SelectTrigger>
              <SelectContent className="z-50 bg-background border-2 border-border shadow-lg">
                <SelectItem value="all">All Profiles</SelectItem>
                <SelectItem value="true">Complete</SelectItem>
                <SelectItem value="false">Incomplete</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={clearFilters}
                className="flex-1 bg-transparent"
              >
                Clear
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Actions */}
      {selectedTherapists.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {selectedTherapists.length} therapist(s) selected
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBatchAction('verify')}
                >
                  <ShieldCheck className="h-4 w-4 mr-2" />
                  Verify
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBatchAction('unverify')}
                >
                  <ShieldX className="h-4 w-4 mr-2" />
                  Unverify
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBatchAction('complete')}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark Complete
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* View Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Checkbox
            checked={
              selectedTherapists.length === therapists.length &&
              therapists.length > 0
            }
            onCheckedChange={handleSelectAll}
          />
          <span className="text-sm text-muted-foreground">
            Select all ({therapists.length} therapists)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === 'table' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('table')}
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'grid' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('grid')}
          >
            <Grid3X3 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Therapists List */}
      {viewMode === 'grid' ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredTherapists.map((therapist) => (
            <Card
              key={therapist.id}
              className="hover:shadow-md transition-shadow"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={selectedTherapists.includes(therapist.id)}
                      onCheckedChange={(checked) =>
                        handleSelectTherapist(therapist.id, !!checked)
                      }
                    />
                    <Avatar className="h-12 w-12">
                      <AvatarImage
                        src={`https://api.dicebear.com/7.x/initials/svg?seed=${therapist.name}`}
                      />
                      <AvatarFallback>
                        {therapist.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">
                        {therapist.name}
                      </CardTitle>
                      <CardDescription>{therapist.title}</CardDescription>
                      <CardDescription className="text-xs">
                        {therapist.email}
                      </CardDescription>
                    </div>
                  </div>
                  {/* Enhanced dropdown styling and improved drawer design */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="opacity-70 hover:opacity-100 transition-all duration-300 hover:bg-gray-100 dark:hover:bg-gray-700 bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-600"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-48 z-[200] bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 shadow-xl backdrop-blur-sm"
                      sideOffset={5}
                    >
                      <DropdownMenuItem
                        onClick={() => handleViewTherapist(therapist)}
                        className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100"
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100">
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Therapist
                      </DropdownMenuItem>
                      <DropdownMenuItem className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100">
                        <UserPlus className="h-4 w-4 mr-2" />
                        Assign Patients
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-red-600 dark:text-red-400 cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/20"
                        onClick={() => {
                          setTherapistToDelete(therapist.id);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary">{therapist.specialization}</Badge>
                  <div
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${getVerificationColor(
                      therapist.isVerified,
                    )}`}
                  >
                    {getVerificationIcon(therapist.isVerified)}
                    <span>
                      {therapist.isVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-1">
                    <GraduationCap className="h-4 w-4 text-muted-foreground" />
                    <span>{therapist.experience} years exp.</span>
                  </div>
                  <div
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${getProfileCompleteColor(
                      therapist.isProfileComplete,
                    )}`}
                  >
                    {getProfileCompleteIcon(therapist.isProfileComplete)}
                    <span>
                      {therapist.isProfileComplete ? 'Complete' : 'Incomplete'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    <span>{therapist.assignedPatientsCount || 0} patients</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>{formatAvailability(therapist.availability)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="relative">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 sticky left-0 bg-background z-10">
                      <Checkbox
                        checked={
                          selectedTherapists.length === therapists.length &&
                          therapists.length > 0
                        }
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead className="min-w-[250px]">Therapist</TableHead>
                    <TableHead className="min-w-[150px]">
                      Specialization
                    </TableHead>
                    <TableHead className="min-w-[120px]">Experience</TableHead>
                    <TableHead className="min-w-[120px]">
                      Verification
                    </TableHead>
                    <TableHead className="min-w-[120px]">Profile</TableHead>
                    <TableHead className="min-w-[100px]">Patients</TableHead>
                    <TableHead className="w-[100px] sticky right-0 bg-background z-10 text-center">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTherapists.map((therapist) => (
                    <TableRow key={therapist.id}>
                      <TableCell className="sticky left-0 bg-background z-10">
                        <Checkbox
                          checked={selectedTherapists.includes(therapist.id)}
                          onCheckedChange={(checked) =>
                            handleSelectTherapist(therapist.id, !!checked)
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage
                              src={`https://api.dicebear.com/7.x/initials/svg?seed=${therapist.name}`}
                            />
                            <AvatarFallback>
                              {therapist.name
                                .split(' ')
                                .map((n) => n[0])
                                .join('')}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">{therapist.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {therapist.title}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {therapist.email}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {therapist.specialization}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <GraduationCap className="h-4 w-4 text-muted-foreground" />
                          <span>{therapist.experience} years</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div
                          className={`inline-flex items-center gap-2 px-2 py-1 rounded-full text-xs font-medium border ${getVerificationColor(
                            therapist.isVerified,
                          )}`}
                        >
                          {getVerificationIcon(therapist.isVerified)}
                          <span>
                            {therapist.isVerified ? 'Verified' : 'Unverified'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div
                          className={`inline-flex items-center gap-2 px-2 py-1 rounded-full text-xs font-medium border ${getProfileCompleteColor(
                            therapist.isProfileComplete,
                          )}`}
                        >
                          {getProfileCompleteIcon(therapist.isProfileComplete)}
                          <span>
                            {therapist.isProfileComplete
                              ? 'Complete'
                              : 'Incomplete'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span>{therapist.assignedPatientsCount || 0}</span>
                        </div>
                      </TableCell>
                      <TableCell className="sticky right-0 bg-background z-10">
                        <div className="flex justify-center">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              className="z-[200] bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 shadow-xl backdrop-blur-sm w-48"
                              sideOffset={5}
                            >
                              <DropdownMenuItem
                                onClick={() => handleViewTherapist(therapist)}
                                className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100"
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem className="cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100">
                                <Edit className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-red-600 dark:text-red-400 cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/20"
                                onClick={() => {
                                  setTherapistToDelete(therapist.id);
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {filteredTherapists.length === 0 && !therapistsLoading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No therapists found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {Object.values(filters).some((f) => f)
                ? 'Try adjusting your filters to see more results.'
                : 'Get started by adding your first therapist.'}
            </p>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Therapist
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Enhanced Therapist Details Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-3xl overflow-y-auto bg-white dark:bg-gray-800">
          {selectedTherapist && (
            <>
              <SheetHeader className="pb-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <Avatar className="h-20 w-20 ring-4 ring-white dark:ring-gray-700 shadow-xl">
                      <AvatarImage
                        src={`https://api.dicebear.com/7.x/initials/svg?seed=${selectedTherapist.name}`}
                      />
                      <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white text-2xl font-bold">
                        {selectedTherapist.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')}
                      </AvatarFallback>
                    </Avatar>
                    {selectedTherapist.isVerified && (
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
                      {selectedTherapist.name}
                    </SheetTitle>
                    <SheetDescription className="text-lg text-muted-foreground dark:text-gray-400">
                      {selectedTherapist.title} •{' '}
                      {selectedTherapist.specialization}
                    </SheetDescription>
                    <div className="flex items-center gap-3 mt-3">
                      <Badge
                        variant={
                          selectedTherapist.isVerified ? 'default' : 'secondary'
                        }
                        className={`${
                          selectedTherapist.isVerified
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                        }`}
                      >
                        {selectedTherapist.isVerified ? (
                          <>
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Verified
                          </>
                        ) : (
                          <>
                            <Clock3 className="h-3 w-3 mr-1" />
                            Unverified
                          </>
                        )}
                      </Badge>
                      <Badge
                        variant={
                          selectedTherapist.isProfileComplete
                            ? 'default'
                            : 'secondary'
                        }
                        className={`${
                          selectedTherapist.isProfileComplete
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                            : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                        }`}
                      >
                        {selectedTherapist.isProfileComplete ? (
                          <>
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Complete Profile
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Incomplete Profile
                          </>
                        )}
                      </Badge>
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
                    value="patients"
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-600"
                  >
                    Patients
                  </TabsTrigger>
                  <TabsTrigger
                    value="schedule"
                    className="data-[state=active]:bg-white dark:data-[state=active]:bg-gray-600"
                  >
                    Schedule
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-6">
                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 gap-4">
                    <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-700">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-blue-500 rounded-lg">
                            <Users className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                              Active Patients
                            </p>
                            <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                              {selectedTherapist.patients}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-700">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-green-500 rounded-lg">
                            <Calendar className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-green-800 dark:text-green-200">
                              Experience
                            </p>
                            <p className="text-sm font-semibold text-green-900 dark:text-green-100">
                              {selectedTherapist.experience}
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
                        <User className="h-5 w-5 mr-2 text-blue-500" />
                        Therapist Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            Email
                          </Label>
                          <p className="text-sm bg-gray-50 dark:bg-gray-700 p-2 rounded border">
                            {selectedTherapist.email}
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            Phone
                          </Label>
                          <p className="text-sm bg-gray-50 dark:bg-gray-700 p-2 rounded border">
                            {selectedTherapist.phone}
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            Specialization
                          </Label>
                          <p className="text-sm bg-gray-50 dark:bg-gray-700 p-2 rounded border">
                            {selectedTherapist.specialization}
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            Experience
                          </Label>
                          <p className="text-sm bg-gray-50 dark:bg-gray-700 p-2 rounded border">
                            {selectedTherapist.experience}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="details" className="space-y-6">
                  <Card className="border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center">
                        <FileText className="h-5 w-5 mr-2 text-blue-500" />
                        Professional Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            License Number
                          </Label>
                          <p className="text-sm bg-gray-50 dark:bg-gray-700 p-3 rounded border">
                            LIC-
                            {selectedTherapist.id.toString().padStart(6, '0')}
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            Education
                          </Label>
                          <p className="text-sm bg-gray-50 dark:bg-gray-700 p-3 rounded border">
                            Master's in Clinical Psychology
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-gray-600 dark:text-gray-400">
                            Certifications
                          </Label>
                          <div className="flex flex-wrap gap-2">
                            <Badge
                              variant="outline"
                              className="bg-blue-50 dark:bg-blue-900/20"
                            >
                              CBT Certified
                            </Badge>
                            <Badge
                              variant="outline"
                              className="bg-green-50 dark:bg-green-900/20"
                            >
                              EMDR Trained
                            </Badge>
                            <Badge
                              variant="outline"
                              className="bg-purple-50 dark:bg-purple-900/20"
                            >
                              Trauma Specialist
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="patients" className="space-y-6">
                  <Card className="border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center">
                        <Users className="h-5 w-5 mr-2 text-blue-500" />
                        Patient Caseload
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center py-8">
                        <Users className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                        <p className="text-gray-500 dark:text-gray-400">
                          Patient list will be displayed here
                        </p>
                        <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">
                          Currently managing {selectedTherapist.patients} active
                          patients
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="schedule" className="space-y-6">
                  <Card className="border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center">
                        <Calendar className="h-5 w-5 mr-2 text-blue-500" />
                        Schedule & Availability
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center py-8">
                        <Calendar className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                        <p className="text-gray-500 dark:text-gray-400">
                          Schedule management will be displayed here
                        </p>
                        <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">
                          View and manage therapist availability
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Therapist</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this therapist? This action cannot
              be undone. Make sure to reassign any patients before deleting.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTherapist}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
