import PageTitle from "@/components/PageTitle"
import { getData } from "./patientData"
import { DataTable } from "@/components/Tables/data-table"
import { columns } from "./columns"

const PatientsPage = () => {
    const data = getData()

    return (
        <>
            <PageTitle title="Clients | Serenity Care Dashboard" />
            <div className="container mx-auto py-10">
                <h1 className="text-2xl font-semibold mb-4 dark:text-white">Client Management</h1>
                <p className="mb-6 text-muted-foreground max-w-2xl">
                    View and manage all registered clients, their subscription details, and therapist assignments.
                    Use the filters to quickly find clients based on email, subscription status, or assigned therapist.
                </p>
                <DataTable
                    columns={columns}
                    data={data}
                    defaultColumnVisibility={{
                        notes: false,
                        assignedTherapist: true,
                        subscriptionStartDate: false,
                        subscriptionEndDate: false,
                        subscriptionPlan: false,
                        subscriptionStatus: true,
                        registrationDate: false,
                        email: true,
                        phone: true,
                        name: true,
                    }}
                />
            </div>
        </>
    )
}

export default PatientsPage
